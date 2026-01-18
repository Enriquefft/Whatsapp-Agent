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
	conversationId: z.string(),
	createdAt: z.date(),
	id: z.string(),
	metadata: z.record(z.string(), z.unknown()).optional(),
	state: z.any(), // Will be typed as ConversationState at runtime
	ttl: z.number().int().positive().optional(), // Time-to-live in seconds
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
		conversationId: params.conversationId,
		createdAt: new Date(),
		id: crypto.randomUUID(),
		state: params.state,
		ttl: params.ttl,
	});
}
