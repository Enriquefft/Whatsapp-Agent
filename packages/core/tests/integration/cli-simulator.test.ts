/**
 * T032: Integration test for CLI simulator
 *
 * Tests the CLI simulator commands and message processing.
 * Note: Interactive REPL testing is limited; focus on command execution.
 */

import { beforeEach, describe, expect, it, mock, spyOn } from "bun:test";
import { z } from "zod";
import { createWhatsAppAgent } from "../../src/agent/factory.ts";
import type { LanguageModel } from "../../src/llm/types.ts";
import {
	type CommandContext,
	executeCommand,
} from "../../src/simulator/cli-commands.ts";
import {
	formatHelp,
	formatMessage,
	formatToolsList,
	formatWelcome,
} from "../../src/simulator/cli-formatter.ts";
import { defineTool } from "../../src/types/tool.ts";

// Create mock LLM for testing - implements AI SDK v6 spec (v3)
function createMockLLM(): LanguageModel {
	const mockLLM: Partial<LanguageModel> = {
		// Mock doGenerate - AI SDK v6 LanguageModelV3GenerateResult format
		doGenerate: mock(async () => ({
			content: [{ text: "Hello! How can I help you?", type: "text" }],
			finishReason: { raw: "stop", unified: "stop" },
			usage: { inputTokens: 10, outputTokens: 5, totalTokens: 15 },
			warnings: [],
		})),

		// Required for streaming - v3 format
		doStream: mock(async () => ({
			stream: (async function* () {
				yield { text: "Hello!", type: "text" };
				yield {
					finishReason: { raw: "stop", unified: "stop" },
					type: "finish",
					usage: { inputTokens: 10, outputTokens: 5, totalTokens: 15 },
				};
			})(),
			warnings: [],
		})),
		modelId: "mock-model",
		provider: "mock",
		// AI SDK v6 required properties (v3 spec)
		specificationVersion: "v3",
	};
	return mockLLM as LanguageModel;
}

