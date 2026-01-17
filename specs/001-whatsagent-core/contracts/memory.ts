/**
 * Memory Provider Interface
 * Contract for conversation state persistence
 */

import { z } from "zod";

// =============================================================================
// Message Schema
// =============================================================================

export const MessageRoleSchema = z.enum(["user", "assistant", "system", "tool"]);

export const ToolCallSchema = z.object({
  id: z.string(),
  name: z.string(),
  arguments: z.record(z.unknown()),
});

export const ToolResultSchema = z.object({
  callId: z.string(),
  name: z.string(),
  result: z.unknown(),
  error: z.string().optional(),
});

export const MediaSchema = z.object({
  type: z.enum(["image", "video", "audio", "document", "sticker"]),
  url: z.string().url(),
  mimeType: z.string(),
  caption: z.string().optional(),
  filename: z.string().optional(),
});

export const LocationSchema = z.object({
  latitude: z.number(),
  longitude: z.number(),
  name: z.string().optional(),
  address: z.string().optional(),
});

export const InteractiveSchema = z.object({
  type: z.enum(["buttons", "list", "cta_url", "flow"]),
  payload: z.record(z.unknown()),
  selectedId: z.string().optional(),
});

export const TokenUsageSchema = z.object({
  prompt: z.number().int().nonnegative(),
  completion: z.number().int().nonnegative(),
  total: z.number().int().nonnegative(),
});

export const MessageSchema = z.object({
  id: z.string(),
  conversationId: z.string(),
  role: MessageRoleSchema,
  content: z.string().nullable(),
  media: MediaSchema.optional(),
  location: LocationSchema.optional(),
  interactive: InteractiveSchema.optional(),
  toolCalls: z.array(ToolCallSchema).optional(),
  toolResults: z.array(ToolResultSchema).optional(),
  channel: z.enum(["text", "voice"]),
  timestamp: z.date(),
  status: z.enum(["pending", "sent", "delivered", "read", "failed"]),
  tokenUsage: TokenUsageSchema.optional(),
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
  provider: z.string(),
  ticketId: z.string(),
  queueName: z.string(),
  handoffAt: z.date(),
  metadata: z.record(z.unknown()).optional(),
});

export const ConversationSchema = z.object({
  id: z.string(),
  userId: z.string().max(50),
  tenantId: z.string().optional(),
  channel: z.enum(["text", "voice"]),
  phoneNumberId: z.string(),
  startedAt: z.date(),
  lastMessageAt: z.date(),
  conversationWindow: ConversationWindowSchema.optional(),
  messages: z.array(MessageSchema),
  metadata: z.record(z.unknown()),
  status: z.enum(["active", "handed_off", "closed"]),
  handoffDetails: HandoffDetailsSchema.optional(),
});

export type Conversation = z.infer<typeof ConversationSchema>;

// =============================================================================
// State Schema
// =============================================================================

export const ConversationStateSchema = z.object({
  currentNode: z.string(),
  previousNodes: z.array(z.string()),
  messages: z.array(MessageSchema),
  intent: z.string().optional(),
  entities: z.record(z.unknown()),
  retrievedDocuments: z.array(z.object({
    id: z.string(),
    content: z.string(),
    score: z.number(),
    metadata: z.record(z.unknown()),
  })).optional(),
  isValid: z.boolean().optional(),
  validationAttempts: z.number().int().nonnegative().default(0),
  userId: z.string(),
  conversationId: z.string(),
  tenantId: z.string().optional(),
  channel: z.enum(["text", "voice"]),
  startedAt: z.date(),
  updatedAt: z.date(),
  checkpointId: z.string().optional(),
});

export type ConversationState = z.infer<typeof ConversationStateSchema>;

// =============================================================================
// Checkpoint Schema
// =============================================================================

export const CheckpointErrorSchema = z.object({
  error: z.string(),
  stack: z.string().optional(),
  nodeId: z.string(),
});

export const CheckpointSchema = z.object({
  id: z.string().uuid(),
  conversationId: z.string(),
  tenantId: z.string().optional(),
  state: ConversationStateSchema,
  nodeId: z.string(),
  createdAt: z.date(),
  expiresAt: z.date().optional(),
  recoverable: z.boolean(),
  errorState: CheckpointErrorSchema.optional(),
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
  listConversations(options: ListConversationsOptions): Promise<ConversationListResult>;

  // =========================================================================
  // Message Operations
  // =========================================================================

  /**
   * Get messages for a conversation with optional limit
   * @param conversationId - Conversation ID
   * @param options - Query options
   */
  getMessages(conversationId: string, options?: GetMessagesOptions): Promise<Message[]>;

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
    status: Message["status"]
  ): Promise<void>;

  // =========================================================================
  // Checkpoint Operations
  // =========================================================================

  /**
   * Get the latest checkpoint for a conversation
   * @param conversationId - Conversation ID
   * @param tenantId - Optional tenant isolation
   */
  getCheckpoint(conversationId: string, tenantId?: string): Promise<Checkpoint | null>;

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
  getCheckpointHistory(conversationId: string, limit?: number): Promise<Checkpoint[]>;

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
  getState(conversationId: string, tenantId?: string): Promise<ConversationState | null>;

  /**
   * Save state (creates checkpoint automatically)
   * @param conversationId - Conversation ID
   * @param state - State to save
   * @param nodeId - Current node ID for checkpoint
   */
  saveState(
    conversationId: string,
    state: ConversationState,
    nodeId: string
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
  // Append new messages to history
  messages: (current, update) => [...current, ...update],

  // Merge entities (new values override)
  entities: (current, update) => ({ ...current, ...update }),

  // Replace intent
  intent: (_current, update) => update,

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
  options?: InMemoryProviderOptions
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
    factory: (config?: Record<string, unknown>) => MemoryProvider
  ): void;
}
