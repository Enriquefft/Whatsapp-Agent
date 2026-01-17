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
	createdAt: z.date(),
	currentNode: z.string(),
	data: z.record(z.string(), z.unknown()),
	messages: z.array(z.unknown()), // Will be typed as Message[] at runtime
	updatedAt: z.date(),
});

/**
 * Base state type from Zod schema
 */
type BaseConversationState = z.infer<typeof ConversationStateSchema>;

/**
 * Conversation state with typed messages array
 */
export type ConversationState = Omit<BaseConversationState, "messages"> & {
	messages: import("./message").Message[];
};

// =============================================================================
// State Creation Helper
// =============================================================================

export function createConversationState(params: {
	conversationId: string;
	currentNode?: string;
	data?: Record<string, unknown>;
	messages?: import("./message").Message[];
}): ConversationState {
	const now = new Date();

	// Validate core fields with Zod schema for strings and primitives
	const validated = z
		.object({
			conversationId: z.string(),
			currentNode: z.string(),
			data: z.record(z.string(), z.unknown()),
		})
		.parse({
			conversationId: params.conversationId,
			currentNode: params.currentNode ?? "START",
			data: params.data ?? {},
		});

	// Construct state with typed messages array
	return {
		conversationId: validated.conversationId,
		createdAt: now,
		currentNode: validated.currentNode,
		data: validated.data,
		messages: params.messages ?? [],
		updatedAt: now,
	};
}

// =============================================================================
// State Reducer Pattern
// =============================================================================

/**
 * State reducer function signature
 * Takes current state and updates, returns new state
 */
export type StateReducer<
	T extends Record<string, unknown> = Record<string, unknown>,
> = (current: T, updates: Partial<T>) => T;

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
				value as Record<string, unknown>,
			);
		} else {
			result[key] = value;
		}
	}

	return result;
};
