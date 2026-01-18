/**
 * Unit tests for ProvenanceValidator
 * Tests parameter validation with provenance metadata
 */

import { describe, expect, it } from "bun:test";
import { z } from "zod";
import { requireUserInput } from "../../src/tools/provenance.js";
import { ProvenanceValidator } from "../../src/tools/validation/provenance-validator.js";
import type { Message } from "../../src/types/message.js";
import type { Tool } from "../../src/types/tool.js";

describe("ProvenanceValidator", () => {
	const validator = new ProvenanceValidator();

	describe("valid() - successful validation", () => {
		it("should validate parameters without provenance metadata", async () => {
			const tool: Tool = {
				description: "A tool without user input requirements",
				execute: async () => ({ success: true }),
				name: "simple_tool",
				parameters: z.object({
					count: z.number().describe("A count"),
					message: z.string().describe("A simple message"),
				}),
			};

			const proposedParams = { count: 5, message: "hello" };
			const conversationHistory: Message[] = [];

			const result = await validator.validate(
				tool,
				proposedParams,
				conversationHistory,
			);

			expect(result.valid).toBe(true);
			expect(result.missingParams).toEqual([]);
		});

		it("should validate parameters when user-required params are provided", async () => {
			const tool: Tool = {
				description: "Look up an order",
				execute: async () => ({ found: true }),
				name: "lookup_order",
				parameters: z.object({
					orderId: requireUserInput(z.string(), {
						clarificationPrompt: "What's your order ID?",
						extractionPatterns: [/ORD-\d+/i],
					}).describe("The order ID"),
				}),
			};

			const proposedParams = { orderId: "ORD-123" };
			const conversationHistory: Message[] = [];

			const result = await validator.validate(
				tool,
				proposedParams,
				conversationHistory,
			);

			expect(result.valid).toBe(true);
			expect(result.missingParams).toEqual([]);
		});

		it("should validate multiple parameters with mixed provenance", async () => {
			const tool: Tool = {
				description: "Search with filters",
				execute: async () => ({ results: [] }),
				name: "search_and_filter",
				parameters: z.object({
					category: z.string().optional().describe("Category filter"),
					limit: z.number().optional().describe("Result limit"),
					query: requireUserInput(z.string(), {
						clarificationPrompt: "What are you searching for?",
						extractionPatterns: [],
					}).describe("Search term"),
				}),
			};

			const proposedParams = {
				category: "electronics",
				limit: 10,
				query: "laptop",
			};
			const conversationHistory: Message[] = [];

			const result = await validator.validate(
				tool,
				proposedParams,
				conversationHistory,
			);

			expect(result.valid).toBe(true);
			expect(result.missingParams).toEqual([]);
		});
	});

	describe("validation() - detecting missing parameters", () => {
		it("should detect when user-required parameter is missing", async () => {
			const tool: Tool = {
				description: "Look up an order",
				execute: async () => ({ found: true }),
				name: "lookup_order",
				parameters: z.object({
					orderId: requireUserInput(z.string(), {
						clarificationPrompt: "What's your order ID?",
						extractionPatterns: [/ORD-\d+/i],
					}).describe("The order ID"),
				}),
			};

			const proposedParams = {}; // Missing orderId
			const conversationHistory: Message[] = [];

			const result = await validator.validate(
				tool,
				proposedParams,
				conversationHistory,
			);

			expect(result.valid).toBe(false);
			expect(result.missingParams).toHaveLength(1);
			expect(result.missingParams[0]).toEqual({
				clarificationPrompt: "What's your order ID?",
				extractedValue: null,
				paramName: "orderId",
			});
		});

		it("should detect multiple missing user-required parameters", async () => {
			const tool: Tool = {
				description: "Book an appointment",
				execute: async () => ({ confirmed: true }),
				name: "book_appointment",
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
			};

			const proposedParams = {}; // All missing
			const conversationHistory: Message[] = [];

			const result = await validator.validate(
				tool,
				proposedParams,
				conversationHistory,
			);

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
				description: "Search products",
				execute: async () => ({ results: [] }),
				name: "search",
				parameters: z.object({
					category: z.string().optional().describe("Category filter"),
					query: requireUserInput(z.string(), {
						clarificationPrompt: "What are you looking for?",
						extractionPatterns: [],
					}).describe("Search term"),
				}),
			};

			const proposedParams = { query: "laptop" }; // category is optional and missing
			const conversationHistory: Message[] = [];

			const result = await validator.validate(
				tool,
				proposedParams,
				conversationHistory,
			);

			expect(result.valid).toBe(true);
			expect(result.missingParams).toEqual([]);
		});
	});

	describe("extraction from conversation history", () => {
		it("should extract parameter from user message using regex", async () => {
			const tool: Tool = {
				description: "Look up an order",
				execute: async () => ({ found: true }),
				name: "lookup_order",
				parameters: z.object({
					orderId: requireUserInput(z.string(), {
						clarificationPrompt: "What's your order ID?",
						extractionPatterns: [/ORD-\d+/i],
					}).describe("The order ID"),
				}),
			};

			const proposedParams = {}; // No orderId provided
			const conversationHistory: Message[] = [
				{
					content: "Can you check my order ORD-456?",
					role: "user",
				},
			];

			const result = await validator.validate(
				tool,
				proposedParams,
				conversationHistory,
			);

			expect(result.valid).toBe(true);
			expect(result.extractedParams?.orderId).toBe("ORD-456");
		});

		it("should search last 3 messages for extraction patterns", async () => {
			const tool: Tool = {
				description: "Look up an order",
				execute: async () => ({ found: true }),
				name: "lookup_order",
				parameters: z.object({
					orderId: requireUserInput(z.string(), {
						clarificationPrompt: "What's your order ID?",
						extractionPatterns: [/ORD-\w+/i],
					}).describe("The order ID"),
				}),
			};

			const proposedParams = {};
			const conversationHistory: Message[] = [
				{ content: "Old message 1", role: "user" },
				{ content: "Response 1", role: "assistant" },
				{ content: "Old message 2", role: "user" },
				{ content: "Response 2", role: "assistant" },
				{ content: "Let me try ORD-789", role: "user" },
			];

			const result = await validator.validate(
				tool,
				proposedParams,
				conversationHistory,
			);

			// Should find the order ID in the most recent user message
			expect(result.valid).toBe(true);
			expect(result.extractedParams?.orderId).toBe("ORD-789");
		});

		it("should not extract from messages outside last 3 user entries", async () => {
			const tool: Tool = {
				description: "Look up an order",
				execute: async () => ({ found: true }),
				name: "lookup_order",
				parameters: z.object({
					orderId: requireUserInput(z.string(), {
						clarificationPrompt: "What's your order ID?",
						extractionPatterns: [/ORD-\w+/i],
					}).describe("The order ID"),
				}),
			};

			const proposedParams = {};
			// Need more than 3 user messages so ORD-111 falls outside the last 3
			const conversationHistory: Message[] = [
				{ content: "Check ORD-111", role: "user" }, // 1st user message (outside last 3)
				{ content: "Response", role: "assistant" },
				{ content: "Message 2", role: "user" }, // 2nd user message
				{ content: "Response 2", role: "assistant" },
				{ content: "Message 3", role: "user" }, // 3rd user message
				{ content: "Response 3", role: "assistant" },
				{ content: "Message 4", role: "user" }, // 4th user message (last 3 starts here)
			];

			const result = await validator.validate(
				tool,
				proposedParams,
				conversationHistory,
			);

			// Should not find ORD-111 because it's outside last 3 user messages
			expect(result.valid).toBe(false);
			expect(result.missingParams).toHaveLength(1);
		});

		it("should handle empty extraction patterns gracefully", async () => {
			const tool: Tool = {
				description: "Book an appointment",
				execute: async () => ({ confirmed: true }),
				name: "book_appointment",
				parameters: z.object({
					customerName: requireUserInput(z.string(), {
						clarificationPrompt: "What's your name?",
						extractionPatterns: [], // No patterns - can't extract
					}).describe("Customer name"),
				}),
			};

			const proposedParams = {};
			const conversationHistory: Message[] = [
				{ content: "My name is John Smith", role: "user" },
			];

			const result = await validator.validate(
				tool,
				proposedParams,
				conversationHistory,
			);

			// Should fail validation - no patterns to extract name automatically
			expect(result.valid).toBe(false);
			expect(result.missingParams).toHaveLength(1);
			expect(result.missingParams[0].extractedValue).toBeNull();
		});

		it("should extract multiple parameters from same message", async () => {
			const tool: Tool = {
				description: "Book an appointment",
				execute: async () => ({ confirmed: true }),
				name: "book_appointment",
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
			};

			const proposedParams = {};
			const conversationHistory: Message[] = [
				{ content: "Can I book for 2025-12-15 at 14:30?", role: "user" },
			];

			const result = await validator.validate(
				tool,
				proposedParams,
				conversationHistory,
			);

			expect(result.valid).toBe(true);
			expect(result.extractedParams?.date).toBe("2025-12-15");
			expect(result.extractedParams?.time).toBe("14:30");
		});

		it("should prefer provided parameters over extracted ones", async () => {
			const tool: Tool = {
				description: "Look up an order",
				execute: async () => ({ found: true }),
				name: "lookup_order",
				parameters: z.object({
					orderId: requireUserInput(z.string(), {
						clarificationPrompt: "What's your order ID?",
						extractionPatterns: [/ORD-\w+/i],
					}).describe("The order ID"),
				}),
			};

			const proposedParams = { orderId: "ORD-999" }; // Explicitly provided
			const conversationHistory: Message[] = [
				{ content: "Check ORD-123", role: "user" },
			];

			const result = await validator.validate(
				tool,
				proposedParams,
				conversationHistory,
			);

			expect(result.valid).toBe(true);
			// Should use the provided value, not the extracted one
			expect(result.extractedParams?.orderId).toBeUndefined();
		});
	});

	describe("edge cases", () => {
		it("should handle tool with no parameters", async () => {
			const tool: Tool = {
				description: "Show help",
				execute: async () => ({ help: "text" }),
				name: "help",
				parameters: z.object({}),
			};

			const proposedParams = {};
			const conversationHistory: Message[] = [];

			const result = await validator.validate(
				tool,
				proposedParams,
				conversationHistory,
			);

			expect(result.valid).toBe(true);
		});

		it("should handle empty conversation history", async () => {
			const tool: Tool = {
				description: "Look up an order",
				execute: async () => ({ found: true }),
				name: "lookup_order",
				parameters: z.object({
					orderId: requireUserInput(z.string(), {
						clarificationPrompt: "What's your order ID?",
						extractionPatterns: [/ORD-\w+/i],
					}).describe("The order ID"),
				}),
			};

			const proposedParams = {};
			const conversationHistory: Message[] = [];

			const result = await validator.validate(
				tool,
				proposedParams,
				conversationHistory,
			);

			expect(result.valid).toBe(false);
			expect(result.missingParams).toHaveLength(1);
		});

		it("should handle regex patterns with global flag", async () => {
			const tool: Tool = {
				description: "Find multiple products",
				execute: async () => ({ products: [] }),
				name: "find_products",
				parameters: z.object({
					productIds: requireUserInput(z.array(z.string()), {
						clarificationPrompt: "Which products?",
						extractionPatterns: [/PROD-\d+/g],
					}).describe("Product IDs"),
				}),
			};

			const proposedParams = {};
			const conversationHistory: Message[] = [
				{ content: "I want PROD-1, PROD-2, and PROD-3", role: "user" },
			];

			const result = await validator.validate(
				tool,
				proposedParams,
				conversationHistory,
			);

			// Should extract all matches from the global pattern
			expect(result.valid).toBe(true);
		});

		it("should handle case-insensitive regex patterns", async () => {
			const tool: Tool = {
				description: "Look up an order",
				execute: async () => ({ found: true }),
				name: "lookup_order",
				parameters: z.object({
					orderId: requireUserInput(z.string(), {
						clarificationPrompt: "What's your order ID?",
						extractionPatterns: [/ord-\w+/i],
					}).describe("The order ID"),
				}),
			};

			const proposedParams = {};
			const conversationHistory: Message[] = [
				{ content: "Check my ORD-ABC order", role: "user" },
			];

			const result = await validator.validate(
				tool,
				proposedParams,
				conversationHistory,
			);

			expect(result.valid).toBe(true);
			expect(result.extractedParams?.orderId).toBe("ORD-ABC");
		});
	});
});
