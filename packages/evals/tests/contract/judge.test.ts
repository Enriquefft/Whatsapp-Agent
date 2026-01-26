/**
 * T140: Contract tests for LLM Judge
 * These tests define the expected contract for the judge system.
 * Tests MUST FAIL initially (TDD) until implementation is complete.
 */

import { describe, expect, it } from "bun:test";

describe("LLM Judge Contract", () => {
	describe("createJudge factory", () => {
		it("should create judge with valid cloud LLM config", async () => {
			// This test will fail until T148 (judge factory) is implemented
			const { createJudge } = await import("../../src/judge/factory.js");

			// Mock model for testing
			const mockModel = {
				modelId: "gpt-4o",
				provider: "openai",
			};

			const judge = await createJudge({
				model: mockModel as never,
				temperature: 0.2,
			});

			expect(judge).toBeDefined();
			expect(typeof judge.evaluate).toBe("function");
			expect(judge.config).toBeDefined();
			expect(judge.config.temperature).toBe(0.2);
		});

		it("should default temperature to 0.2 for consistency", async () => {
			const { createJudge } = await import("../../src/judge/factory.js");

			const mockModel = {
				modelId: "gpt-4o",
				provider: "openai",
			};

			const judge = await createJudge({
				model: mockModel as never,
			});

			expect(judge.config.temperature).toBe(0.2);
		});

		it("should warn when Ollama model is used for judging", async () => {
			const { createJudge } = await import("../../src/judge/factory.js");

			const ollamaModel = {
				modelId: "llama3",
				provider: "ollama",
			};

			// Should still create judge but with warning
			const consoleWarnSpy = Bun.spyOn(console, "warn");

			const judge = await createJudge({
				model: ollamaModel as never,
			});

			expect(judge).toBeDefined();
			expect(consoleWarnSpy).toHaveBeenCalled();

			consoleWarnSpy.mockRestore();
		});

		it("should validate config with Zod schema", async () => {
			const { createJudge, JudgeConfigSchema } = await import(
				"../../src/judge/factory.js"
			);

			expect(JudgeConfigSchema).toBeDefined();

			// Invalid config should throw
			await expect(
				createJudge({
					temperature: 2.0, // Invalid: must be 0-1
				} as never),
			).rejects.toThrow();
		});
	});

	describe("Judge.evaluate()", () => {
		it("should return structured response with score and reasoning", async () => {
			const { createJudge } = await import("../../src/judge/factory.js");
			const { JudgeResponseSchema } = await import(
				"../../src/judge/factory.js"
			);

			const mockModel = {
				doGenerate: async () => ({
					text: '{"score": 0.85, "reasoning": "The response is relevant."}',
				}),
				modelId: "gpt-4o",
				provider: "openai",
			};

			const judge = await createJudge({
				model: mockModel as never,
			});

			const response = await judge.evaluate(
				"Evaluate this response for relevance.",
			);

			// Validate response structure
			expect(response.score).toBeGreaterThanOrEqual(0);
			expect(response.score).toBeLessThanOrEqual(1);
			expect(typeof response.reasoning).toBe("string");
			expect(response.raw).toBeDefined();

			// Should pass Zod validation
			const parsed = JudgeResponseSchema.safeParse(response);
			expect(parsed.success).toBe(true);
		});

		it("should handle malformed LLM responses gracefully", async () => {
			const { createJudge } = await import("../../src/judge/factory.js");

			const mockModel = {
				doGenerate: async () => ({
					text: "This is not valid JSON",
				}),
				modelId: "gpt-4o",
				provider: "openai",
			};

			const judge = await createJudge({
				model: mockModel as never,
			});

			// Should not throw, should return fallback/error response
			const response = await judge.evaluate("Test prompt");

			expect(response).toBeDefined();
			expect(typeof response.score).toBe("number");
		});

		it("should handle API errors gracefully", async () => {
			const { createJudge } = await import("../../src/judge/factory.js");

			const mockModel = {
				doGenerate: async () => {
					throw new Error("API rate limit exceeded");
				},
				modelId: "gpt-4o",
				provider: "openai",
			};

			const judge = await createJudge({
				model: mockModel as never,
			});

			// Should throw a wrapped error with context
			await expect(judge.evaluate("Test prompt")).rejects.toThrow();
		});

		it("should respect maxTokens configuration", async () => {
			const { createJudge } = await import("../../src/judge/factory.js");

			let capturedMaxTokens: number | undefined;

			const mockModel = {
				doGenerate: async (options: { maxTokens?: number }) => {
					capturedMaxTokens = options.maxTokens;
					return {
						text: '{"score": 0.8, "reasoning": "Good"}',
					};
				},
				modelId: "gpt-4o",
				provider: "openai",
			};

			const judge = await createJudge({
				maxTokens: 512,
				model: mockModel as never,
			});

			await judge.evaluate("Test prompt");

			expect(capturedMaxTokens).toBe(512);
		});
	});

	describe("Judge prompt templates", () => {
		it("should have prompt templates for built-in metrics", async () => {
			const { METRIC_PROMPTS } = await import("../../src/judge/prompts.js");

			expect(METRIC_PROMPTS).toBeDefined();
			expect(METRIC_PROMPTS.relevance).toBeDefined();
			expect(METRIC_PROMPTS.faithfulness).toBeDefined();
			expect(METRIC_PROMPTS.hallucination).toBeDefined();
			expect(METRIC_PROMPTS.toxicity).toBeDefined();
		});

		it("should build prompts with sample data interpolation", async () => {
			const { buildJudgePrompt } = await import("../../src/judge/prompts.js");

			const sample = {
				context: "Our return policy allows returns within 30 days.",
				input: "What is your return policy?",
				output: "You can return items within 30 days of purchase.",
				responseTimeMs: 500,
				testCaseId: "test-1",
			};

			const prompt = buildJudgePrompt("relevance", sample);

			expect(prompt).toContain(sample.input);
			expect(prompt).toContain(sample.output);
		});
	});

	describe("Judge response parser", () => {
		it("should parse valid JSON responses", async () => {
			const { parseJudgeResponse } = await import("../../src/judge/parser.js");

			const rawResponse = '{"score": 0.85, "reasoning": "Well explained."}';
			const parsed = parseJudgeResponse(rawResponse);

			expect(parsed.score).toBe(0.85);
			expect(parsed.reasoning).toBe("Well explained.");
		});

		it("should extract score from natural language when JSON fails", async () => {
			const { parseJudgeResponse } = await import("../../src/judge/parser.js");

			const rawResponse =
				"The relevance score is 0.7 because the response addresses the query.";
			const parsed = parseJudgeResponse(rawResponse);

			expect(parsed.score).toBeCloseTo(0.7, 1);
			expect(parsed.reasoning).toBeDefined();
		});

		it("should handle edge cases (score out of range, missing fields)", async () => {
			const { parseJudgeResponse } = await import("../../src/judge/parser.js");

			// Score > 1 should be clamped
			const overRange = '{"score": 1.5, "reasoning": "Test"}';
			const parsed1 = parseJudgeResponse(overRange);
			expect(parsed1.score).toBeLessThanOrEqual(1);

			// Score < 0 should be clamped
			const underRange = '{"score": -0.5, "reasoning": "Test"}';
			const parsed2 = parseJudgeResponse(underRange);
			expect(parsed2.score).toBeGreaterThanOrEqual(0);
		});
	});
});
