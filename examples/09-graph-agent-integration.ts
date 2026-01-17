/**
 * Complete Graph Agent Integration Example
 *
 * This example demonstrates the full end-to-end integration of graph-based
 * workflow orchestration with the WhatsApp agent framework. It shows how to:
 *
 * 1. Define a custom state interface
 * 2. Build a multi-step conversation flow
 * 3. Create a graph-enabled agent
 * 4. Use the agent through the normal API (handleMessage, CLI simulator)
 *
 * The graph automatically executes when messages are processed, providing
 * multi-step workflow capabilities while maintaining the familiar agent API.
 *
 * Prerequisites:
 * - Ollama running: ollama serve
 * - Model pulled: ollama pull llama3.2
 *
 * Run: npx tsx examples/09-graph-agent-integration.ts
 */

import { ollama } from "ollama-ai-provider-v2";
import {
  createWhatsAppAgent,
  createGraphConfig,
  createFlow,
  startCLISimulator,
  createAssistantMessage,
} from "../packages/core/src/index.js";
import type { ConversationState } from "../packages/core/src/types/state.js";

// =============================================================================
// Step 1: Define Custom State
// =============================================================================

/**
 * Custom state that extends the base ConversationState with domain-specific fields
 * Note: With exactOptionalPropertyTypes, optional fields must include | undefined
 */
interface SupportAgentState extends ConversationState {
  data: {
    /** User intent classification */
    intent?: "question" | "greeting" | "complaint" | "other" | undefined;
    /** Retrieved knowledge base documents */
    retrievedDocs?: Array<{ content: string; score: number }> | undefined;
    /** Whether the issue requires human handoff */
    requiresHandoff?: boolean | undefined;
    /** Conversation sentiment */
    sentiment?: "positive" | "neutral" | "negative" | undefined;
  };
}

// =============================================================================
// Step 2: Build Multi-Step Flow
// =============================================================================

/**
 * Create a support agent workflow with:
 * - Intent classification
 * - Conditional routing based on intent
 * - Knowledge retrieval for questions
 * - Response generation with context
 */
const supportFlow = createFlow<SupportAgentState>("support-agent")
  // Start at classification node
  .start("classify")

  // Node 1: Classify user intent
  .node("classify", async (state, context) => {
    const lastMessage = state.messages[state.messages.length - 1];
    const content = lastMessage?.content?.toLowerCase() ?? "";

    context.logger?.info?.("Classifying user intent...");

    // Simple rule-based classification
    let intent: SupportAgentState["data"]["intent"] = "other";
    if (content.match(/\?|how|what|when|where|why|can you|could you/)) {
      intent = "question";
    } else if (content.match(/^(hi|hello|hey|good morning|good evening)/i)) {
      intent = "greeting";
    } else if (content.match(/problem|issue|complaint|frustrated|angry|terrible|awful/)) {
      intent = "complaint";
    }

    context.logger?.info?.(`Classified intent: ${intent}`);

    return {
      data: { ...state.data, intent },
    };
  })

  // Node 2: Retrieve knowledge for questions
  .node("retrieve", async (state, context) => {
    const lastMessage = state.messages[state.messages.length - 1];
    context.logger?.info?.(`Searching knowledge base for: "${lastMessage?.content}"`);

    // Mock KB results - in production, use a real vector store
    const retrievedDocs = [
      {
        content:
          "Our support hours are Monday-Friday 9am-5pm EST. We respond to all inquiries within 24 hours.",
        score: 0.85,
      },
      {
        content:
          'To reset your password, visit our website and click "Forgot Password" on the login page.',
        score: 0.72,
      },
    ];

    context.logger?.info?.(`Retrieved ${retrievedDocs.length} documents`);

    return {
      data: { ...state.data, retrievedDocs },
    };
  })

  // Node 3: Generate response
  .node("generate", async (state) => {
    const { intent, retrievedDocs } = state.data;

    let response = "";

    // Adapt response based on intent
    if (intent === "greeting") {
      response = "Hello! Welcome to our support service. How can I help you today?";
    } else if (intent === "complaint") {
      response =
        "I'm sorry to hear you're having trouble. I understand how frustrating that can be. Let me help you resolve this issue.";
    } else if (intent === "question" && retrievedDocs && retrievedDocs.length > 0) {
      const context = retrievedDocs.map((doc) => doc.content).join(" ");
      response = `Based on our information: ${context}`;
    } else {
      response = "Thank you for reaching out. How can I assist you today?";
    }

    // Add response to messages using the helper for full Message type compliance
    return {
      messages: [
        ...state.messages,
        createAssistantMessage({
          conversationId: state.conversationId,
          content: response,
        }),
      ],
    };
  })

  // Conditional routing based on intent
  .edge("classify", "retrieve", (state) => state.data.intent === "question")
  .edge("classify", "generate", (state) => state.data.intent !== "question")
  .edge("retrieve", "generate") // Always go to generate after retrieval

  // End at generate node
  .end("generate")

  // Build the graph definition
  .build();

