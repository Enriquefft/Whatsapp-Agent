/**
 * Checkpoint Entity
 * Represents a saved state checkpoint for conversation recovery
 */

import { z } from "zod";

import type { ConversationState } from "./state.js";

// =============================================================================
// Checkpoint Entity
// =============================================================================

export const CheckpointSchema = z.object({
  id: z.string(),
  conversationId: z.string(),
  state: z.any(), // Will be typed as ConversationState at runtime
  createdAt: z.date(),
  ttl: z.number().int().positive().optional(), // Time-to-live in seconds
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export type Checkpoint = z.infer<typeof CheckpointSchema>;

// =============================================================================
// Checkpoint Creation Helper
// =============================================================================

export function createCheckpoint(params: {
  conversationId: string;
  state: ConversationState;
  ttl?: number;
}): Checkpoint {
  return CheckpointSchema.parse({
    id: crypto.randomUUID(),
    conversationId: params.conversationId,
    state: params.state,
    createdAt: new Date(),
    ttl: params.ttl,
  });
}
