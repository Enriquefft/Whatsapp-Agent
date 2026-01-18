/**
 * Example 08: Graph-Based Workflow Orchestration
 *
 * This example demonstrates how to build complex conversational workflows
 * using the graph-based orchestration system.
 *
 * Features demonstrated:
 * - Multi-step conversation flows
 * - Conditional routing based on intent
 * - State management
 * - Checkpointing for recovery
 *
 * Run: npx tsx examples/08-graph-workflow.ts
 */

// Import all graph orchestration utilities from the main package
import {
	always,
	createAssistantMessage,
	createFlow,
	createInMemoryCheckpointer,
	defineFlow,
	type Message,
} from "../packages/core/src/index.js";
import type { NodeContext } from "../packages/core/src/orchestration/index.js";
import type { ConversationState } from "../packages/core/src/types/state.js";

// =============================================================================
// Custom State Schema
// =============================================================================

/**
 * Extended state for our customer support flow
 * Note: With exactOptionalPropertyTypes, optional fields must include | undefined
 */
interface SupportFlowState extends ConversationState {
	data: {
		intent?:
			| "question"
			| "complaint"
			| "order_status"
			| "greeting"
			| "unknown"
			| undefined;
		customerId?: string | undefined;
		orderId?: string | undefined;
		retrievedContext?: string[] | undefined;
		isValid?: boolean | undefined;
		validationAttempts?: number | undefined;
		requiresHandoff?: boolean | undefined;
		handoffReason?: string | undefined;
		sentiment?: "positive" | "negative" | "neutral" | undefined;
	};
}

// Note: Zod schemas for state validation are optional.
// In this example, we omit runtime validation to keep things simple.
// For production use, create a proper MessageSchema that matches the Message type.

// =============================================================================
// Helper to get last message content safely
// =============================================================================

function getLastMessageContent(messages: Message[]): string {
	const lastMessage = messages[messages.length - 1];
	return lastMessage?.content?.toLowerCase() ?? "";
}

// =============================================================================
// Helper to create response message
// =============================================================================

function createResponseMessage(
	conversationId: string,
	content: string,
): Message {
	return createAssistantMessage({ content, conversationId });
}

// =============================================================================
// Example 1: Simple Linear Flow
// =============================================================================

/**
 * A simple 3-step flow: Classify -> Retrieve -> Generate
 */
export const simpleRAGFlow = createFlow<SupportFlowState>("simple-rag")
	.start("classify")

	// Step 1: Classify user intent
	.node(
		"classify",
		async (
			state: SupportFlowState,
			context: NodeContext,
		): Promise<Partial<SupportFlowState>> => {
			const content = getLastMessageContent(state.messages);

			let intent: SupportFlowState["data"]["intent"] = "unknown";
			if (content.includes("order") || content.includes("status")) {
				intent = "order_status";
			} else if (content.includes("complaint") || content.includes("problem")) {
				intent = "complaint";
			} else if (content.includes("hello") || content.includes("hi")) {
				intent = "greeting";
			} else if (content.includes("?")) {
				intent = "question";
			}

			context.logger?.info?.(`Classified intent: ${intent}`);

			return {
				data: { ...state.data, intent },
			};
		},
	)

	// Step 2: Retrieve relevant context
	.node(
		"retrieve",
		async (
			state: SupportFlowState,
			context: NodeContext,
		): Promise<Partial<SupportFlowState>> => {
			// Mock retrieval (in production, use createRetrieveNode with a real vector store)
			const mockContext = [
				"Our return policy allows returns within 30 days.",
				"Order tracking is available in your account dashboard.",
				"Customer support hours are 9 AM - 5 PM EST.",
			];

			context.logger?.info?.("Retrieved context documents");

			return {
				data: { ...state.data, retrievedContext: mockContext },
			};
		},
	)

	// Step 3: Generate response
	.node(
		"generate",
		async (state: SupportFlowState): Promise<Partial<SupportFlowState>> => {
			const { intent, retrievedContext } = state.data;
			const firstContext = retrievedContext?.[0];

			// Build response based on intent and context
			let response = "Thank you for your message. ";

			if (intent === "greeting") {
				response = "Hello! Welcome to our support. How can I help you today?";
			} else if (intent === "order_status") {
				response +=
					"I can help you check your order status. Could you please provide your order ID?";
			} else if (intent === "complaint") {
				response +=
					"I'm sorry to hear you're having an issue. Let me connect you with a specialist who can help.";
			} else if (firstContext) {
				response += `Based on our information: ${firstContext}`;
			} else {
				response += "How can I assist you?";
			}

			// Add response to messages
			const newMessage = createResponseMessage(state.conversationId, response);

			return {
				messages: [...state.messages, newMessage],
			};
		},
	)

	// Define transitions
	.alwaysTo("classify", "retrieve")
	.alwaysTo("retrieve", "generate")
	.end("generate")

	.build();

