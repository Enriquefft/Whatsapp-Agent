/**
 * Memory Provider Interface
 * Contract for state persistence across providers
 * Based on specs/001-whatsagent-core/contracts/memory.ts
 */

import type { Checkpoint } from "../types/checkpoint.js";
import type { Conversation } from "../types/conversation.js";
import type { ConversationState } from "../types/state.js";
import type { Message } from "../types/message.js";

// =============================================================================
// Memory Provider Interface
// =============================================================================

export interface MemoryProvider {
  /**
   * Provider identifier
   */
  readonly name: string;

  /**
   * Initialize the provider (connect to database, etc.)
   */
  initialize(): Promise<void>;

  /**
   * Clean up resources
   */
  close(): Promise<void>;

  // =========================================================================
  // Conversation Operations
  // =========================================================================

  /**
   * Get conversation by ID
   * @param id - Conversation ID
   * @param tenantId - Optional tenant isolation
   */
  getConversation(id: string, tenantId?: string): Promise<Conversation | null>;

  /**
   * Save conversation
   * @param conversation - Conversation to save
   */
  saveConversation(conversation: Conversation): Promise<void>;

  /**
   * Delete conversation
   * @param id - Conversation ID
   * @param tenantId - Optional tenant isolation
   */
  deleteConversation(id: string, tenantId?: string): Promise<void>;

  /**
   * List conversations for a user
   * @param userId - User ID
   * @param tenantId - Optional tenant isolation
   * @param limit - Maximum number of conversations to return
   */
  listConversations(userId: string, tenantId?: string, limit?: number): Promise<Conversation[]>;

  // =========================================================================
  // Message Operations
  // =========================================================================

  /**
   * Get messages for a conversation
   * @param conversationId - Conversation ID
   * @param limit - Maximum number of messages to return
   * @param before - Get messages before this message ID (pagination)
   */
  getMessages(conversationId: string, limit?: number, before?: string): Promise<Message[]>;

  /**
   * Add message to conversation
   * @param message - Message to add
   */
  addMessage(message: Message): Promise<void>;

  /**
   * Add multiple messages to conversation
   * @param messages - Messages to add
   */
  addMessages(messages: Message[]): Promise<void>;

  /**
   * Get message by ID
   * @param id - Message ID
   */
  getMessage(id: string): Promise<Message | null>;

  // =========================================================================
  // State Operations
  // =========================================================================

  /**
   * Get conversation state
   * @param conversationId - Conversation ID
   */
  getState(conversationId: string): Promise<ConversationState | null>;

  /**
   * Save conversation state
   * @param state - State to save
   */
  saveState(state: ConversationState): Promise<void>;

  /**
   * Delete conversation state
   * @param conversationId - Conversation ID
   */
  deleteState(conversationId: string): Promise<void>;

  // =========================================================================
  // Checkpoint Operations
  // =========================================================================

  /**
   * Get checkpoint for conversation
   * @param conversationId - Conversation ID
   */
  getCheckpoint(conversationId: string): Promise<Checkpoint | null>;

  /**
   * Save checkpoint
   * @param checkpoint - Checkpoint to save
   */
  saveCheckpoint(checkpoint: Checkpoint): Promise<void>;

  /**
   * Delete checkpoint
   * @param conversationId - Conversation ID
   */
  deleteCheckpoint(conversationId: string): Promise<void>;

  /**
   * Clean up expired checkpoints (based on TTL)
   */
  cleanupExpiredCheckpoints(): Promise<number>;
}
