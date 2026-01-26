/**
 * Tool Router Unit Tests
 */

import { describe, expect, test } from "bun:test";
import { z } from "zod";
import type { ConversationState } from "../../src/types/state.js";
import type { Tool } from "../../src/types/tool.js";
import { createToolRouter } from "../../src/tools/router.js";

// Mock tools for testing
const createMockTool = (name: string): Tool => ({
	name,
	description: `Mock tool ${name}`,
	parameters: z.object({}),
	async execute() {
		return { success: true };
	},
});

const triageTool = createMockTool("triage");
const scheduleTool = createMockTool("schedule_appointment");
const salesTool = createMockTool("send_package_offer");
const searchTool = createMockTool("search_knowledge");

const allTools = [triageTool, scheduleTool, salesTool, searchTool];

describe("Tool Router", () => {
	describe("createToolRouter", () => {
		test("should create router with all tools", () => {
			const router = createToolRouter({
				tools: allTools,
				router: () => allTools,
			});

			expect(router.getAllTools()).toEqual(allTools);
		});

		test("should validate unique tool names", () => {
			expect(() => {
				createToolRouter({
					tools: [triageTool, triageTool], // Duplicate
					router: () => [triageTool],
				});
			}).toThrow("Duplicate tool name \"triage\"");
		});

		test("should detect duplicate names", () => {
			const duplicate1 = createMockTool("duplicate");
			const duplicate2 = createMockTool("duplicate");

			expect(() => {
				createToolRouter({
					tools: [duplicate1, duplicate2],
					router: () => [],
				});
			}).toThrow("Duplicate tool name \"duplicate\"");
		});
	});

	describe("getTools", () => {
		test("should filter tools based on state", async () => {
			const router = createToolRouter<ConversationState>({
				tools: allTools,
				router: (state) => {
					// Only allow triage for new conversations
					if (state.metadata?.onboardingState === "new") {
						return [triageTool];
					}
					return allTools;
				},
			});

			const newState: ConversationState = {
				conversationId: "test-123",
				metadata: { onboardingState: "new" },
				messages: [],
			};

			const tools = await router.getTools(newState, {
				conversationId: "test-123",
				messageCount: 1,
			});

			expect(tools).toEqual([triageTool]);
		});

		test("should return all tools when state allows", async () => {
			const router = createToolRouter<ConversationState>({
				tools: allTools,
				router: () => allTools,
			});

			const state: ConversationState = {
				conversationId: "test-123",
				metadata: {},
				messages: [],
			};

			const tools = await router.getTools(state, {
				conversationId: "test-123",
				userId: "user-123",
				channel: "text",
			});

			expect(tools).toEqual(allTools);
		});

		test("should support context-aware routing", async () => {
			const router = createToolRouter<ConversationState>({
				tools: allTools,
				router: (_state, context) => {
					// Limit tools for early conversation
					if (context.messageCount < 3) {
						return [triageTool, searchTool];
					}
					return allTools;
				},
			});

			const state: ConversationState = {
				conversationId: "test-123",
				metadata: {},
				messages: [],
			};

			// Early conversation
			const earlyTools = await router.getTools(state, {
				conversationId: "test-123",
				messageCount: 1,
			});
			expect(earlyTools).toEqual([triageTool, searchTool]);

			// Later conversation
			const laterTools = await router.getTools(state, {
				conversationId: "test-123",
				messageCount: 5,
			});
			expect(laterTools).toEqual(allTools);
		});

		test("should handle empty tool list", async () => {
			const router = createToolRouter<ConversationState>({
				tools: allTools,
				router: () => [],
			});

			const state: ConversationState = {
				conversationId: "test-123",
				metadata: {},
				messages: [],
			};

			const tools = await router.getTools(state, {
				conversationId: "test-123",
				userId: "user-123",
				channel: "text",
			});

			expect(tools).toEqual([]);
		});
	});

	describe("getAnalytics", () => {
		test("should return undefined when no analytics provided", () => {
			const router = createToolRouter({
				tools: allTools,
				router: () => allTools,
			});

			expect(router.getAnalytics()).toBeUndefined();
		});

		test("should return analytics when provided", () => {
			const mockAnalytics = {
				track: () => {},
			};

			const router = createToolRouter({
				tools: allTools,
				router: () => allTools,
				analytics: mockAnalytics,
			});

			expect(router.getAnalytics()).toBe(mockAnalytics);
		});
	});

	describe("analytics tracking", () => {
		test("should track tool selection events", async () => {
			let trackedEvent: unknown = null;

			const router = createToolRouter<ConversationState>({
				tools: allTools,
				router: () => [triageTool, searchTool],
				analytics: {
					track: (event) => {
						trackedEvent = event;
					},
				},
			});

			const state: ConversationState = {
				conversationId: "test-123",
				metadata: {},
				messages: [],
			};

			await router.getTools(state, {
				conversationId: "test-123",
				messageCount: 1,
			});

			expect(trackedEvent).toBeDefined();
			expect(trackedEvent).toMatchObject({
				conversationId: "test-123",
				selectedTools: ["triage", "search_knowledge"],
				availableTools: ["triage", "schedule_appointment", "send_package_offer", "search_knowledge"],
			});
		});

		test("should handle async analytics tracking", async () => {
			let trackedEvent: unknown = null;
			let trackingCompleted = false;

			const router = createToolRouter<ConversationState>({
				tools: allTools,
				router: () => [triageTool],
				analytics: {
					track: async (event) => {
						// Simulate async operation
						await new Promise((resolve) => setTimeout(resolve, 10));
						trackedEvent = event;
						trackingCompleted = true;
					},
				},
			});

			const state: ConversationState = {
				conversationId: "test-123",
				metadata: {},
				messages: [],
			};

			const tools = await router.getTools(state, {
				conversationId: "test-123",
				userId: "user-123",
				channel: "text",
			});

			// Tool selection should return immediately (non-blocking)
			expect(tools).toEqual([triageTool]);

			// Wait for async tracking to complete
			await new Promise((resolve) => setTimeout(resolve, 20));

			expect(trackingCompleted).toBe(true);
			expect(trackedEvent).toBeDefined();
		});

		test("should not throw if analytics tracking fails", async () => {
			const router = createToolRouter<ConversationState>({
				tools: allTools,
				router: () => [triageTool],
				analytics: {
					track: () => {
						throw new Error("Analytics service unavailable");
					},
				},
			});

			const state: ConversationState = {
				conversationId: "test-123",
				metadata: {},
				messages: [],
			};

			// Should not throw
			await expect(
				router.getTools(state, {
					conversationId: "test-123",
					messageCount: 1,
				})
			).resolves.toEqual([triageTool]);
		});
	});

	describe("complex routing scenarios", () => {
		test("should route based on metadata flags", async () => {
			const router = createToolRouter<ConversationState>({
				tools: allTools,
				router: (state) => {
					const tools: Tool[] = [triageTool];

					if (state.metadata?.packageOfferSent) {
						tools.push(salesTool);
					}

					if (state.metadata?.firstConsultationScheduled) {
						tools.push(scheduleTool);
					}

					return tools;
				},
			});

			// State with package offer sent
			const state1: ConversationState = {
				conversationId: "test-123",
				metadata: { packageOfferSent: true },
				messages: [],
			};

			const tools1 = await router.getTools(state1, {
				conversationId: "test-123",
				messageCount: 5,
			});
			expect(tools1).toEqual([triageTool, salesTool]);

			// State with consultation scheduled
			const state2: ConversationState = {
				conversationId: "test-456",
				metadata: { firstConsultationScheduled: true },
				messages: [],
			};

			const tools2 = await router.getTools(state2, {
				conversationId: "test-456",
				messageCount: 5,
			});
			expect(tools2).toEqual([triageTool, scheduleTool]);

			// State with both flags
			const state3: ConversationState = {
				conversationId: "test-789",
				metadata: {
					packageOfferSent: true,
					firstConsultationScheduled: true,
				},
				messages: [],
			};

			const tools3 = await router.getTools(state3, {
				conversationId: "test-789",
				messageCount: 5,
			});
			expect(tools3).toEqual([triageTool, salesTool, scheduleTool]);
		});

		test("should reduce tool availability by 60% for focused interaction", async () => {
			const manyTools = Array.from({ length: 10 }, (_, i) =>
				createMockTool(`tool_${i}`)
			);

			const router = createToolRouter<ConversationState>({
				tools: manyTools,
				router: (state) => {
					// Default: return only 40% of tools (60% reduction)
					const toolCount = Math.ceil(manyTools.length * 0.4);
					return manyTools.slice(0, toolCount);
				},
			});

			const state: ConversationState = {
				conversationId: "test-123",
				metadata: {},
				messages: [],
			};

			const tools = await router.getTools(state, {
				conversationId: "test-123",
				userId: "user-123",
				channel: "text",
			});

			// Should return 4 tools (40% of 10)
			expect(tools.length).toBe(4);
			expect(tools.length / manyTools.length).toBeCloseTo(0.4, 1);
		});
	});
});
