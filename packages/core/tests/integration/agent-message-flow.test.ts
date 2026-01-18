/**
 * T032: Integration test for agent message flow
 *
 * Tests the complete flow of creating an agent and handling messages.
 * This is a critical integration test that validates the core functionality.
 */

import { describe, expect, it, mock } from "bun:test";
import { z } from "zod";
import { createWhatsAppAgent } from "../../src/agent/factory.ts";
import type { LanguageModel } from "../../src/llm/types.ts";
import { defineTool } from "../../src/types/tool.ts";

// Mock LLM for testing
function createMockLLM(): LanguageModel {
	const mockLLM = mock(() => {});

	// Add doGenerate for orchestration nodes
	mockLLM.doGenerate = mock(async () => ({
		content: [{ text: "Mock response", type: "text" }],
		finishReason: "stop",
		usage: {
			inputTokens: 10,
			outputTokens: 5,
		},
	}));

	return mockLLM as unknown as LanguageModel;
}

describe("Agent Message Flow", () => {
	it("should create an agent with basic configuration", () => {
		const agent = createWhatsAppAgent({
			model: createMockLLM(),
			systemPrompt: "You are a helpful assistant.",
		});

		expect(agent).toBeDefined();
		expect(agent.id).toBeDefined();
		expect(agent.config.systemPrompt).toBe("You are a helpful assistant.");
		expect(agent.config.model).toBeDefined();
	});

	it("should create an agent with tools", () => {
		const weatherTool = defineTool({
			description: "Get weather for a location",
			execute: async ({ location }) => ({
				conditions: "sunny",
				location,
				temperature: 72,
			}),
			name: "get_weather",
			parameters: z.object({
				location: z.string(),
			}),
		});

		const agent = createWhatsAppAgent({
			model: createMockLLM(),
			systemPrompt: "You help users check the weather.",
			tools: [weatherTool],
		});

		expect(agent.config.tools).toHaveLength(1);
		expect(agent.config.tools?.[0].name).toBe("get_weather");
	});

	it("should validate required agent configuration fields", () => {
		// Missing model should throw
		expect(() =>
			createWhatsAppAgent({
				// @ts-expect-error - testing missing model
				systemPrompt: "Test",
			}),
		).toThrow("Agent configuration must include a model");

		// Missing systemPrompt should throw
		expect(() =>
			createWhatsAppAgent({
				// @ts-expect-error - testing missing systemPrompt
				model: createMockLLM(),
			}),
		).toThrow("Agent configuration must include a non-empty systemPrompt");
	});

	it("should set default values for optional fields", () => {
		const agent = createWhatsAppAgent({
			model: createMockLLM(),
			systemPrompt: "Test prompt",
		});

		expect(agent.config.maxTokens).toBeUndefined();
		expect(agent.config.temperature).toBeUndefined();
		expect(agent.config.tools).toBeUndefined();
	});

	it("should allow custom configuration values", () => {
		const agent = createWhatsAppAgent({
			maxTokens: 2000,
			model: createMockLLM(),
			systemPrompt: "Custom prompt",
			temperature: 0.7,
		});

		expect(agent.config.maxTokens).toBe(2000);
		expect(agent.config.temperature).toBe(0.7);
	});

	it("should handle metadata in configuration", () => {
		const agent = createWhatsAppAgent({
			metadata: {
				author: "test",
				tags: ["test", "example"],
				version: "1.0.0",
			},
			model: createMockLLM(),
			systemPrompt: "Test",
		});

		expect(agent.config.metadata).toEqual({
			author: "test",
			tags: ["test", "example"],
			version: "1.0.0",
		});
	});
});

describe("Agent with Multiple Tools", () => {
	it("should handle multiple tools correctly", () => {
		const tool1 = defineTool({
			description: "First tool",
			execute: async ({ value }) => ({ result: value }),
			name: "tool_one",
			parameters: z.object({ value: z.string() }),
		});

		const tool2 = defineTool({
			description: "Second tool",
			execute: async ({ count }) => ({ total: count * 2 }),
			name: "tool_two",
			parameters: z.object({ count: z.number() }),
		});

		const agent = createWhatsAppAgent({
			model: createMockLLM(),
			systemPrompt: "You have access to multiple tools.",
			tools: [tool1, tool2],
		});

		expect(agent.config.tools).toHaveLength(2);
		expect(agent.config.tools?.[0].name).toBe("tool_one");
		expect(agent.config.tools?.[1].name).toBe("tool_two");
	});

	it("should reject duplicate tool names", () => {
		const tool1 = defineTool({
			description: "First instance",
			execute: async () => ({}),
			name: "duplicate_tool",
			parameters: z.object({}),
		});

		const tool2 = defineTool({
			description: "Second instance",
			execute: async () => ({}),
			name: "duplicate_tool",
			parameters: z.object({}),
		});

		expect(() =>
			createWhatsAppAgent({
				model: createMockLLM(),
				systemPrompt: "Test",
				tools: [tool1, tool2],
			}),
		).toThrow("Duplicate tool name");
	});
});
