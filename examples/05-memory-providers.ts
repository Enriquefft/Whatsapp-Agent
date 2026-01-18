/**
 * Example 5: Memory Providers and Conversation Persistence
 *
 * Demonstrates different memory options:
 * - In-memory storage (development)
 * - Persistent memory interface
 * - Conversation history management
 * - Context window management
 *
 * This example shows how to integrate different memory backends
 * (Redis, PostgreSQL, etc.) through the MemoryProvider interface.
 *
 * Run: npx tsx examples/05-memory-providers.ts
 */

import { anthropic } from "@ai-sdk/anthropic";
import { z } from "zod";
import {
  createWhatsAppAgent,
  defineTool,
  createInMemoryProvider,
  createConversation,
  createConversationState,
  startCLISimulator,
  type MemoryProvider,
} from "../packages/core/src/index.js";

// =============================================================================
// Custom Memory Provider Implementation Example
// =============================================================================

/**
 * Example of a custom memory provider backed by a file system
 * In production, implement this for Redis, PostgreSQL, etc.
 */
class FileSystemMemoryProvider implements MemoryProvider {
  private data: Map<
    string,
    {
      conversations: Record<string, any>;
      metadata: Record<string, any>;
    }
  > = new Map();

  async saveConversation(conversationId: string, data: any): Promise<void> {
    if (!this.data.has(conversationId)) {
      this.data.set(conversationId, {
        conversations: {},
        metadata: {},
      });
    }

    const entry = this.data.get(conversationId)!;
    entry.conversations[conversationId] = data;
    entry.metadata.lastUpdated = new Date().toISOString();

    console.log(
      `💾 Saved conversation ${conversationId} to file system memory`
    );
  }

  async getConversation(conversationId: string): Promise<any | null> {
    const entry = this.data.get(conversationId);
    if (!entry) return null;

    const conversation = entry.conversations[conversationId];
    console.log(`📂 Retrieved conversation ${conversationId} from file system`);

    return conversation || null;
  }

  async deleteConversation(conversationId: string): Promise<void> {
    this.data.delete(conversationId);
    console.log(`🗑️  Deleted conversation ${conversationId}`);
  }

  async listConversations(): Promise<string[]> {
    return Array.from(this.data.keys());
  }

  async clear(): Promise<void> {
    this.data.clear();
    console.log("🧹 Cleared all conversations");
  }
}

// =============================================================================
// Tools for Memory Demo
// =============================================================================

const getUserPreferences = defineTool({
  name: "get_user_preferences",
  description: "Get user preferences from memory",
  parameters: z.object({
    userId: z.string().describe("User ID"),
  }),
  execute: async ({ userId }) => {
    // This would query the memory provider in production
    return {
      userId,
      preferences: {
        language: "English",
        timezone: "EST",
        notifications: true,
        theme: "dark",
      },
    };
  },
});

const saveUserPreferences = defineTool({
  name: "save_user_preferences",
  description: "Save user preferences to memory",
  parameters: z.object({
    userId: z.string(),
    preferences: z.record(z.any()),
  }),
  execute: async ({ userId, preferences }) => {
    // This would write to the memory provider in production
    return {
      success: true,
      userId,
      message: "Preferences saved",
      preferences,
    };
  },
});

const getConversationHistory = defineTool({
  name: "get_conversation_history",
  description: "Retrieve conversation history from memory",
  parameters: z.object({
    conversationId: z.string(),
    limit: z.number().default(10).describe("Number of recent messages"),
  }),
  execute: async ({ conversationId, limit }) => {
    // Mock conversation history
    const mockHistory = [
      { role: "user", content: "Hi there!" },
      { role: "assistant", content: "Hello! How can I help?" },
      { role: "user", content: "Tell me about your features" },
      { role: "assistant", content: "I can help with..." },
    ];

    return {
      conversationId,
      messageCount: mockHistory.length,
      messages: mockHistory.slice(-limit),
    };
  },
});

// =============================================================================
// Main Example
// =============================================================================

