/**
 * T033: Integration test for tool execution
 *
 * Tests that tools can be defined, validated, and their contracts work correctly.
 */

import { describe, expect, it } from "bun:test";
import { z } from "zod";
import { defineTool } from "../../src/types/tool.ts";

describe("Tool Execution", () => {
	describe("defineTool", () => {
		it("should create a valid tool definition", () => {
			const tool = defineTool({
				description: "Get current weather for a location",
				execute: async ({ location, units }) => {
					return {
						conditions: "sunny",
						location,
						temperature: 72,
						units: units ?? "fahrenheit",
					};
				},
				name: "get_weather",
				parameters: z.object({
					location: z.string(),
					units: z.enum(["celsius", "fahrenheit"]).optional(),
				}),
			});

			expect(tool.name).toBe("get_weather");
			expect(tool.description).toBe("Get current weather for a location");
			expect(tool.parameters).toBeDefined();
			expect(typeof tool.execute).toBe("function");
		});

		it("should execute tool with valid parameters", async () => {
			const tool = defineTool({
				description: "Calculate order total with tax",
				execute: async ({ subtotal, taxRate }) => {
					const tax = subtotal * taxRate;
					const total = subtotal + tax;
					return { subtotal, tax, total };
				},
				name: "calculate_total",
				parameters: z.object({
					subtotal: z.number().positive(),
					taxRate: z.number().min(0).max(1),
				}),
			});

			const result = await tool.execute(
				{ subtotal: 100, taxRate: 0.08 },
				{
					channel: "text" as const,
					conversationId: "test-conv",
					userId: "test-user",
				},
			);

			expect(result).toEqual({
				subtotal: 100,
				tax: 8,
				total: 108,
			});
		});

		it("should reject invalid tool names", () => {
			expect(() =>
				defineTool({
					description: "Test tool",
					execute: async () => ({}),
					name: "invalid name with spaces",
					parameters: z.object({}),
				}),
			).toThrow('Tool name "invalid name with spaces" is invalid');
		});

		it("should reject tool names that are too long", () => {
			const longName = "a".repeat(65);
			expect(() =>
				defineTool({
					description: "Test tool",
					execute: async () => ({}),
					name: longName,
					parameters: z.object({}),
				}),
			).toThrow("Tool name");
		});

		it("should reject descriptions that are too long", () => {
			const longDescription = "a".repeat(1025);
			expect(() =>
				defineTool({
					description: longDescription,
					execute: async () => ({}),
					name: "test_tool",
					parameters: z.object({}),
				}),
			).toThrow("Tool description is too long");
		});

		it("should handle tool execution errors gracefully", async () => {
			const tool = defineTool({
				description: "A tool that fails",
				execute: async ({ shouldFail }) => {
					if (shouldFail) {
						throw new Error("Tool execution failed");
					}
					return { success: true };
				},
				name: "failing_tool",
				parameters: z.object({
					shouldFail: z.boolean(),
				}),
			});

			await expect(
				tool.execute(
					{ shouldFail: true },
					{
						channel: "text" as const,
						conversationId: "test-conv",
						userId: "test-user",
					},
				),
			).rejects.toThrow("Tool execution failed");
		});

		it("should pass context to tool execution", async () => {
			const tool = defineTool({
				description: "A tool that uses context",
				execute: async ({ action }, context) => {
					return {
						action,
						channel: context.channel,
						conversationId: context.conversationId,
						userId: context.userId,
					};
				},
				name: "context_aware_tool",
				parameters: z.object({
					action: z.string(),
				}),
			});

			const result = await tool.execute(
				{ action: "test" },
				{
					channel: "text" as const,
					conversationId: "conv-123",
					tenantId: "tenant-789",
					userId: "user-456",
				},
			);

			expect(result).toEqual({
				action: "test",
				channel: "text",
				conversationId: "conv-123",
				userId: "user-456",
			});
		});
	});

	describe("Tool with complex parameters", () => {
		it("should handle nested object parameters", async () => {
			const tool = defineTool({
				description: "Create a new order",
				execute: async ({ customer, items }) => {
					return {
						customer,
						itemCount: items.length,
						orderId: "order-123",
					};
				},
				name: "create_order",
				parameters: z.object({
					customer: z.object({
						email: z.string().email(),
						name: z.string(),
					}),
					items: z.array(
						z.object({
							id: z.string(),
							quantity: z.number().positive(),
						}),
					),
					metadata: z.record(z.string(), z.unknown()).optional(),
				}),
			});

			const result = await tool.execute(
				{
					customer: {
						email: "john@example.com",
						name: "John Doe",
					},
					items: [
						{ id: "item-1", quantity: 2 },
						{ id: "item-2", quantity: 1 },
					],
				},
				{
					channel: "text" as const,
					conversationId: "test-conv",
					userId: "test-user",
				},
			);

			expect(result.orderId).toBe("order-123");
			expect(result.customer.name).toBe("John Doe");
			expect(result.itemCount).toBe(2);
		});
	});
});