// =============================================================================
// Example 2: Branching Flow with Conditional Routing
// =============================================================================

/**
 * A flow that routes to different handlers based on intent
 */
export const branchingFlow = defineFlow<SupportFlowState>({
	edges: [
		// Greeting path
		{
			condition: (s: SupportFlowState) => s.data.intent === "greeting",
			from: "classify",
			priority: 4,
			to: "handleGreeting",
		},
		// Question path
		{
			condition: (s: SupportFlowState) => s.data.intent === "question",
			from: "classify",
			priority: 3,
			to: "handleQuestion",
		},
		// Order status path
		{
			condition: (s: SupportFlowState) => s.data.intent === "order_status",
			from: "classify",
			priority: 2,
			to: "handleOrder",
		},
		// Complaint path (escalate)
		{
			condition: (s: SupportFlowState) => s.data.intent === "complaint",
			from: "classify",
			priority: 1,
			to: "handleComplaint",
		},
		// Default path
		{
			condition: always(),
			from: "classify",
			priority: 0,
			to: "handleQuestion",
		},

		// All handlers lead to response (except complaint)
		{ from: "handleGreeting", to: "respond" },
		{ from: "handleQuestion", to: "respond" },
		{ from: "handleOrder", to: "respond" },
		{ from: "handleComplaint", to: "handoff" },
	],
	ends: ["respond", "handoff"],
	entry: "classify",
	id: "branching-support",
	nodes: [
		{
			execute: async (
				state: SupportFlowState,
			): Promise<Partial<SupportFlowState>> => {
				const content = getLastMessageContent(state.messages);

				let intent: SupportFlowState["data"]["intent"] = "unknown";
				if (content.includes("angry") || content.includes("furious")) {
					intent = "complaint";
				} else if (content.includes("order")) {
					intent = "order_status";
				} else if (content.includes("hi") || content.includes("hello")) {
					intent = "greeting";
				} else {
					intent = "question";
				}

				return { data: { ...state.data, intent } };
			},
			id: "classify",
		},
		{
			execute: async (
				state: SupportFlowState,
			): Promise<Partial<SupportFlowState>> => ({
				data: {
					...state.data,
					retrievedContext: ["Greet the customer warmly."],
				},
			}),
			id: "handleGreeting",
		},
		{
			execute: async (
				state: SupportFlowState,
			): Promise<Partial<SupportFlowState>> => ({
				data: {
					...state.data,
					retrievedContext: ["Answer based on knowledge base."],
				},
			}),
			id: "handleQuestion",
		},
		{
			execute: async (
				state: SupportFlowState,
			): Promise<Partial<SupportFlowState>> => ({
				data: {
					...state.data,
					retrievedContext: ["Check order status in database."],
				},
			}),
			id: "handleOrder",
		},
		{
			execute: async (
				state: SupportFlowState,
			): Promise<Partial<SupportFlowState>> => ({
				data: {
					...state.data,
					handoffReason: "Escalated complaint",
					requiresHandoff: true,
				},
			}),
			id: "handleComplaint",
		},
		{
			execute: async (
				state: SupportFlowState,
			): Promise<Partial<SupportFlowState>> => {
				const firstContext = state.data.retrievedContext?.[0];
				const response = firstContext ?? "How can I help you?";
				return {
					messages: [
						...state.messages,
						createResponseMessage(state.conversationId, response),
					],
				};
			},
			id: "respond",
		},
		{
			execute: async (
				state: SupportFlowState,
			): Promise<Partial<SupportFlowState>> => ({
				data: {
					...state.data,
					requiresHandoff: true,
				},
				messages: [
					...state.messages,
					createResponseMessage(
						state.conversationId,
						"Transferring to human agent...",
					),
				],
			}),
			id: "handoff",
		},
	],
});

// =============================================================================
// Example 3: Production Flow with Checkpointing
// =============================================================================

/**
 * A complete production-ready flow with:
 * - Intent classification
 * - Sentiment analysis
 * - RAG retrieval
 * - Human handoff escalation
 * - Checkpointing for recovery
 */