describe("CLI Simulator Integration", () => {
	let agent: ReturnType<typeof createWhatsAppAgent>;
	let context: CommandContext;

	beforeEach(() => {
		agent = createWhatsAppAgent({
			model: createMockLLM(),
			systemPrompt: "You are a helpful assistant.",
		});

		context = {
			agent,
			tenantId: "test-tenant",
			userId: "test-user",
		};
	});

	describe("Command Execution", () => {
		describe("/help command", () => {
			it("should return help text for /help", async () => {
				const result = await executeCommand("/help", context);
				expect(result.output).toBeDefined();
				expect(result.output).toContain("Commands");
				expect(result.exit).toBeUndefined();
				expect(result.reset).toBeUndefined();
			});

			it("should return help text for /h alias", async () => {
				const result = await executeCommand("/h", context);
				expect(result.output).toBeDefined();
				expect(result.output).toContain("Commands");
			});
		});

		describe("/reset command", () => {
			it("should reset conversation state", async () => {
				const result = await executeCommand("/reset", context);
				expect(result.reset).toBe(true);
				expect(result.output).toContain("reset");
			});

			it("should reset with /r alias", async () => {
				const result = await executeCommand("/r", context);
				expect(result.reset).toBe(true);
			});
		});

		describe("/history command", () => {
			it("should indicate no history when no conversation", async () => {
				const result = await executeCommand("/history", context);
				expect(result.output).toContain("No conversation");
			});

			it("should work with /hist alias", async () => {
				const result = await executeCommand("/hist", context);
				expect(result.output).toBeDefined();
			});
		});

		describe("/tools command", () => {
			it("should indicate no tools when agent has none", async () => {
				const result = await executeCommand("/tools", context);
				expect(result.output).toContain("No tools");
			});

			it("should list tools when agent has tools", async () => {
				const weatherTool = defineTool({
					description: "Get weather for a location",
					execute: async () => ({ temp: 72 }),
					name: "get_weather",
					parameters: z.object({
						location: z.string(),
					}),
				});

				const agentWithTools = createWhatsAppAgent({
					model: createMockLLM(),
					systemPrompt: "You are a helpful assistant.",
					tools: [weatherTool],
				});

				const contextWithTools = {
					...context,
					agent: agentWithTools,
				};

				const result = await executeCommand("/tools", contextWithTools);
				expect(result.output).toContain("get_weather");
			});

			it("should work with /t alias", async () => {
				const result = await executeCommand("/t", context);
				expect(result.output).toBeDefined();
			});
		});

		describe("/state command", () => {
			it("should indicate no active conversation when none exists", async () => {
				const result = await executeCommand("/state", context);
				expect(result.output).toContain("No active conversation");
			});

			it("should work with /s alias", async () => {
				const result = await executeCommand("/s", context);
				expect(result.output).toBeDefined();
			});
		});

		describe("/exit command", () => {
			it("should return exit flag for /exit", async () => {
				const result = await executeCommand("/exit", context);
				expect(result.exit).toBe(true);
			});

			it("should return exit flag for /quit", async () => {
				const result = await executeCommand("/quit", context);
				expect(result.exit).toBe(true);
			});

			it("should return exit flag for /q", async () => {
				const result = await executeCommand("/q", context);
				expect(result.exit).toBe(true);
			});
		});

		describe("/clear command", () => {
			it("should return empty result for /clear", async () => {
				const consoleClearSpy = spyOn(console, "clear").mockImplementation(
					() => {},
				);
				const result = await executeCommand("/clear", context);
				expect(result.output).toBeUndefined();
				expect(result.exit).toBeUndefined();
				expect(result.reset).toBeUndefined();
				consoleClearSpy.mockRestore();
			});

			it("should work with /cls alias", async () => {
				const consoleClearSpy = spyOn(console, "clear").mockImplementation(
					() => {},
				);
				const result = await executeCommand("/cls", context);
				expect(result.output).toBeUndefined();
				consoleClearSpy.mockRestore();
			});
		});

		describe("unknown commands", () => {
			it("should return error message for unknown commands", async () => {
				const result = await executeCommand("/unknown", context);
				expect(result.output).toContain("Unknown command");
				expect(result.output).toContain("/unknown");
			});
		});
	});

	describe("Formatting Functions", () => {
		describe("formatWelcome", () => {
			it("should format welcome message", () => {
				const welcome = formatWelcome(agent);
				expect(welcome).toContain("WhatsAgent");
			});
		});

		describe("formatHelp", () => {
			it("should include all commands", () => {
				const help = formatHelp();
				expect(help).toContain("/help");
				expect(help).toContain("/reset");
				expect(help).toContain("/history");
				expect(help).toContain("/tools");
				expect(help).toContain("/exit");
			});
		});

		describe("formatMessage", () => {
			it("should format user messages", () => {
				const formatted = formatMessage("user", "Hello");
				expect(formatted).toBeDefined();
			});

			it("should format assistant messages", () => {
				const formatted = formatMessage("assistant", "Hi there!");
				expect(formatted).toBeDefined();
			});

			it("should format error messages", () => {
				const formatted = formatMessage("error", "Something went wrong");
				expect(formatted).toBeDefined();
			});
		});

		describe("formatToolsList", () => {
			it("should format tools list", () => {
				const tools = [
					defineTool({
						description: "First tool",
						execute: async () => ({}),
						name: "tool1",
						parameters: z.object({}),
					}),
					defineTool({
						description: "Second tool",
						execute: async () => ({}),
						name: "tool2",
						parameters: z.object({}),
					}),
				];

				const formatted = formatToolsList(tools);
				expect(formatted).toContain("tool1");
				expect(formatted).toContain("tool2");
			});
		});
	});

	describe("Case Insensitivity", () => {
		it("should handle uppercase commands", async () => {
			const result = await executeCommand("/HELP", context);
			expect(result.output).toContain("Commands");
		});

		it("should handle mixed case commands", async () => {
			const result = await executeCommand("/HeLp", context);
			expect(result.output).toContain("Commands");
		});
	});
});
