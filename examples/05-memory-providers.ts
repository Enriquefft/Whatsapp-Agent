/**
 * Example 5: Memory Providers and Conversation Persistence
 *
 * Demonstrates different memory options:
 * - In-memory storage (development)
 * - Memory provider interface overview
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
	type Checkpoint,
	type Conversation,
	type ConversationState,
	createConversation,
	createConversationState,
	createInMemoryProvider,
	createWhatsAppAgent,
	defineTool,
	type MemoryProvider,
	type Message,
} from "../packages/core/src/index.js";

// =============================================================================
// Custom Memory Provider Implementation Example
// =============================================================================

/**
 * Example of a custom memory provider backed by a file system
 * In production, implement this for Redis, PostgreSQL, etc.
 *
 * This is a simplified example showing the interface structure.
 * A full implementation would store data in a real database.
 */
class FileSystemMemoryProvider implements MemoryProvider {
	readonly name = "filesystem";

	private conversations: Map<string, Conversation> = new Map();
	private states: Map<string, ConversationState> = new Map();
	private messages: Map<string, Message[]> = new Map();
	private checkpoints: Map<string, Checkpoint> = new Map();

	async initialize(): Promise<void> {
		console.log("💾 FileSystem memory provider initialized");
	}

	async close(): Promise<void> {
		this.conversations.clear();
		this.states.clear();
		this.messages.clear();
		this.checkpoints.clear();
		console.log("💾 FileSystem memory provider closed");
	}

	// Conversation Operations
	async getConversation(
		id: string,
		_tenantId?: string,
	): Promise<Conversation | null> {
		const conversation = this.conversations.get(id);
		console.log(
			`📂 Retrieved conversation ${id}: ${conversation ? "found" : "not found"}`,
		);
		return conversation ?? null;
	}

	async saveConversation(conversation: Conversation): Promise<void> {
		this.conversations.set(conversation.id, conversation);
		console.log(`💾 Saved conversation ${conversation.id}`);
	}

	async deleteConversation(id: string, _tenantId?: string): Promise<void> {
		this.conversations.delete(id);
		this.messages.delete(id);
		this.states.delete(id);
		this.checkpoints.delete(id);
		console.log(`🗑️  Deleted conversation ${id}`);
	}

	async listConversations(
		userId: string,
		_tenantId?: string,
		limit?: number,
	): Promise<Conversation[]> {
		const userConversations = Array.from(this.conversations.values()).filter(
			(c) => c.userId === userId,
		);
		return limit ? userConversations.slice(0, limit) : userConversations;
	}

	// Message Operations
	async getMessages(
		conversationId: string,
		limit?: number,
		_before?: string,
	): Promise<Message[]> {
		const msgs = this.messages.get(conversationId) ?? [];
		return limit ? msgs.slice(-limit) : msgs;
	}

	async addMessage(message: Message): Promise<void> {
		const msgs = this.messages.get(message.conversationId) ?? [];
		msgs.push(message);
		this.messages.set(message.conversationId, msgs);
	}

	async addMessages(messages: Message[]): Promise<void> {
		for (const message of messages) {
			await this.addMessage(message);
		}
	}

	async getMessage(id: string): Promise<Message | null> {
		for (const msgs of this.messages.values()) {
			const found = msgs.find((m) => m.id === id);
			if (found) return found;
		}
		return null;
	}

	// State Operations
	async getState(conversationId: string): Promise<ConversationState | null> {
		return this.states.get(conversationId) ?? null;
	}

	async saveState(state: ConversationState): Promise<void> {
		this.states.set(state.conversationId, state);
	}

	async deleteState(conversationId: string): Promise<void> {
		this.states.delete(conversationId);
	}

	// Checkpoint Operations
	async getCheckpoint(conversationId: string): Promise<Checkpoint | null> {
		return this.checkpoints.get(conversationId) ?? null;
	}

	async saveCheckpoint(checkpoint: Checkpoint): Promise<void> {
		this.checkpoints.set(checkpoint.conversationId, checkpoint);
	}

	async deleteCheckpoint(conversationId: string): Promise<void> {
		this.checkpoints.delete(conversationId);
	}

	async cleanupExpiredCheckpoints(): Promise<number> {
		// In a real implementation, check TTL and remove expired checkpoints
		return 0;
	}
}

// =============================================================================
// Tools for Memory Demo
// =============================================================================

const getUserPreferences = defineTool({
	description: "Get user preferences from memory",
	execute: async ({ userId }) => {
		// This would query the memory provider in production
		return {
			preferences: {
				language: "English",
				notifications: true,
				theme: "dark",
				timezone: "EST",
			},
			userId,
		};
	},
	name: "get_user_preferences",
	parameters: z.object({
		userId: z.string().describe("User ID"),
	}),
});

