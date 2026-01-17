/**
 * Example 08: Graph-Based Workflow Orchestration
 *
 * This example demonstrates how to build complex conversational workflows
 * using the graph-based orchestration system.
 *
 * Features demonstrated:
 * - Multi-step conversation flows
 * - Conditional routing based on intent
 * - RAG (Retrieval Augmented Generation)
 * - Validation loops
 * - Checkpointing for recovery
 * - Human handoff
 *
 * Run: npx tsx examples/08-graph-workflow.ts
 */

import { z } from "zod";

// Import all graph orchestration utilities from the main package
import {
  createFlow,
  defineFlow,
  createLoopFlow,
  createInMemoryCheckpointer,
  always,
} from "../packages/core/src/index.js";

import type { ConversationState } from "../packages/core/src/types/state.js";

// =============================================================================
// Custom State Schema
// =============================================================================

/**
 * Extended state for our customer support flow
 */
interface SupportFlowState extends ConversationState {
  data: {
    intent?: "question" | "complaint" | "order_status" | "greeting" | "unknown";
    customerId?: string;
    orderId?: string;
    retrievedContext?: string[];
    isValid?: boolean;
    validationAttempts?: number;
    requiresHandoff?: boolean;
    handoffReason?: string;
    sentiment?: "positive" | "negative" | "neutral";
  };
}

const SupportFlowStateSchema = z.object({
  conversationId: z.string(),
  currentNode: z.string(),
  messages: z.array(
    z.object({
      id: z.string(),
      role: z.enum(["user", "assistant", "system"]),
      content: z.string(),
      timestamp: z.date(),
      metadata: z.record(z.unknown()).optional(),
    })
  ),
  data: z.object({
    intent: z.enum(["question", "complaint", "order_status", "greeting", "unknown"]).optional(),
    customerId: z.string().optional(),
    orderId: z.string().optional(),
    retrievedContext: z.array(z.string()).optional(),
    isValid: z.boolean().optional(),
    validationAttempts: z.number().optional(),
    requiresHandoff: z.boolean().optional(),
    handoffReason: z.string().optional(),
    sentiment: z.enum(["positive", "negative", "neutral"]).optional(),
  }),
  createdAt: z.date(),
  updatedAt: z.date(),
});

// =============================================================================
// Example 1: Simple Linear Flow
// =============================================================================

/**
 * A simple 3-step flow: Classify -> Retrieve -> Generate
 */
export const simpleRAGFlow = createFlow<SupportFlowState>("simple-rag")
  .start("classify")

  // Step 1: Classify user intent
  .node("classify", async (state, context) => {
    const lastMessage = state.messages[state.messages.length - 1];

    // Simple classification logic (in production, use createClassifyNode)
    const content = lastMessage?.content.toLowerCase() ?? "";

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
  })

  // Step 2: Retrieve relevant context
  .node("retrieve", async (state, context) => {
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
  })

  // Step 3: Generate response
  .node("generate", async (state) => {
    const { intent, retrievedContext } = state.data;

    // Build response based on intent and context
    let response = "Thank you for your message. ";

    if (intent === "greeting") {
      response = "Hello! Welcome to our support. How can I help you today?";
    } else if (intent === "order_status") {
      response += "I can help you check your order status. Could you please provide your order ID?";
    } else if (intent === "complaint") {
      response +=
        "I'm sorry to hear you're having an issue. Let me connect you with a specialist who can help.";
    } else if (retrievedContext && retrievedContext.length > 0) {
      response += `Based on our information: ${retrievedContext[0]}`;
    } else {
      response += "How can I assist you?";
    }

    // Add response to messages
    const newMessage = {
      id: `msg_${Date.now()}`,
      role: "assistant" as const,
      content: response,
      timestamp: new Date(),
    };

    return {
      messages: [...state.messages, newMessage],
    };
  })

  // Define transitions
  .then("classify", "retrieve")
  .then("retrieve", "generate")
  .end("generate")

  .build();

// =============================================================================
// Example 2: Branching Flow with Conditional Routing
// =============================================================================

/**
 * A flow that routes to different handlers based on intent
 */
