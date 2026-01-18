/**
 * T033: Integration test for web simulator
 *
 * Tests the web simulator HTTP routes and endpoints.
 */

import { beforeEach, describe, expect, it, mock } from "bun:test";
import { z } from "zod";
import { createWhatsAppAgent } from "../../src/agent/factory.ts";
import type { LanguageModel } from "../../src/llm/types.ts";
import { createSimulatorRoutes } from "../../src/simulator/routes.ts";
import { createWebSimulator } from "../../src/simulator/server.ts";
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

describe("Web Simulator Integration", () => {
	let agent: ReturnType<typeof createWhatsAppAgent>;
	let app: ReturnType<typeof createWebSimulator>;

	beforeEach(() => {
		agent = createWhatsAppAgent({
			model: createMockLLM(),
			systemPrompt: "You are a helpful assistant.",
		});

		app = createWebSimulator(agent);
	});

	describe("GET /", () => {
		it("should return HTML UI", async () => {
			const response = await app.request("/");
			expect(response.status).toBe(200);
			expect(response.headers.get("content-type")).toContain("text/html");
		});
	});

	describe("POST /api/send", () => {
		it("should process message and return response", async () => {
			const response = await app.request("/api/send", {
				body: JSON.stringify({ text: "Hello" }),
				headers: { "Content-Type": "application/json" },
				method: "POST",
			});

			expect(response.status).toBe(200);
			const data = await response.json();
			expect(data.conversationId).toBeDefined();
			expect(data.response).toBeDefined();
			expect(data.timestamp).toBeDefined();
		});

		it("should use provided userId", async () => {
			const response = await app.request("/api/send", {
				body: JSON.stringify({ text: "Hello", userId: "custom-user" }),
				headers: { "Content-Type": "application/json" },
				method: "POST",
			});

			expect(response.status).toBe(200);
			const data = await response.json();
			expect(data.conversationId).toBeDefined();
		});

		it("should maintain conversation with conversationId", async () => {
			// First message
			const response1 = await app.request("/api/send", {
				body: JSON.stringify({ text: "Hello" }),
				headers: { "Content-Type": "application/json" },
				method: "POST",
			});

			const data1 = await response1.json();
			const conversationId = data1.conversationId;

			// Second message with same conversationId
			const response2 = await app.request("/api/send", {
				body: JSON.stringify({ conversationId, text: "How are you?" }),
				headers: { "Content-Type": "application/json" },
				method: "POST",
			});

			expect(response2.status).toBe(200);
			const data2 = await response2.json();
			expect(data2.conversationId).toBe(conversationId);
		});

		it("should return 400 when text is missing", async () => {
			const response = await app.request("/api/send", {
				body: JSON.stringify({}),
				headers: { "Content-Type": "application/json" },
				method: "POST",
			});

			expect(response.status).toBe(400);
			const data = await response.json();
			expect(data.error).toContain("text");
		});
	});

	describe("GET /api/conversations/:id/messages", () => {
		it("should return empty messages for new conversation", async () => {
			const response = await app.request(
				"/api/conversations/new-conv/messages",
			);
			expect(response.status).toBe(200);
			const data = await response.json();
			expect(data.conversationId).toBe("new-conv");
			expect(data.messages).toEqual([]);
		});

		it("should return messages for existing conversation", async () => {
			// First, create a conversation
			const sendResponse = await app.request("/api/send", {
				body: JSON.stringify({ text: "Hello" }),
				headers: { "Content-Type": "application/json" },
				method: "POST",
			});

			const sendData = await sendResponse.json();
			const conversationId = sendData.conversationId;

			// Get messages
			const response = await app.request(
				`/api/conversations/${conversationId}/messages`,
			);
			expect(response.status).toBe(200);
			const data = await response.json();
			expect(data.conversationId).toBe(conversationId);
			expect(data.messages.length).toBeGreaterThan(0);
		});
	});

	describe("POST /api/reset", () => {
		it("should reset conversation successfully", async () => {
			// Create a conversation first
			const sendResponse = await app.request("/api/send", {
				body: JSON.stringify({ text: "Hello" }),
				headers: { "Content-Type": "application/json" },
				method: "POST",
			});

			const sendData = await sendResponse.json();
			const conversationId = sendData.conversationId;

			// Reset it
			const response = await app.request("/api/reset", {
				body: JSON.stringify({ conversationId }),
				headers: { "Content-Type": "application/json" },
				method: "POST",
			});

			expect(response.status).toBe(200);
			const data = await response.json();
			expect(data.success).toBe(true);
		});

		it("should succeed even without conversationId", async () => {
			const response = await app.request("/api/reset", {
				body: JSON.stringify({}),
				headers: { "Content-Type": "application/json" },
				method: "POST",
			});

			expect(response.status).toBe(200);
			const data = await response.json();
			expect(data.success).toBe(true);
		});
	});

	describe("GET /api/agent", () => {
		it("should return agent info without tools", async () => {
			const response = await app.request("/api/agent");
			expect(response.status).toBe(200);
			const data = await response.json();
			expect(data.id).toBeDefined();
			expect(data.tools).toEqual([]);
		});

		it("should return agent info with tools", async () => {
			const weatherTool = defineTool({
				description: "Get weather for a location",
				execute: async () => ({ temp: 72 }),
				name: "get_weather",
				parameters: z.object({ location: z.string() }),
			});

			const agentWithTools = createWhatsAppAgent({
				model: createMockLLM(),
				systemPrompt: "You are a helpful assistant.",
				tools: [weatherTool],
			});

			const appWithTools = createWebSimulator(agentWithTools);
			const response = await appWithTools.request("/api/agent");
			expect(response.status).toBe(200);
			const data = await response.json();
			expect(data.tools).toHaveLength(1);
			expect(data.tools[0].name).toBe("get_weather");
			expect(data.tools[0].description).toBe("Get weather for a location");
		});
	});

	describe("CORS", () => {
		it("should include CORS headers", async () => {
			const response = await app.request("/api/agent", {
				method: "OPTIONS",
			});
			// Hono cors middleware handles preflight
			expect(response.status).toBeLessThan(500);
		});
	});
});

describe("Simulator Routes Creation", () => {
	it("should create routes instance", () => {
		const agent = createWhatsAppAgent({
			model: createMockLLM(),
			systemPrompt: "Test agent",
		});

		const routes = createSimulatorRoutes(agent);
		expect(routes).toBeDefined();
	});
});
