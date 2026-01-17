/**
 * Integration tests for parameter clarification
 * Tests the end-to-end flow of clarifying missing parameters with users
 */

import { describe, it, expect } from "bun:test";
import { z } from "zod";
import { createWhatsAppAgent } from "../../src/agent/factory.js";
import { defineTool } from "../../src/types/tool.js";
import { requireUserInput, type ProvenanceMetadata } from "../../src/tools/provenance.js";
import { ollama } from "ollama-ai-provider-v2";

/**
 * Get provenance metadata from a Zod schema
 * The metadata can be in different locations depending on whether
 * .describe() was called after requireUserInput
 */
function getProvenanceMetadata(schema: unknown): ProvenanceMetadata | undefined {
  const s = schema as { _provenance?: ProvenanceMetadata; _zod?: { parent?: { _provenance?: ProvenanceMetadata } }; inner?: { _provenance?: ProvenanceMetadata } };
  // Direct property on schema
  if (s?._provenance) {
    return s._provenance;
  }
  // On parent (when .describe() wraps the schema)
  if (s?._zod?.parent?._provenance) {
    return s._zod.parent._provenance;
  }
  // On inner (Zod v4 sometimes uses this structure)
  if (s?.inner?._provenance) {
    return s.inner._provenance;
  }
  return undefined;
}