export const branchingFlow = defineFlow<SupportFlowState>({
  id: "branching-support",
  entry: "classify",
  ends: ["respond", "handoff"],
  schema: SupportFlowStateSchema as any,
  nodes: [
    {
      id: "classify",
      execute: async (state) => {
        const content = state.messages[state.messages.length - 1]?.content.toLowerCase() ?? "";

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
    },
    {
      id: "handleGreeting",
      execute: async (state) => ({
        data: {
          ...state.data,
          retrievedContext: ["Greet the customer warmly."],
        },
      }),
    },
    {
      id: "handleQuestion",
      execute: async (state) => ({
        data: {
          ...state.data,
          retrievedContext: ["Answer based on knowledge base."],
        },
      }),
    },
    {
      id: "handleOrder",
      execute: async (state) => ({
        data: {
          ...state.data,
          retrievedContext: ["Check order status in database."],
        },
      }),
    },
    {
      id: "handleComplaint",
      execute: async (state) => ({
        data: {
          ...state.data,
          requiresHandoff: true,
          handoffReason: "Escalated complaint",
        },
      }),
    },
    {
      id: "respond",
      execute: async (state) => {
        const response = state.data.retrievedContext?.[0] ?? "How can I help you?";
        return {
          messages: [
            ...state.messages,
            {
              id: `msg_${Date.now()}`,
              role: "assistant" as const,
              content: response,
              timestamp: new Date(),
            },
          ],
        };
      },
    },
    {
      id: "handoff",
      execute: async (state) => ({
        data: {
          ...state.data,
          requiresHandoff: true,
        },
        messages: [
          ...state.messages,
          {
            id: `msg_${Date.now()}`,
            role: "system" as const,
            content: "Transferring to human agent...",
            timestamp: new Date(),
          },
        ],
      }),
    },
  ],
  edges: [
    // Greeting path
    {
      from: "classify",
      to: "handleGreeting",
      condition: (s) => s.data.intent === "greeting",
      priority: 4,
    },
    // Question path
    {
      from: "classify",
      to: "handleQuestion",
      condition: (s) => s.data.intent === "question",
      priority: 3,
    },
    // Order status path
    {
      from: "classify",
      to: "handleOrder",
      condition: (s) => s.data.intent === "order_status",
      priority: 2,
    },
    // Complaint path (escalate)
    {
      from: "classify",
      to: "handleComplaint",
      condition: (s) => s.data.intent === "complaint",
      priority: 1,
    },
    // Default path
    { from: "classify", to: "handleQuestion", condition: always(), priority: 0 },

    // All handlers lead to response (except complaint)
    { from: "handleGreeting", to: "respond" },
    { from: "handleQuestion", to: "respond" },
    { from: "handleOrder", to: "respond" },
    { from: "handleComplaint", to: "handoff" },
  ],
});

// =============================================================================
// Example 3: Validation Loop
// =============================================================================

/**
 * A flow that validates user input and loops until valid
 */
export const validationLoopFlow = createLoopFlow<SupportFlowState>({
  id: "order-lookup",
  process: {
    id: "collectOrderId",
    execute: async (state) => {
      // Check if we have an order ID from the last message
      const lastMessage = state.messages[state.messages.length - 1];
      const orderIdMatch = lastMessage?.content.match(/\b([A-Z]{2}\d{6})\b/);

      if (orderIdMatch) {
        return {
          data: {
            ...state.data,
            orderId: orderIdMatch[1],
          },
        };
      }

      // Ask for order ID
      return {
        messages: [
          ...state.messages,
          {
            id: `msg_${Date.now()}`,
            role: "assistant" as const,
            content: "Please provide your order ID (format: XX123456)",
            timestamp: new Date(),
          },
        ],
        data: {
          ...state.data,
          validationAttempts: (state.data.validationAttempts ?? 0) + 1,
        },
      };
    },
  },
  validate: {
    id: "validateOrderId",
    execute: async (state) => {
      const orderId = state.data.orderId;
      const isValid = orderId && /^[A-Z]{2}\d{6}$/.test(orderId);

      return {
        data: {
          ...state.data,
          isValid: !!isValid,
        },
      };
    },
  },
  continueCondition: (state) => {
    return !state.data.isValid && (state.data.validationAttempts ?? 0) < 3;
  },
  end: {
    id: "lookupComplete",
    execute: async (state) => {
      const content = state.data.isValid
        ? `Found order ${state.data.orderId}. It is currently being processed.`
        : "I wasn't able to find a valid order ID. Let me connect you with a support agent.";

      return {
        messages: [
          ...state.messages,
          {
            id: `msg_${Date.now()}`,
            role: "assistant" as const,
            content,
            timestamp: new Date(),
          },
        ],
        data: {
          ...state.data,
          requiresHandoff: !state.data.isValid,
        },
      };
    },
  },
  schema: SupportFlowStateSchema as any,
});

// =============================================================================
// Example 4: Full Production Flow with Checkpointing
// =============================================================================

/**
 * A complete production-ready flow with:
 * - Intent classification
 * - Sentiment analysis
 * - RAG retrieval
 * - Validation
 * - Human handoff escalation
 * - Checkpointing for recovery
 */
export async function createProductionFlow() {
  // Create checkpointer for recovery
  const checkpointer = createInMemoryCheckpointer<SupportFlowState>({
    ttl: 24 * 60 * 60, // 24 hours
    maxCheckpoints: 10,
  });

  const flow = createFlow<SupportFlowState>("production-support")
    .start("analyze")
    .schema(SupportFlowStateSchema as any)

    // Analyze: Classify intent and sentiment
    .node("analyze", async (state, context) => {
      const lastMessage = state.messages[state.messages.length - 1];
      const content = lastMessage?.content.toLowerCase() ?? "";

      // Simple sentiment analysis
      let sentiment: SupportFlowState["data"]["sentiment"] = "neutral";
      if (content.match(/happy|great|thanks|wonderful|excellent/)) {
        sentiment = "positive";
      } else if (content.match(/angry|terrible|awful|frustrated|disappointed/)) {
        sentiment = "negative";
      }

      // Intent classification
      let intent: SupportFlowState["data"]["intent"] = "unknown";
      if (content.includes("order")) intent = "order_status";
      else if (content.includes("complaint") || sentiment === "negative") intent = "complaint";
      else if (content.match(/\?/)) intent = "question";
      else if (content.match(/^(hi|hello|hey)/)) intent = "greeting";

      context.logger?.info?.(`Analyzed: intent=${intent}, sentiment=${sentiment}`);

      return {
        data: { ...state.data, intent, sentiment },
      };
    })

    // Check escalation: Negative sentiment + complaint = handoff
    .node("checkEscalation", async (state) => {
      const { intent, sentiment } = state.data;
      const requiresHandoff = intent === "complaint" && sentiment === "negative";

      return {
        data: {
          ...state.data,
          requiresHandoff,
          handoffReason: requiresHandoff ? "Negative sentiment complaint" : undefined,
        },
      };
    })

    // Retrieve context
    .node("retrieve", async (state, context) => {
      // Mock retrieval
      const contextDocs = [
        "Our team is available 24/7 for urgent issues.",
        "Standard response time is 24-48 hours.",
      ];

      context.logger?.info?.("Retrieved relevant documents");

      return {
        data: { ...state.data, retrievedContext: contextDocs },
      };
    })

    // Generate response
    .node("generate", async (state) => {
      const { intent, sentiment, retrievedContext } = state.data;

      let response = "";

      if (intent === "greeting") {
        response =
          sentiment === "positive"
            ? "Hello! It's great to hear from you. How can I assist you today?"
            : "Hello! How can I help you today?";
      } else if (intent === "order_status") {
        response = "I can help you check your order status. Could you please provide your order number?";
      } else if (intent === "question" && retrievedContext) {
        response = `Based on our information: ${retrievedContext.join(" ")}`;
      } else {
        response = "Thank you for reaching out. How can I assist you?";
      }

      return {
        messages: [
          ...state.messages,
          {
            id: `msg_${Date.now()}`,
            role: "assistant" as const,
            content: response,
            timestamp: new Date(),
          },
        ],
      };
    })

    // Handoff to human
    .node("handoff", async (state) => {
      return {
        messages: [
          ...state.messages,
          {
            id: `msg_${Date.now()}`,
            role: "system" as const,
            content: `Transferring to human agent. Reason: ${state.data.handoffReason ?? "Customer request"}`,
            timestamp: new Date(),
          },
        ],
      };
    })

    // Define edges
    .then("analyze", "checkEscalation")
    .edge("checkEscalation", "handoff", (s) => s.data.requiresHandoff === true, { priority: 1 })
    .edge("checkEscalation", "retrieve", (s) => s.data.requiresHandoff !== true, { priority: 0 })
    .then("retrieve", "generate")
    .end("generate")
    .end("handoff")

    .build();

  return { flow, checkpointer };
}

// =============================================================================
// Usage Example
// =============================================================================

async function main() {
  console.log("Graph Workflow Examples\n");
  console.log("=======================\n");

  console.log("1. Simple RAG Flow:");
  console.log(`   Entry: ${simpleRAGFlow.entryNode}`);
  console.log(`   Nodes: ${Array.from(simpleRAGFlow.nodes.keys()).join(" -> ")}`);
  console.log(`   Ends: ${simpleRAGFlow.endNodes.join(", ")}\n`);

  console.log("2. Branching Flow:");
  console.log(`   Entry: ${branchingFlow.entryNode}`);
  console.log(`   Nodes: ${Array.from(branchingFlow.nodes.keys()).join(", ")}`);
  console.log(`   Ends: ${branchingFlow.endNodes.join(", ")}\n`);

  console.log("3. Validation Loop Flow:");
  console.log(`   Entry: ${validationLoopFlow.entryNode}`);
  console.log(`   Nodes: ${Array.from(validationLoopFlow.nodes.keys()).join(", ")}`);
  console.log(`   Ends: ${validationLoopFlow.endNodes.join(", ")}\n`);

  console.log("4. Production Flow (with checkpointing):");
  const { flow: prodFlow } = await createProductionFlow();
  console.log(`   Entry: ${prodFlow.entryNode}`);
  console.log(`   Nodes: ${Array.from(prodFlow.nodes.keys()).join(", ")}`);
  console.log(`   Ends: ${prodFlow.endNodes.join(", ")}`);
  console.log("   Checkpointer: InMemory (24h TTL)\n");

  console.log("To run these flows, integrate them with an agent using:");
  console.log("  createGraphConfig(baseConfig, { graph: simpleRAGFlow })\n");
}

// Run
main().catch(console.error);
