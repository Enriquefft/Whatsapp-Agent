/**
 * In-Memory Provider
 * Simple in-memory storage for development and testing
 * NOT suitable for production use
 */

import type { Checkpoint } from "../../types/checkpoint.js";
import type { Conversation } from "../../types/conversation.js";
import type { Message } from "../../types/message.js";
import type { ConversationState } from "../../types/state.js";
import type { MemoryProvider } from "../interface.js";

export class InMemoryProvider implements MemoryProvider {
  readonly name = "in-memory";

  private conversations = new Map<string, Conversation>();
  private messages = new Map<string, Message[]>();
  private states = new Map<string, ConversationState>();
  private checkpoints = new Map<string, Checkpoint>();

  async initialize(): Promise<void> {
    // No initialization needed
  }

  async close(): Promise<void> {
    // Clear all data on close
    this.conversations.clear();
    this.messages.clear();
    this.states.clear();
    this.checkpoints.clear();
  }

  // =========================================================================
  // Conversation Operations
  // =========================================================================

  async getConversation(id: string, tenantId?: string): Promise<Conversation | null> {
    const key = this.makeConversationKey(id, tenantId);
    return this.conversations.get(key) ?? null;
  }

  async saveConversation(conversation: Conversation): Promise<void> {
    const key = this.makeConversationKey(conversation.id, conversation.tenantId);
    this.conversations.set(key, conversation);
  }

  async deleteConversation(id: string, tenantId?: string): Promise<void> {
    const key = this.makeConversationKey(id, tenantId);
    this.conversations.delete(key);
    this.messages.delete(id);
    this.states.delete(id);
    this.checkpoints.delete(id);
  }

  async listConversations(
    userId: string,
    tenantId?: string,
    limit = 100
  ): Promise<Conversation[]> {
    const filtered = Array.from(this.conversations.values())
      .filter((conv) => {
        if (conv.userId !== userId) return false;
        if (tenantId && conv.tenantId !== tenantId) return false;
        return true;
      })
      .sort((a, b) => b.lastMessageAt.getTime() - a.lastMessageAt.getTime())
      .slice(0, limit);

    return filtered;
  }

  // =========================================================================
  // Message Operations
  // =========================================================================

  async getMessages(conversationId: string, limit = 100, before?: string): Promise<Message[]> {
    const messages = this.messages.get(conversationId) ?? [];

    let filtered = messages;
    if (before) {
      const beforeIndex = messages.findIndex((m) => m.id === before);
      if (beforeIndex !== -1) {
        filtered = messages.slice(0, beforeIndex);
      }
    }

    return filtered.slice(-limit);
  }

  async addMessage(message: Message): Promise<void> {
    const messages = this.messages.get(message.conversationId) ?? [];
    messages.push(message);
    this.messages.set(message.conversationId, messages);
  }

  async addMessages(messages: Message[]): Promise<void> {
    for (const message of messages) {
      await this.addMessage(message);
    }
  }

  async getMessage(id: string): Promise<Message | null> {
    for (const messages of this.messages.values()) {
      const message = messages.find((m) => m.id === id);
      if (message) return message;
    }
    return null;
  }

  // =========================================================================
  // State Operations
  // =========================================================================

  async getState(conversationId: string): Promise<ConversationState | null> {
    return this.states.get(conversationId) ?? null;
  }

  async saveState(state: ConversationState): Promise<void> {
    this.states.set(state.conversationId, state);
  }

  async deleteState(conversationId: string): Promise<void> {
    this.states.delete(conversationId);
  }

  // =========================================================================
  // Checkpoint Operations
  // =========================================================================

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
    let cleaned = 0;
    const now = Date.now();

    for (const [id, checkpoint] of this.checkpoints.entries()) {
      if (checkpoint.ttl) {
        const expiresAt = checkpoint.createdAt.getTime() + checkpoint.ttl * 1000;
        if (now > expiresAt) {
          this.checkpoints.delete(id);
          cleaned++;
        }
      }
    }

    return cleaned;
  }

  // =========================================================================
  // Helper Methods
  // =========================================================================

  private makeConversationKey(id: string, tenantId?: string): string {
    return tenantId ? `${tenantId}:${id}` : id;
  }
}

/**
 * Create an in-memory provider instance
 *
 * @returns In-memory provider
 *
 * @example
 * ```typescript
 * import { createInMemoryProvider } from "whatsagent";
 *
 * const memory = createInMemoryProvider();
 * await memory.initialize();
 * ```
 */
export function createInMemoryProvider(): MemoryProvider {
  return new InMemoryProvider();
}
