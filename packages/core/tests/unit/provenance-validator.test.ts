/**
 * Unit tests for ProvenanceValidator
 * Tests parameter validation with provenance metadata
 */

import { describe, it, expect } from "bun:test";
import { z } from "zod";
import { ProvenanceValidator } from "../../src/tools/validation/provenance-validator.js";
import { requireUserInput } from "../../src/tools/provenance.js";
import type { Tool } from "../../src/types/tool.js";
import type { Message } from "../../src/types/message.js";

describe("ProvenanceValidator", () => {
  const validator = new ProvenanceValidator();

  describe("valid() - successful validation", () => {
    it("should validate parameters without provenance metadata", async () => {
      const tool: Tool = {
        name: "simple_tool",
        description: "A tool without user input requirements",
        parameters: z.object({
          message: z.string().describe("A simple message"),
          count: z.number().describe("A count"),
        }),
        execute: async () => ({ success: true }),
      };

      const proposedParams = { message: "hello", count: 5 };
      const conversationHistory: Message[] = [];

      const result = await validator.validate(tool, proposedParams, conversationHistory);

      expect(result.valid).toBe(true);
      expect(result.missingParams).toEqual([]);
    });

    it("should validate parameters when user-required params are provided", async () => {
      const tool: Tool = {
        name: "lookup_order",
        description: "Look up an order",
        parameters: z.object({
          orderId: requireUserInput(z.string(), {
            clarificationPrompt: "What's your order ID?",
            extractionPatterns: [/ORD-\d+/i],
          }).describe("The order ID"),
        }),
        execute: async () => ({ found: true }),
      };

      const proposedParams = { orderId: "ORD-123" };
      const conversationHistory: Message[] = [];

      const result = await validator.validate(tool, proposedParams, conversationHistory);

      expect(result.valid).toBe(true);
      expect(result.missingParams).toEqual([]);
    });

    it("should validate multiple parameters with mixed provenance", async () => {
      const tool: Tool = {
        name: "search_and_filter",
        description: "Search with filters",
        parameters: z.object({
          query: requireUserInput(z.string(), {
            clarificationPrompt: "What are you searching for?",
            extractionPatterns: [],
          }).describe("Search term"),
          category: z.string().optional().describe("Category filter"),
          limit: z.number().optional().describe("Result limit"),
        }),
        execute: async () => ({ results: [] }),
      };

      const proposedParams = { query: "laptop", category: "electronics", limit: 10 };
      const conversationHistory: Message[] = [];

      const result = await validator.validate(tool, proposedParams, conversationHistory);

      expect(result.valid).toBe(true);
      expect(result.missingParams).toEqual([]);
    });
  });

  describe("validation() - detecting missing parameters", () => {
    it("should detect when user-required parameter is missing", async () => {
      const tool: Tool = {
        name: "lookup_order",
        description: "Look up an order",
        parameters: z.object({
          orderId: requireUserInput(z.string(), {
            clarificationPrompt: "What's your order ID?",
            extractionPatterns: [/ORD-\d+/i],
          }).describe("The order ID"),
        }),
        execute: async () => ({ found: true }),
      };

      const proposedParams = {}; // Missing orderId
      const conversationHistory: Message[] = [];

      const result = await validator.validate(tool, proposedParams, conversationHistory);

      expect(result.valid).toBe(false);
      expect(result.missingParams).toHaveLength(1);
      expect(result.missingParams[0]).toEqual({
        paramName: "orderId",
        clarificationPrompt: "What's your order ID?",
        extractedValue: null,
      });
    });

    it("should detect multiple missing user-required parameters", async () => {
      const tool: Tool = {
        name: "book_appointment",
        description: "Book an appointment",
        parameters: z.object({
          customerName: requireUserInput(z.string(), {
            clarificationPrompt: "What's your name?",
            extractionPatterns: [],
          }).describe("Customer name"),
          date: requireUserInput(z.string(), {
            clarificationPrompt: "What date works for you?",
            extractionPatterns: [/\d{4}-\d{2}-\d{2}/],
          }).describe("Appointment date"),
          time: requireUserInput(z.string(), {
            clarificationPrompt: "What time?",
            extractionPatterns: [/\d{2}:\d{2}/],
          }).describe("Appointment time"),
        }),
        execute: async () => ({ confirmed: true }),
      };

      const proposedParams = {}; // All missing
      const conversationHistory: Message[] = [];

      const result = await validator.validate(tool, proposedParams, conversationHistory);

      expect(result.valid).toBe(false);
      expect(result.missingParams).toHaveLength(3);
      expect(result.missingParams.map((p) => p.paramName)).toEqual([
        "customerName",
        "date",
        "time",
      ]);
    });

    it("should allow optional parameters to be missing", async () => {
      const tool: Tool = {
        name: "search",
        description: "Search products",
        parameters: z.object({
          query: requireUserInput(z.string(), {
            clarificationPrompt: "What are you looking for?",
            extractionPatterns: [],
          }).describe("Search term"),
          category: z.string().optional().describe("Category filter"),
        }),
        execute: async () => ({ results: [] }),
      };

      const proposedParams = { query: "laptop" }; // category is optional and missing
      const conversationHistory: Message[] = [];

      const result = await validator.validate(tool, proposedParams, conversationHistory);

      expect(result.valid).toBe(true);
      expect(result.missingParams).toEqual([]);
    });
  });

  describe("extraction from conversation history", () => {
    it("should extract parameter from user message using regex", async () => {
      const tool: Tool = {
        name: "lookup_order",
        description: "Look up an order",
        parameters: z.object({
          orderId: requireUserInput(z.string(), {
            clarificationPrompt: "What's your order ID?",
            extractionPatterns: [/ORD-\d+/i],
          }).describe("The order ID"),
        }),
        execute: async () => ({ found: true }),
      };

      const proposedParams = {}; // No orderId provided
      const conversationHistory: Message[] = [
        {
          role: "user",
          content: "Can you check my order ORD-456?",
        },
      ];

      const result = await validator.validate(tool, proposedParams, conversationHistory);

      expect(result.valid).toBe(true);
      expect(result.extractedParams?.orderId).toBe("ORD-456");
    });

    it("should search last 3 messages for extraction patterns", async () => {
      const tool: Tool = {
        name: "lookup_order",
        description: "Look up an order",
        parameters: z.object({
          orderId: requireUserInput(z.string(), {
            clarificationPrompt: "What's your order ID?",
            extractionPatterns: [/ORD-\w+/i],
          }).describe("The order ID"),
        }),
        execute: async () => ({ found: true }),
      };

      const proposedParams = {};
      const conversationHistory: Message[] = [
        { role: "user", content: "Old message 1" },
        { role: "assistant", content: "Response 1" },
        { role: "user", content: "Old message 2" },
        { role: "assistant", content: "Response 2" },
        { role: "user", content: "Let me try ORD-789" },
      ];

      const result = await validator.validate(tool, proposedParams, conversationHistory);

      // Should find the order ID in the most recent user message
      expect(result.valid).toBe(true);
      expect(result.extractedParams?.orderId).toBe("ORD-789");
    });

    it("should not extract from messages outside last 3 user entries", async () => {
      const tool: Tool = {
        name: "lookup_order",
        description: "Look up an order",
        parameters: z.object({
          orderId: requireUserInput(z.string(), {
            clarificationPrompt: "What's your order ID?",
            extractionPatterns: [/ORD-\w+/i],
          }).describe("The order ID"),
        }),
        execute: async () => ({ found: true }),
      };

      const proposedParams = {};
      // Need more than 3 user messages so ORD-111 falls outside the last 3
      const conversationHistory: Message[] = [
        { role: "user", content: "Check ORD-111" }, // 1st user message (outside last 3)
        { role: "assistant", content: "Response" },
        { role: "user", content: "Message 2" }, // 2nd user message
        { role: "assistant", content: "Response 2" },
        { role: "user", content: "Message 3" }, // 3rd user message
        { role: "assistant", content: "Response 3" },
        { role: "user", content: "Message 4" }, // 4th user message (last 3 starts here)
      ];

      const result = await validator.validate(tool, proposedParams, conversationHistory);

      // Should not find ORD-111 because it's outside last 3 user messages
      expect(result.valid).toBe(false);
      expect(result.missingParams).toHaveLength(1);
    });

    it("should handle empty extraction patterns gracefully", async () => {
      const tool: Tool = {
        name: "book_appointment",
        description: "Book an appointment",
        parameters: z.object({
          customerName: requireUserInput(z.string(), {
            clarificationPrompt: "What's your name?",
            extractionPatterns: [], // No patterns - can't extract
          }).describe("Customer name"),
        }),
        execute: async () => ({ confirmed: true }),
      };

      const proposedParams = {};
      const conversationHistory: Message[] = [
        { role: "user", content: "My name is John Smith" },
      ];

      const result = await validator.validate(tool, proposedParams, conversationHistory);

      // Should fail validation - no patterns to extract name automatically
      expect(result.valid).toBe(false);
      expect(result.missingParams).toHaveLength(1);
      expect(result.missingParams[0].extractedValue).toBeNull();
    });

    it("should extract multiple parameters from same message", async () => {
      const tool: Tool = {
        name: "book_appointment",
        description: "Book an appointment",
        parameters: z.object({
          date: requireUserInput(z.string(), {
            clarificationPrompt: "What date?",
            extractionPatterns: [/\d{4}-\d{2}-\d{2}/],
          }).describe("Date"),
          time: requireUserInput(z.string(), {
            clarificationPrompt: "What time?",
            extractionPatterns: [/\d{2}:\d{2}/],
          }).describe("Time"),
        }),
        execute: async () => ({ confirmed: true }),
      };

      const proposedParams = {};
      const conversationHistory: Message[] = [
        { role: "user", content: "Can I book for 2025-12-15 at 14:30?" },
      ];

      const result = await validator.validate(tool, proposedParams, conversationHistory);

      expect(result.valid).toBe(true);
      expect(result.extractedParams?.date).toBe("2025-12-15");
      expect(result.extractedParams?.time).toBe("14:30");
    });

    it("should prefer provided parameters over extracted ones", async () => {
      const tool: Tool = {
        name: "lookup_order",
        description: "Look up an order",
        parameters: z.object({
          orderId: requireUserInput(z.string(), {
            clarificationPrompt: "What's your order ID?",
            extractionPatterns: [/ORD-\w+/i],
          }).describe("The order ID"),
        }),
        execute: async () => ({ found: true }),
      };

      const proposedParams = { orderId: "ORD-999" }; // Explicitly provided
      const conversationHistory: Message[] = [
        { role: "user", content: "Check ORD-123" },
      ];

      const result = await validator.validate(tool, proposedParams, conversationHistory);

      expect(result.valid).toBe(true);
      // Should use the provided value, not the extracted one
      expect(result.extractedParams?.orderId).toBeUndefined();
    });
  });

  describe("edge cases", () => {
    it("should handle tool with no parameters", async () => {
      const tool: Tool = {
        name: "help",
        description: "Show help",
        parameters: z.object({}),
        execute: async () => ({ help: "text" }),
      };

      const proposedParams = {};
      const conversationHistory: Message[] = [];

      const result = await validator.validate(tool, proposedParams, conversationHistory);

      expect(result.valid).toBe(true);
    });

    it("should handle empty conversation history", async () => {
      const tool: Tool = {
        name: "lookup_order",
        description: "Look up an order",
        parameters: z.object({
          orderId: requireUserInput(z.string(), {
            clarificationPrompt: "What's your order ID?",
            extractionPatterns: [/ORD-\w+/i],
          }).describe("The order ID"),
        }),
        execute: async () => ({ found: true }),
      };

      const proposedParams = {};
      const conversationHistory: Message[] = [];

      const result = await validator.validate(tool, proposedParams, conversationHistory);

      expect(result.valid).toBe(false);
      expect(result.missingParams).toHaveLength(1);
    });

    it("should handle regex patterns with global flag", async () => {
      const tool: Tool = {
        name: "find_products",
        description: "Find multiple products",
        parameters: z.object({
          productIds: requireUserInput(z.array(z.string()), {
            clarificationPrompt: "Which products?",
            extractionPatterns: [/PROD-\d+/g],
          }).describe("Product IDs"),
        }),
        execute: async () => ({ products: [] }),
      };

      const proposedParams = {};
      const conversationHistory: Message[] = [
        { role: "user", content: "I want PROD-1, PROD-2, and PROD-3" },
      ];

      const result = await validator.validate(tool, proposedParams, conversationHistory);

      // Should extract all matches from the global pattern
      expect(result.valid).toBe(true);
    });

    it("should handle case-insensitive regex patterns", async () => {
      const tool: Tool = {
        name: "lookup_order",
        description: "Look up an order",
        parameters: z.object({
          orderId: requireUserInput(z.string(), {
            clarificationPrompt: "What's your order ID?",
            extractionPatterns: [/ord-\w+/i],
          }).describe("The order ID"),
        }),
        execute: async () => ({ found: true }),
      };

      const proposedParams = {};
      const conversationHistory: Message[] = [
        { role: "user", content: "Check my ORD-ABC order" },
      ];

      const result = await validator.validate(tool, proposedParams, conversationHistory);

      expect(result.valid).toBe(true);
      expect(result.extractedParams?.orderId).toBe("ORD-ABC");
    });
  });
});
