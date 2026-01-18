/**
 * Memory Provider Interface
 * Contract for conversation state persistence
 */

import { z } from "zod";

// =============================================================================
// Message Schema
// =============================================================================

export const MessageRoleSchema = z.enum([
	"user",
	"assistant",
	"system",
	"tool",
]);

export const ToolCallSchema = z.object({
	arguments: z.record(z.unknown()),
	id: z.string(),
	name: z.string(),
});

export const ToolResultSchema = z.object({
	callId: z.string(),
	error: z.string().optional(),
	name: z.string(),
	result: z.unknown(),
});

export const MediaSchema = z.object({
	caption: z.string().optional(),
	filename: z.string().optional(),
	mimeType: z.string(),
	type: z.enum(["image", "video", "audio", "document", "sticker"]),
	url: z.string().url(),
});

export const LocationSchema = z.object({
	address: z.string().optional(),
	latitude: z.number(),
	longitude: z.number(),
	name: z.string().optional(),
});

export const InteractiveSchema = z.object({
	payload: z.record(z.unknown()),
	selectedId: z.string().optional(),
	type: z.enum(["buttons", "list", "cta_url", "flow"]),
});

export const TokenUsageSchema = z.object({
	completion: z.number().int().nonnegative(),
	prompt: z.number().int().nonnegative(),
	total: z.number().int().nonnegative(),
});

export const MessageSchema = z.object({
	channel: z.enum(["text", "voice"]),
	content: z.string().nullable(),
	conversationId: z.string(),
	id: z.string(),
	interactive: InteractiveSchema.optional(),
	location: LocationSchema.optional(),
	media: MediaSchema.optional(),
	role: MessageRoleSchema,
	status: z.enum(["pending", "sent", "delivered", "read", "failed"]),
	timestamp: z.date(),
	tokenUsage: TokenUsageSchema.optional(),
	toolCalls: z.array(ToolCallSchema).optional(),
	toolResults: z.array(ToolResultSchema).optional(),
});

export type Message = z.infer<typeof MessageSchema>;

// =============================================================================
// Conversation Schema
// =============================================================================

export const ConversationWindowSchema = z.object({
	expiresAt: z.date(),
	type: z.enum(["user_initiated", "business_initiated"]),
});

export const HandoffDetailsSchema = z.object({
	handoffAt: z.date(),
	metadata: z.record(z.unknown()).optional(),
	provider: z.string(),
	queueName: z.string(),
	ticketId: z.string(),
});

export const ConversationSchema = z.object({
	channel: z.enum(["text", "voice"]),
	conversationWindow: ConversationWindowSchema.optional(),
	handoffDetails: HandoffDetailsSchema.optional(),
	id: z.string(),
	lastMessageAt: z.date(),
	messages: z.array(MessageSchema),
	metadata: z.record(z.unknown()),
	phoneNumberId: z.string(),
	startedAt: z.date(),
	status: z.enum(["active", "handed_off", "closed"]),
	tenantId: z.string().optional(),
	userId: z.string().max(50),
});

export type Conversation = z.infer<typeof ConversationSchema>;

// =============================================================================
// State Schema
// =============================================================================

export const ConversationStateSchema = z.object({
	channel: z.enum(["text", "voice"]),
	checkpointId: z.string().optional(),
	conversationId: z.string(),
	currentNode: z.string(),
	entities: z.record(z.unknown()),
	intent: z.string().optional(),
	isValid: z.boolean().optional(),
	messages: z.array(MessageSchema),
	previousNodes: z.array(z.string()),
	retrievedDocuments: z
		.array(
			z.object({
				content: z.string(),
				id: z.string(),
				metadata: z.record(z.unknown()),
				score: z.number(),
			}),
		)
		.optional(),
	startedAt: z.date(),
	tenantId: z.string().optional(),
	updatedAt: z.date(),
	userId: z.string(),
	validationAttempts: z.number().int().nonnegative().default(0),
});

export type ConversationState = z.infer<typeof ConversationStateSchema>;

// =============================================================================
// Checkpoint Schema
// =============================================================================

export const CheckpointErrorSchema = z.object({
	error: z.string(),
	nodeId: z.string(),
	stack: z.string().optional(),
});

export const CheckpointSchema = z.object({
	conversationId: z.string(),
	createdAt: z.date(),
	errorState: CheckpointErrorSchema.optional(),
	expiresAt: z.date().optional(),
	id: z.string().uuid(),
	nodeId: z.string(),
	recoverable: z.boolean(),
	state: ConversationStateSchema,
	tenantId: z.string().optional(),
});

export type Checkpoint = z.infer<typeof CheckpointSchema>;

// =============================================================================
// Memory Provider Interface
// =============================================================================

export interface MemoryProvider {
	/**
	 * Provider identifier
	 */
	readonly name: string;

	/**
	 * Initialize the provider (connect to storage, etc.)
	 */
	initialize(): Promise<void>;

	/**
	 * Clean up resources (close connections, etc.)
	 */
	close(): Promise<void>;

	// =========================================================================
	// Conversation Operations
	// =========================================================================

	/**
	 * Get a conversation by ID
	 * @param id - Conversation ID
	 * @param tenantId - Optional tenant isolation
	 */
	getConversation(id: string, tenantId?: string): Promise<Conversation | null>;

	/**
	 * Save or update a conversation
	 * @param conversation - Conversation to save
	 */
	saveConversation(conversation: Conversation): Promise<void>;