const saveUserPreferences = defineTool({
	description: "Save user preferences to memory",
	execute: async ({ userId, preferences }) => {
		// This would write to the memory provider in production
		return {
			message: "Preferences saved",
			preferences,
			success: true,
			userId,
		};
	},
	name: "save_user_preferences",
	parameters: z.object({
		preferences: z.record(z.string(), z.unknown()),
		userId: z.string(),
	}),
});

const getConversationHistory = defineTool({
	description: "Retrieve conversation history from memory",
	execute: async ({ conversationId, limit }) => {
		// Mock conversation history
		const mockHistory = [
			{ content: "Hi there!", role: "user" },
			{ content: "Hello! How can I help?", role: "assistant" },
			{ content: "Tell me about your features", role: "user" },
			{ content: "I can help with...", role: "assistant" },
		];

		return {
			conversationId,
			messageCount: mockHistory.length,
			messages: mockHistory.slice(-limit),
		};
	},
	name: "get_conversation_history",
	parameters: z.object({
		conversationId: z.string(),
		limit: z.number().default(10).describe("Number of recent messages"),
	}),
});

// =============================================================================
// Main Example
// =============================================================================

async function main() {
	console.log("🧠 Memory Provider Example");
	console.log("=".repeat(50));
	console.log("");

	// ==========================================================================
	// Option 1: In-Memory Provider (Development)
	// ==========================================================================

	console.log("Option 1: In-Memory Provider");
	console.log("-".repeat(50));

	const inMemoryProvider = createInMemoryProvider();
	await inMemoryProvider.initialize();

	// Create a conversation using the correct API
	const conversation = createConversation({
		channel: "whatsapp",
		id: "conv-001",
		userId: "user-123",
	});

	// Create state for the conversation
	const state = createConversationState({
		conversationId: conversation.id,
	});

	// Save conversation and state separately
	await inMemoryProvider.saveConversation(conversation);
	await inMemoryProvider.saveState(state);
	console.log("✅ Conversation and state saved to in-memory provider");

	// Retrieve from memory
	const retrievedConv = await inMemoryProvider.getConversation(conversation.id);
	const retrievedState = await inMemoryProvider.getState(conversation.id);
	console.log(`✅ Retrieved conversation: ${retrievedConv?.id}`);
	console.log(`✅ Retrieved state node: ${retrievedState?.currentNode}`);
	console.log("");

	// ==========================================================================
	// Option 2: File System Provider (Demo)
	// ==========================================================================

	console.log("Option 2: File System Provider");
	console.log("-".repeat(50));

	const fileSystemProvider = new FileSystemMemoryProvider();
	await fileSystemProvider.initialize();

	const conversation2 = createConversation({
		channel: "whatsapp",
		id: "conv-002",
		userId: "user-456",
	});

	const state2 = createConversationState({
		conversationId: conversation2.id,
	});

	await fileSystemProvider.saveConversation(conversation2);
	await fileSystemProvider.saveState(state2);
	console.log("✅ Conversation saved to file system provider");

	const retrievedConv2 = await fileSystemProvider.getConversation(
		conversation2.id,
	);
	console.log(`✅ Retrieved conversation: ${retrievedConv2?.id}`);
	console.log("");

	// ==========================================================================
	// Option 3: Listing Conversations
	// ==========================================================================

	console.log("Option 3: Listing All Conversations");
	console.log("-".repeat(50));

	const conversations = await fileSystemProvider.listConversations("user-456");
	console.log(`Found ${conversations.length} conversations:`);
	for (const c of conversations) {
		console.log(`  - ${c.id} (${c.status})`);
	}
	console.log("");

	// ==========================================================================
	// Option 4: Create Agent with Memory
	// ==========================================================================

	console.log("Option 4: Agent with Memory Integration");
	console.log("-".repeat(50));

	createWhatsAppAgent({
		model: anthropic("claude-3-5-sonnet-20241022"),
		systemPrompt: `You are a helpful assistant with memory capabilities.
You can:
- Retrieve user preferences and conversation history
- Save user preferences for future interactions
- Remember conversation context

Use memory tools to provide personalized assistance.`,
		tools: [getUserPreferences, saveUserPreferences, getConversationHistory],
	});

	console.log("✅ Agent created with memory-aware tools");
	console.log("");

	// ==========================================================================
	// Memory Provider Strategies
	// ==========================================================================

	console.log("Memory Provider Strategies");
	console.log("-".repeat(50));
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
	console.log("-".repeat(50));
	console.log("");
	console.log("When conversation history grows large:");
	console.log("  1. Summarize old messages to reduce context");
	console.log("  2. Store detailed history in memory provider");
	console.log("  3. Load only recent relevant messages into context");
	console.log("  4. Use embeddings to find similar past interactions");
	console.log("");

	// Cleanup
	await inMemoryProvider.close();
	await fileSystemProvider.close();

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
