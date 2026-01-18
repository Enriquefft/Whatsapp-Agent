/**
 * T031: Contract test for LLM providers
 *
 * Tests that all LLM providers can be created and return proper LanguageModel types.
 * This ensures the provider factories work correctly with AI SDK v6.
 */

import { describe, expect, it } from "bun:test";
import { createAnthropicModel } from "../../src/llm/providers/anthropic.ts";
import { createGoogleModel } from "../../src/llm/providers/google.ts";
import { createOllamaModel } from "../../src/llm/providers/ollama.ts";
import { createOpenAIModel } from "../../src/llm/providers/openai.ts";

describe("LLM Provider Contracts", () => {
	describe("Ollama Provider", () => {
		it("should create a model instance with default config", () => {
			const model = createOllamaModel({
				model: "llama3.2",
				provider: "ollama",
			});

			expect(model).toBeDefined();
			expect(typeof model).toBe("object");
			expect(model).toHaveProperty("doGenerate");
		});

		it("should create a model instance with custom baseURL", () => {
			const model = createOllamaModel({
				baseURL: "http://custom-ollama:11434",
				model: "llama3.2",
				provider: "ollama",
			});

			expect(model).toBeDefined();
		});
	});

	describe("Anthropic Provider", () => {
		it("should create a model instance", () => {
			const model = createAnthropicModel({
				apiKey: "test-key",
				model: "claude-3-5-sonnet-20241022",
				provider: "anthropic",
			});

			expect(model).toBeDefined();
			expect(typeof model).toBe("object");
			expect(model).toHaveProperty("doGenerate");
		});
	});

	describe("OpenAI Provider", () => {
		it("should create a model instance", () => {
			const model = createOpenAIModel({
				apiKey: "test-key",
				model: "gpt-4o",
				provider: "openai",
			});

			expect(model).toBeDefined();
			expect(typeof model).toBe("object");
			expect(model).toHaveProperty("doGenerate");
		});

		it("should create a model instance with custom baseURL", () => {
			const model = createOpenAIModel({
				apiKey: "test-key",
				baseURL: "https://custom-openai-api.com/v1",
				model: "gpt-4o",
				provider: "openai",
			});

			expect(model).toBeDefined();
		});
	});

	describe("Google Provider", () => {
		it("should create a model instance", () => {
			const model = createGoogleModel({
				apiKey: "test-key",
				model: "gemini-2.0-flash-exp",
				provider: "google",
			});

			expect(model).toBeDefined();
			expect(typeof model).toBe("object");
			expect(model).toHaveProperty("doGenerate");
		});
	});
});