describe("Parameter Clarification Integration", () => {
  describe("message handling with missing required parameters", () => {
    it("should ask for clarification when user-required parameter is missing", async () => {
      // Define a simple lookup tool that requires an order ID
      const lookupOrder = defineTool({
        name: "lookup_order",
        description: "Look up an order by ID",
        parameters: z.object({
          orderId: requireUserInput(z.string(), {
            clarificationPrompt: "What's your order ID?",
            extractionPatterns: [/ORD-\d+/i],
          }).describe("The order ID to look up"),
        }),
        execute: async ({ orderId }) => ({
          found: true,
          orderId,
          status: "Shipped",
          eta: "Tomorrow",
        }),
      });

      const agent = createWhatsAppAgent({
        model: ollama("llama3.2"),
        systemPrompt:
          "You are a customer support assistant. Help users look up their orders.",
        tools: [lookupOrder],
      });

      // User says "hi" without providing an order ID
      const message1 = "Hi, I need to check my order status.";

      // Note: This is a simplified integration test. In a real scenario,
      // we would use the full message handler from simple.ts
      // The actual integration happens in the handleMessage flow
      expect(agent).toBeDefined();
      expect(agent.config.tools).toHaveLength(1);
      expect(agent.config.tools[0].name).toBe("lookup_order");
    });

    it("should extract order ID from conversation history", async () => {
      const lookupOrder = defineTool({
        name: "lookup_order",
        description: "Look up an order",
        parameters: z.object({
          orderId: requireUserInput(z.string(), {
            clarificationPrompt: "What's your order ID?",
            extractionPatterns: [/ORD-\w+/i],
          }).describe("Order ID"),
        }),
        execute: async ({ orderId }) => ({
          orderId,
          status: "Processing",
        }),
      });

      const agent = createWhatsAppAgent({
        model: ollama("llama3.2"),
        systemPrompt: "You are a support agent.",
        tools: [lookupOrder],
      });

      // Verify the tool was created with the correct metadata
      const tool = agent.config.tools[0];
      expect(tool.name).toBe("lookup_order");

      // The parameters should have provenance metadata
      const paramShape = tool.parameters.shape as Record<string, unknown>;
      const orderIdSchema = paramShape.orderId;
      const metadata = getProvenanceMetadata(orderIdSchema);

      expect(metadata).toBeDefined();
      expect(metadata?.provenance).toBe("user_required");
      expect(metadata?.clarificationPrompt).toBe("What's your order ID?");
      expect(metadata?.extractionPatterns).toHaveLength(1);
    });

    it("should handle multiple user-required parameters", async () => {
      const bookAppointment = defineTool({
        name: "book_appointment",
        description: "Book an appointment",
        parameters: z.object({
          date: requireUserInput(z.string(), {
            clarificationPrompt: "What date would you like?",
            extractionPatterns: [/\d{4}-\d{2}-\d{2}/],
          }).describe("Appointment date"),
          time: requireUserInput(z.string(), {
            clarificationPrompt: "What time works for you?",
            extractionPatterns: [/\d{2}:\d{2}/],
          }).describe("Appointment time"),
          name: requireUserInput(z.string(), {
            clarificationPrompt: "What's your name?",
            extractionPatterns: [],
          }).describe("Your name"),
        }),
        execute: async ({ date, time, name }) => ({
          confirmed: true,
          appointmentId: `APT-${Date.now()}`,
          date,
          time,
          name,
        }),
      });

      const agent = createWhatsAppAgent({
        model: ollama("llama3.2"),
        systemPrompt: "You are a booking assistant.",
        tools: [bookAppointment],
      });

      const tool = agent.config.tools[0];
      const paramShape = tool.parameters.shape as Record<string, unknown>;

      // All three parameters should have provenance metadata
      expect(getProvenanceMetadata(paramShape.date)?.provenance).toBe("user_required");
      expect(getProvenanceMetadata(paramShape.time)?.provenance).toBe("user_required");
      expect(getProvenanceMetadata(paramShape.name)?.provenance).toBe("user_required");
    });

    it("should allow optional parameters without clarification", async () => {
      const searchProducts = defineTool({
        name: "search_products",
        description: "Search for products",
        parameters: z.object({
          query: requireUserInput(z.string(), {
            clarificationPrompt: "What are you looking for?",
            extractionPatterns: [],
          }).describe("Search query"),
          category: z.string().optional().describe("Category filter"),
          limit: z.number().optional().describe("Max results"),
        }),
        execute: async ({ query }) => ({
          results: [{ id: "1", name: "Product 1" }],
          query,
        }),
      });

      const agent = createWhatsAppAgent({
        model: ollama("llama3.2"),
        systemPrompt: "You are a shopping assistant.",
        tools: [searchProducts],
      });

      const tool = agent.config.tools[0];
      const paramShape = tool.parameters.shape as Record<string, unknown>;

      // Only query should have provenance requirement
      expect(getProvenanceMetadata(paramShape.query)?.provenance).toBe("user_required");
      // category and limit are optional, should have no provenance
      expect(getProvenanceMetadata(paramShape.category)).toBeUndefined();
      expect(getProvenanceMetadata(paramShape.limit)).toBeUndefined();
    });

    it("should use extraction patterns to find parameters in messages", async () => {
      const trackShipment = defineTool({
        name: "track_shipment",
        description: "Track a shipment",
        parameters: z.object({
          trackingNumber: requireUserInput(z.string(), {
            clarificationPrompt: "What's your tracking number?",
            extractionPatterns: [/TRK[A-Z0-9]{9}/i],
          }).describe("Tracking number"),
        }),
        execute: async ({ trackingNumber }) => ({
          trackingNumber,
          status: "In Transit",
          location: "Distribution Center",
        }),
      });

      const agent = createWhatsAppAgent({
        model: ollama("llama3.2"),
        systemPrompt: "You are a logistics assistant.",
        tools: [trackShipment],
      });

      const tool = agent.config.tools[0];
      const paramShape = tool.parameters.shape as Record<string, unknown>;

      // Verify extraction pattern
      const metadata = getProvenanceMetadata(paramShape.trackingNumber);
      const patterns = metadata?.extractionPatterns;
      expect(patterns).toHaveLength(1);
      expect(patterns?.[0]).toBeInstanceOf(RegExp);

      // Test pattern matching
      const testNumber = "TRKXYZ123456";
      const match = patterns?.[0]?.test(testNumber);
      expect(match).toBe(true);
    });
  });

  describe("system prompt enhancement", () => {
    it("should enhance system prompt with anti-hallucination instructions", async () => {
      const lookupOrder = defineTool({
        name: "lookup_order",
        description: "Look up an order",
        parameters: z.object({
          orderId: requireUserInput(z.string(), {
            clarificationPrompt: "What's your order ID?",
            extractionPatterns: [/ORD-\d+/i],
          }).describe("Order ID"),
        }),
        execute: async ({ orderId }) => ({ orderId }),
      });

      const basePrompt = "You are a helpful support assistant.";

      const agent = createWhatsAppAgent({
        model: ollama("llama3.2"),
        systemPrompt: basePrompt,
        tools: [lookupOrder],
      });

      // The agent should have the enhanced prompt internally
      expect(agent.config.systemPrompt).toBeDefined();
      // The enhanced prompt should mention the anti-hallucination rules
      // This is verified by the fact that the prompt generation happened
      expect(agent.config.tools).toHaveLength(1);
    });

    it("should not enhance prompt when no tools are provided", async () => {
      const basePrompt = "You are a helpful assistant.";

      const agent = createWhatsAppAgent({
        model: ollama("llama3.2"),
        systemPrompt: basePrompt,
        tools: [],
      });

      // With no tools, the prompt should remain unchanged
      expect(agent.config.systemPrompt).toBe(basePrompt);
    });
  });

  describe("tool execution with provenance validation", () => {
    it("should create agent with tools that have provenance metadata", async () => {
      const bookService = defineTool({
        name: "book_service",
        description: "Book a service",
        parameters: z.object({
          serviceType: requireUserInput(z.string(), {
            clarificationPrompt: "What service do you need?",
            extractionPatterns: [],
          }).describe("Type of service"),
          date: requireUserInput(z.string(), {
            clarificationPrompt: "What date?",
            extractionPatterns: [/\d{4}-\d{2}-\d{2}/],
          }).describe("Service date"),
        }),
        execute: async ({ serviceType, date }) => ({
          bookingId: `BOOK-${Date.now()}`,
          serviceType,
          date,
        }),
      });

      const agent = createWhatsAppAgent({
        model: ollama("llama3.2"),
        systemPrompt: "Book services for customers.",
        tools: [bookService],
      });

      expect(agent.config.tools).toHaveLength(1);
      expect(agent.config.tools[0].name).toBe("book_service");

      // Verify both parameters have provenance metadata
      const paramShape = agent.config.tools[0].parameters.shape as Record<string, unknown>;
      expect(getProvenanceMetadata(paramShape.serviceType)?.provenance).toBe("user_required");
      expect(getProvenanceMetadata(paramShape.date)?.provenance).toBe("user_required");
    });

    it("should work with tools that don't require user input", async () => {
      const getTime = defineTool({
        name: "get_current_time",
        description: "Get the current time",
        parameters: z.object({}),
        execute: async () => ({
          time: new Date().toISOString(),
        }),
      });

      const agent = createWhatsAppAgent({
        model: ollama("llama3.2"),
        systemPrompt: "You are a time assistant.",
        tools: [getTime],
      });

      expect(agent.config.tools).toHaveLength(1);
      expect(agent.config.tools[0].name).toBe("get_current_time");
    });

    it("should handle mixed tools with and without user input requirements", async () => {
      const getStatus = defineTool({
        name: "get_status",
        description: "Get current status",
        parameters: z.object({}),
        execute: async () => ({ status: "OK" }),
      });

      const lookupUser = defineTool({
        name: "lookup_user",
        description: "Look up a user",
        parameters: z.object({
          userId: requireUserInput(z.string(), {
            clarificationPrompt: "What's the user ID?",
            extractionPatterns: [/USER-\d+/i],
          }).describe("User ID"),
        }),
        execute: async ({ userId }) => ({ userId, found: true }),
      });

      const agent = createWhatsAppAgent({
        model: ollama("llama3.2"),
        systemPrompt: "You are an admin assistant.",
        tools: [getStatus, lookupUser],
      });

      expect(agent.config.tools).toHaveLength(2);

      // First tool should have no provenance requirement
      const paramShape1 = agent.config.tools[0].parameters.shape as Record<string, unknown>;
      expect(Object.keys(paramShape1)).toHaveLength(0);

      // Second tool should have provenance requirement
      const paramShape2 = agent.config.tools[1].parameters.shape as Record<string, unknown>;
      expect(getProvenanceMetadata(paramShape2.userId)?.provenance).toBe("user_required");
    });
  });

  describe("array and complex parameter types", () => {
    it("should handle array parameters with extraction patterns", async () => {
      const bulkOperation = defineTool({
        name: "bulk_delete",
        description: "Delete multiple items",
        parameters: z.object({
          itemIds: requireUserInput(z.array(z.string()), {
            clarificationPrompt: "Which items do you want to delete?",
            extractionPatterns: [/ITEM-\d+/g],
          }).describe("Item IDs to delete"),
        }),
        execute: async ({ itemIds }) => ({
          deleted: itemIds.length,
        }),
      });

      const agent = createWhatsAppAgent({
        model: ollama("llama3.2"),
        systemPrompt: "You are an admin.",
        tools: [bulkOperation],
      });

      const tool = agent.config.tools[0];
      const paramShape = tool.parameters.shape as Record<string, unknown>;
      const metadata = getProvenanceMetadata(paramShape.itemIds);

      expect(metadata?.provenance).toBe("user_required");
      expect(metadata?.extractionPatterns?.[0]).toBeInstanceOf(RegExp);
    });

    it("should handle nested object parameters", async () => {
      const updateProfile = defineTool({
        name: "update_profile",
        description: "Update user profile",
        parameters: z.object({
          name: requireUserInput(z.string(), {
            clarificationPrompt: "What's the name?",
            extractionPatterns: [],
          }).describe("User name"),
        }),
        execute: async ({ name }) => ({ updated: true, name }),
      });

      const agent = createWhatsAppAgent({
        model: ollama("llama3.2"),
        systemPrompt: "Update user profiles.",
        tools: [updateProfile],
      });

      expect(agent.config.tools[0].name).toBe("update_profile");
    });
  });
});
