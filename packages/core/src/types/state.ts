/**
 * Conversation State Entity
 * Represents the current state of a conversation in graph orchestration
 */

import { z } from "zod";

// =============================================================================
// State Entity
// =============================================================================

export const ConversationStateSchema = z.object({
  conversationId: z.string(),
  currentNode: z.string(),
  data: z.record(z.string(), z.unknown()),
  messages: z.array(z.any()), // Will be typed as Message[] at runtime
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type ConversationState = z.infer<typeof ConversationStateSchema>;

// =============================================================================
// State Creation Helper
// =============================================================================

export function createConversationState(params: {
  conversationId: string;
  currentNode?: string;
  data?: Record<string, unknown>;
  messages?: unknown[];
}): ConversationState {
  const now = new Date();

  return ConversationStateSchema.parse({
    conversationId: params.conversationId,
    currentNode: params.currentNode ?? "START",
    data: params.data ?? {},
    messages: params.messages ?? [],
    createdAt: now,
    updatedAt: now,
  });
}

// =============================================================================
// State Reducer Pattern
// =============================================================================

/**
 * State reducer function signature
 * Takes current state and updates, returns new state
 */
export type StateReducer<T extends Record<string, unknown> = Record<string, unknown>> = (
  current: T,
  updates: Partial<T>
) => T;

/**
 * Default state reducer - shallow merge
 */
export const defaultStateReducer: StateReducer = (current, updates) => {
  return { ...current, ...updates };
};

/**
 * Deep merge state reducer
 */
export const deepMergeStateReducer: StateReducer = (current, updates) => {
  const result = { ...current };

  for (const [key, value] of Object.entries(updates)) {
    if (
      value !== null &&
      typeof value === "object" &&
      !Array.isArray(value) &&
      key in result &&
      typeof result[key] === "object" &&
      !Array.isArray(result[key])
    ) {
      result[key] = deepMergeStateReducer(
        result[key] as Record<string, unknown>,
        value as Record<string, unknown>
      );
    } else {
      result[key] = value;
    }
  }

  return result;
};