// =============================================================================
// Step 3: Create Graph-Enabled Agent
// =============================================================================

/**
 * Create agent with graph orchestration
 *
 * The agent looks and behaves like a normal agent, but internally
 * executes the multi-step workflow defined above.
 */

async function main() {
  console.log("╔════════════════════════════════════════════════════════════╗");
  console.log("║  Graph Agent Integration Example                          ║");
  console.log("╚════════════════════════════════════════════════════════════╝");
  console.log("");
  console.log("This example demonstrates a complete graph-based workflow:");
  console.log("");
  console.log("  Flow: classify → retrieve (if question) → generate");
  console.log("");
  console.log("  Node Descriptions:");
  console.log("    • classify: Determines user intent (question/greeting/complaint)");
  console.log("    • retrieve: Searches knowledge base for relevant articles");
  console.log("    • generate: Creates contextual response based on intent");
  console.log("");
  console.log("Try these example messages:");
  console.log('  - "Hello!"           → Greeting flow');
  console.log('  - "What are your support hours?"  → Question flow (with KB retrieval)');
  console.log("  - \"I'm having trouble with my account\" → Complaint flow");
  console.log("");
  console.log("───────────────────────────────────────────────────────────");
  console.log("");

  const agent = createWhatsAppAgent<SupportAgentState>(
    createGraphConfig(
      {
        // Base agent config
        model: ollama("llama3.2") as any,
        systemPrompt: "You are a customer support agent.",
        memory: {
          provider: "memory",
        },
      },
      {
        // Graph orchestration config
        graph: supportFlow,

        // Use in-memory checkpointer with 1-hour TTL
        checkpointer: {
          provider: "memory",
          ttl: 3600, // 1 hour
          maxCheckpoints: 100,
        },

        // Recovery configuration
        recovery: {
          enabled: true,
          maxCheckpointAge: 7200000, // 2 hours
          validateState: true,
        },
      }
    )
  );

  // Start CLI simulator
  // The mode indicator will show "Graph Mode" with node/edge counts
  await startCLISimulator(agent, {
    userId: "demo-user",
  });
}

// Run
main().catch(console.error);

// =============================================================================
// Key Takeaways
// =============================================================================

/**
 * 1. **Familiar API**: Graph agents work exactly like simple agents
 *    - Same createWhatsAppAgent() function
 *    - Same handleMessage() interface
 *    - Same CLI simulator
 *
 * 2. **Automatic Execution**: The graph runs automatically
 *    - No special calling convention
 *    - Multi-step workflows just work
 *    - Checkpointing happens transparently
 *
 * 3. **Advanced Features**: When you need them
 *    - Direct graph execution interface
 *    - Manual state management
 *    - Custom recovery strategies
 *
 * 4. **100% Backward Compatible**
 *    - Simple mode still works exactly the same
 *    - Graph mode is opt-in via config
 *    - No breaking changes to existing code
 */