export async function createProductionFlow() {
	// Create checkpointer for recovery
	const checkpointer = createInMemoryCheckpointer<SupportFlowState>({
		maxCheckpoints: 10,
		ttl: 24 * 60 * 60, // 24 hours
	});

	const flow = createFlow<SupportFlowState>("production-support")
		.start("analyze")

		// Analyze: Classify intent and sentiment
		.node(
			"analyze",
			async (
				state: SupportFlowState,
				context: NodeContext,
			): Promise<Partial<SupportFlowState>> => {
				const content = getLastMessageContent(state.messages);

				// Simple sentiment analysis
				let sentiment: SupportFlowState["data"]["sentiment"] = "neutral";
				if (content.match(/happy|great|thanks|wonderful|excellent/)) {
					sentiment = "positive";
				} else if (
					content.match(/angry|terrible|awful|frustrated|disappointed/)
				) {
					sentiment = "negative";
				}

				// Intent classification
				let intent: SupportFlowState["data"]["intent"] = "unknown";
				if (content.includes("order")) intent = "order_status";
				else if (content.includes("complaint") || sentiment === "negative")
					intent = "complaint";
				else if (content.match(/\?/)) intent = "question";
				else if (content.match(/^(hi|hello|hey)/)) intent = "greeting";

				context.logger?.info?.(
					`Analyzed: intent=${intent}, sentiment=${sentiment}`,
				);

				return {
					data: { ...state.data, intent, sentiment },
				};
			},
		)

		// Check escalation: Negative sentiment + complaint = handoff
		.node(
			"checkEscalation",
			async (state: SupportFlowState): Promise<Partial<SupportFlowState>> => {
				const { intent, sentiment } = state.data;
				const requiresHandoff =
					intent === "complaint" && sentiment === "negative";

				const result: Partial<SupportFlowState> = {
					data: {
						...state.data,
						requiresHandoff,
					},
				};

				if (requiresHandoff) {
					result.data = {
						...result.data,
						handoffReason: "Negative sentiment complaint",
					};
				}

				return result;
			},
		)

		// Retrieve context
		.node(
			"retrieve",
			async (
				state: SupportFlowState,
				context: NodeContext,
			): Promise<Partial<SupportFlowState>> => {
				// Mock retrieval
				const contextDocs = [
					"Our team is available 24/7 for urgent issues.",
					"Standard response time is 24-48 hours.",
				];

				context.logger?.info?.("Retrieved relevant documents");

				return {
					data: { ...state.data, retrievedContext: contextDocs },
				};
			},
		)

		// Generate response
		.node(
			"generate",
			async (state: SupportFlowState): Promise<Partial<SupportFlowState>> => {
				const { intent, sentiment, retrievedContext } = state.data;

				let response = "";

				if (intent === "greeting") {
					response =
						sentiment === "positive"
							? "Hello! It's great to hear from you. How can I assist you today?"
							: "Hello! How can I help you today?";
				} else if (intent === "order_status") {
					response =
						"I can help you check your order status. Could you please provide your order number?";
				} else if (intent === "question" && retrievedContext) {
					response = `Based on our information: ${retrievedContext.join(" ")}`;
				} else {
					response = "Thank you for reaching out. How can I assist you?";
				}

				return {
					messages: [
						...state.messages,
						createResponseMessage(state.conversationId, response),
					],
				};
			},
		)

		// Handoff to human
		.node(
			"handoff",
			async (state: SupportFlowState): Promise<Partial<SupportFlowState>> => {
				const reason = state.data.handoffReason ?? "Customer request";
				return {
					messages: [
						...state.messages,
						createResponseMessage(
							state.conversationId,
							`Transferring to human agent. Reason: ${reason}`,
						),
					],
				};
			},
		)

		// Define edges
		.alwaysTo("analyze", "checkEscalation")
		.edge(
			"checkEscalation",
			"handoff",
			(s: SupportFlowState) => s.data.requiresHandoff === true,
			{ priority: 1 },
		)
		.edge(
			"checkEscalation",
			"retrieve",
			(s: SupportFlowState) => s.data.requiresHandoff !== true,
			{ priority: 0 },
		)
		.alwaysTo("retrieve", "generate")
		.end("generate")
		.end("handoff")

		.build();

	return { checkpointer, flow };
}

// =============================================================================
// Usage Example
// =============================================================================

async function main() {
	console.log("Graph Workflow Examples\n");
	console.log("=======================\n");

	// Example 1: Simple RAG Flow
	console.log("1. Simple RAG Flow");
	console.log("   Nodes:", simpleRAGFlow.nodes.size);
	console.log("   Entry:", simpleRAGFlow.entryNode);
	console.log("   Ends:", simpleRAGFlow.endNodes.join(", "));
	console.log("");

	// Example 2: Branching Flow
	console.log("2. Branching Flow");
	console.log("   Nodes:", branchingFlow.nodes.size);
	console.log("   Entry:", branchingFlow.entryNode);
	console.log("   Ends:", branchingFlow.endNodes.join(", "));
	console.log("");

	// Example 3: Production Flow
	const { flow: productionFlow, checkpointer } = await createProductionFlow();
	console.log("3. Production Flow");
	console.log("   Nodes:", productionFlow.nodes.size);
	console.log("   Entry:", productionFlow.entryNode);
	console.log("   Ends:", productionFlow.endNodes.join(", "));
	console.log("   Checkpointer:", checkpointer ? "Yes" : "No");
	console.log("");

	console.log("Graph flows created successfully!");
	console.log(
		"\nThese flows can be used with createWhatsAppAgent() in graph mode",
	);
	console.log("to build complex conversational AI workflows.");
}

// Run
main().catch(console.error);