async function main() {
  console.log("🧠 Memory Provider Example");
  console.log("=" .repeat(50));
  console.log("");

  // ==========================================================================
  // Option 1: In-Memory Provider (Development)
  // ==========================================================================

  console.log("Option 1: In-Memory Provider");
  console.log("-" .repeat(50));

  const inMemoryProvider = createInMemoryProvider();

  // Create a conversation
  const conversation = createConversation({
    id: "conv-001",
    participantId: "user-123",
    channel: "cli",
    startedAt: new Date(),
  });

  const state = createConversationState(conversation);

  // Save to memory
  await inMemoryProvider.saveConversation(conversation.id, state);
  console.log("✅ Conversation saved to in-memory provider");

  // Retrieve from memory
  const retrieved = await inMemoryProvider.getConversation(conversation.id);
  console.log("✅ Conversation retrieved from in-memory provider");
  console.log("");

  // ==========================================================================
  // Option 2: File System Provider (Demo)
  // ==========================================================================

  console.log("Option 2: File System Provider");
  console.log("-" .repeat(50));

  const fileSystemProvider = new FileSystemMemoryProvider();

  const conversation2 = createConversation({
    id: "conv-002",
    participantId: "user-456",
    channel: "whatsapp",
    startedAt: new Date(),
  });

  const state2 = createConversationState(conversation2);

  await fileSystemProvider.saveConversation(conversation2.id, state2);
  console.log("✅ Conversation saved to file system provider");

  const retrieved2 = await fileSystemProvider.getConversation(conversation2.id);
  console.log("✅ Conversation retrieved from file system provider");
  console.log("");

  // ==========================================================================
  // Option 3: Listing Conversations
  // ==========================================================================

  console.log("Option 3: Listing All Conversations");
  console.log("-" .repeat(50));

  const conversations = await fileSystemProvider.listConversations();
  console.log(`Found ${conversations.length} conversations:`);
  conversations.forEach((id) => console.log(`  - ${id}`));
  console.log("");

  // ==========================================================================
  // Option 4: Create Agent with Memory
  // ==========================================================================

  console.log("Option 4: Agent with Memory Integration");
  console.log("-" .repeat(50));

  const agent = createWhatsAppAgent({
    model: anthropic("claude-3-5-sonnet-20241022"),
    systemPrompt: `You are a helpful assistant with memory capabilities.
You can:
- Retrieve user preferences and conversation history
- Save user preferences for future interactions
- Remember conversation context

Use memory tools to provide personalized assistance.`,
    tools: [
      getUserPreferences,
      saveUserPreferences,
      getConversationHistory,
    ],
  });

  console.log("✅ Agent created with memory-aware tools");
  console.log("");

  // ==========================================================================
  // Memory Provider Strategies
  // ==========================================================================

  console.log("Memory Provider Strategies");
  console.log("-" .repeat(50));
  console.log("");
  console.log("Development:");
  console.log("  ├─ In-Memory: Fast, no persistence (current session only)");
  console.log("  └─ File System: Simple persistence for testing");
  console.log("");
  console.log("Production:");
  console.log("  ├─ Redis: Fast, distributed, great for scaling");
  console.log("  ├─ PostgreSQL: Durable, queryable, ACID compliance");
  console.log("  ├─ Upstash: Serverless Redis, easy scaling");
  console.log("  └─ Drizzle ORM: Type-safe database queries");
  console.log("");

  // ==========================================================================
  // Context Window Management
  // ==========================================================================

  console.log("Context Window Management");
  console.log("-" .repeat(50));
  console.log("");
  console.log("When conversation history grows large:");
  console.log("  1. Summarize old messages to reduce context");
  console.log("  2. Store detailed history in memory provider");
  console.log("  3. Load only recent relevant messages into context");
  console.log("  4. Use embeddings to find similar past interactions");
  console.log("");

  console.log("✅ Memory Example Complete!");
  console.log("");
  console.log("To use in your agent:");
  console.log("  1. Choose appropriate memory provider");
  console.log("  2. Initialize before creating agent");
  console.log("  3. Pass to agent configuration");
  console.log("  4. Use memory tools in agent logic");
}

main().catch(console.error);

export { FileSystemMemoryProvider };