	/**
	 * Delete a conversation and its checkpoints
	 * @param id - Conversation ID
	 * @param tenantId - Optional tenant isolation
	 */
	deleteConversation(id: string, tenantId?: string): Promise<void>;

	/**
	 * List conversations with optional filters
	 * @param options - Filter options
	 */
	listConversations(
		options: ListConversationsOptions,
	): Promise<ConversationListResult>;

	// =========================================================================
	// Message Operations
	// =========================================================================

	/**
	 * Get messages for a conversation with optional limit
	 * @param conversationId - Conversation ID
	 * @param options - Query options
	 */
	getMessages(
		conversationId: string,
		options?: GetMessagesOptions,
	): Promise<Message[]>;

	/**
	 * Add a message to a conversation
	 * @param conversationId - Conversation ID
	 * @param message - Message to add
	 */
	addMessage(conversationId: string, message: Message): Promise<void>;

	/**
	 * Update message status
	 * @param messageId - Message ID
	 * @param status - New status
	 */
	updateMessageStatus(
		messageId: string,
		status: Message["status"],
	): Promise<void>;

	// =========================================================================
	// Checkpoint Operations
	// =========================================================================

	/**
	 * Get the latest checkpoint for a conversation
	 * @param conversationId - Conversation ID
	 * @param tenantId - Optional tenant isolation
	 */
	getCheckpoint(
		conversationId: string,
		tenantId?: string,
	): Promise<Checkpoint | null>;

	/**
	 * Save a checkpoint
	 * @param checkpoint - Checkpoint to save
	 */
	saveCheckpoint(checkpoint: Checkpoint): Promise<void>;

	/**
	 * Get checkpoint history for a conversation
	 * @param conversationId - Conversation ID
	 * @param limit - Maximum checkpoints to return
	 */
	getCheckpointHistory(
		conversationId: string,
		limit?: number,
	): Promise<Checkpoint[]>;

	/**
	 * Delete expired checkpoints (cleanup)
	 */
	deleteExpiredCheckpoints(): Promise<number>;

	// =========================================================================
	// State Operations
	// =========================================================================

	/**
	 * Get current state for a conversation
	 * @param conversationId - Conversation ID
	 * @param tenantId - Optional tenant isolation
	 */
	getState(
		conversationId: string,
		tenantId?: string,
	): Promise<ConversationState | null>;

	/**
	 * Save state (creates checkpoint automatically)
	 * @param conversationId - Conversation ID
	 * @param state - State to save
	 * @param nodeId - Current node ID for checkpoint
	 */
	saveState(
		conversationId: string,
		state: ConversationState,
		nodeId: string,
	): Promise<string>; // Returns checkpoint ID

	// =========================================================================
	// Tenant Operations (Multi-tenant)
	// =========================================================================

	/**
	 * Get all conversation IDs for a tenant
	 * @param tenantId - Tenant ID
	 */
	getTenantConversationIds(tenantId: string): Promise<string[]>;

	/**
	 * Delete all data for a tenant
	 * @param tenantId - Tenant ID
	 */
	deleteTenantData(tenantId: string): Promise<void>;
}

// =============================================================================
// Query Options
// =============================================================================

export interface ListConversationsOptions {
	tenantId?: string;
	userId?: string;
	status?: Conversation["status"];
	channel?: Conversation["channel"];
	since?: Date;
	until?: Date;
	limit?: number;
	offset?: number;
}

export interface ConversationListResult {
	conversations: Conversation[];
	total: number;
	hasMore: boolean;
}

export interface GetMessagesOptions {
	limit?: number;
	before?: Date;
	after?: Date;
	roles?: Message["role"][];
}

// =============================================================================
// State Reducers
// =============================================================================

export type StateReducer<T> = (current: T, update: T) => T;

export interface StateReducers {
	messages: StateReducer<Message[]>;
	entities: StateReducer<Record<string, unknown>>;
	intent: StateReducer<string | undefined>;
	retrievedDocuments: StateReducer<ConversationState["retrievedDocuments"]>;
	validationAttempts: StateReducer<number>;
	[key: string]: StateReducer<unknown>;
}

/**
 * Default state reducers
 */
export const defaultReducers: StateReducers = {
	// Merge entities (new values override)
	entities: (current, update) => ({ ...current, ...update }),

	// Replace intent
	intent: (_current, update) => update,
	// Append new messages to history
	messages: (current, update) => [...current, ...update],

	// Replace retrieved documents
	retrievedDocuments: (_current, update) => update,

	// Increment validation attempts
	validationAttempts: (current, update) => current + update,
};

// =============================================================================
// In-Memory Provider (Development Default)
// =============================================================================

export interface InMemoryProviderOptions {
	/**
	 * Maximum conversations to store (LRU eviction)
	 * @default 1000
	 */
	maxConversations?: number;

	/**
	 * Checkpoint retention period
	 * @default "7d"
	 */
	checkpointTtl?: string;
}

/**
 * Create in-memory provider for development
 */
export type CreateInMemoryProvider = (
	options?: InMemoryProviderOptions,
) => MemoryProvider;

// =============================================================================
// Provider Factory
// =============================================================================

export interface MemoryProviderFactory {
	/**
	 * Create a memory provider by name
	 * @param name - Provider name ("memory", "redis", "postgres", etc.)
	 * @param config - Provider-specific configuration
	 */
	create(name: string, config?: Record<string, unknown>): MemoryProvider;

	/**
	 * Register a custom provider
	 * @param name - Provider name
	 * @param factory - Factory function
	 */
	register(
		name: string,
		factory: (config?: Record<string, unknown>) => MemoryProvider,
	): void;
}
