/**
 * T101: Checkpoint load logic
 *
 * High-level functions for loading checkpoints with validation
 * and recovery logic.
 */

import type { ConversationState } from "../../types/state.js";
import type { Checkpoint, Checkpointer } from "./interface.js";
import { isCheckpointExpired } from "./interface.js";

/**
 * Options for loading checkpoints
 */
export interface LoadCheckpointOptions {
	/** Skip expired checkpoints */
	skipExpired?: boolean;
	/** Validate state against schema */
	validateState?: (state: unknown) => boolean;
}

/**
 * Result of a load operation
 */
export interface LoadResult<S = ConversationState> {
	/** The loaded checkpoint (null if not found) */
	checkpoint: Checkpoint<S> | null;
	/** Whether the checkpoint was found */
	found: boolean;
	/** Whether the checkpoint was expired */
	expired: boolean;
	/** Whether the state passed validation */
	valid: boolean;
	/** Load duration in milliseconds */
	durationMs: number;
}

/**
 * Load the latest checkpoint for a conversation
 *
 * @example
 * ```typescript
 * const result = await loadLatestCheckpoint(checkpointer, 'conv-123', {
 *   skipExpired: true,
 *   validateState: (s) => ConversationStateSchema.safeParse(s).success,
 * });
 *
 * if (result.found && result.valid) {
 *   // Resume from checkpoint
 *   const resumeNode = result.checkpoint!.nodeId;
 * }
 * ```
 */
export async function loadLatestCheckpoint<S = ConversationState>(
	checkpointer: Checkpointer<S>,
	conversationId: string,
	options: LoadCheckpointOptions = {},
): Promise<LoadResult<S>> {
	const { skipExpired = true, validateState } = options;

	const start = performance.now();
	const checkpoint = await checkpointer.load(conversationId);
	const durationMs = performance.now() - start;

	if (!checkpoint) {
		return {
			checkpoint: null,
			durationMs: Math.round(durationMs * 100) / 100,
			expired: false,
			found: false,
			valid: false,
		};
	}

	const expired = isCheckpointExpired(checkpoint);
	if (expired && skipExpired) {
		return {
			checkpoint: null,
			durationMs: Math.round(durationMs * 100) / 100,
			expired: true,
			found: true,
			valid: false,
		};
	}

	const valid = validateState ? validateState(checkpoint.state) : true;

	return {
		checkpoint,
		durationMs: Math.round(durationMs * 100) / 100,
		expired,
		found: true,
		valid,
	};
}

/**
 * Load checkpoint for a specific node
 *
 * Useful for resuming from a particular point in the workflow.
 */
export async function loadCheckpointForNode<S = ConversationState>(
	checkpointer: Checkpointer<S>,
	conversationId: string,
	nodeId: string,
	options: LoadCheckpointOptions = {},
): Promise<Checkpoint<S> | null> {
	const { skipExpired = true, validateState } = options;

	// Load all checkpoints and find matching node
	const all = await checkpointer.loadAll(conversationId);

	// Search from newest to oldest
	for (let i = all.length - 1; i >= 0; i--) {
		const checkpoint = all[i];
		if (!checkpoint) continue;

		if (checkpoint.nodeId !== nodeId) continue;
		if (skipExpired && isCheckpointExpired(checkpoint)) continue;
		if (validateState && !validateState(checkpoint.state)) continue;

		return checkpoint;
	}

	return null;
}

/**
 * Load checkpoint at a specific index in execution path
 */
export async function loadCheckpointAtStep<S = ConversationState>(
	checkpointer: Checkpointer<S>,
	conversationId: string,
	stepIndex: number,
): Promise<Checkpoint<S> | null> {
	const all = await checkpointer.loadAll(conversationId);

	// Find checkpoint where executionPath length matches step
	for (const checkpoint of all) {
		if (checkpoint.executionPath.length === stepIndex + 1) {
			return checkpoint;
		}
	}

	return null;
}

/**
 * Get the execution history from checkpoints
 */
export async function getExecutionHistory<S = ConversationState>(
	checkpointer: Checkpointer<S>,
	conversationId: string,
): Promise<{
	path: string[];
	checkpoints: Checkpoint<S>[];
	latestNode: string | null;
}> {
	const checkpoints = await checkpointer.loadAll(conversationId);

	if (checkpoints.length === 0) {
		return {
			checkpoints: [],
			latestNode: null,
			path: [],
		};
	}

	const latest = checkpoints[checkpoints.length - 1];
	if (!latest) {
		return {
			checkpoints,
			latestNode: null,
			path: [],
		};
	}

	return {
		checkpoints,
		latestNode: latest.nodeId,
		path: latest.executionPath,
	};
}

/**
 * Find the best checkpoint to resume from
 *
 * Considers expiration, validation, and node existence in current graph.
 */
export async function findResumeCheckpoint<S = ConversationState>(
	checkpointer: Checkpointer<S>,
	conversationId: string,
	options: {
		validateState?: (state: unknown) => boolean;
		validNodeIds?: Set<string>;
	} = {},
): Promise<{
	checkpoint: Checkpoint<S> | null;
	resumeNode: string | null;
	canResume: boolean;
	reason?: string;
}> {
	const { validateState, validNodeIds } = options;

	const checkpoint = await checkpointer.load(conversationId);

	if (!checkpoint) {
		return {
			canResume: false,
			checkpoint: null,
			reason: "No checkpoint found",
			resumeNode: null,
		};
	}

	// Check expiration
	if (isCheckpointExpired(checkpoint)) {
		return {
			canResume: false,
			checkpoint,
			reason: "Checkpoint expired",
			resumeNode: null,
		};
	}

	// Validate state if validator provided
	if (validateState && !validateState(checkpoint.state)) {
		return {
			canResume: false,
			checkpoint,
			reason: "State validation failed",
			resumeNode: null,
		};
	}

	// Check if node exists in current graph
	if (validNodeIds && !validNodeIds.has(checkpoint.nodeId)) {
		return {
			canResume: false,
			checkpoint,
			reason: `Node "${checkpoint.nodeId}" not found in current graph`,
			resumeNode: null,
		};
	}

	return {
		canResume: true,
		checkpoint,
		resumeNode: checkpoint.nodeId,
	};
}

/**
 * Compare two checkpoints to see which is newer
 */
export function compareCheckpoints<S>(
	a: Checkpoint<S>,
	b: Checkpoint<S>,
): number {
	return a.createdAt.getTime() - b.createdAt.getTime();
}

/**
 * Get checkpoint statistics for a conversation
 */
export async function getCheckpointStats<S = ConversationState>(
	checkpointer: Checkpointer<S>,
	conversationId: string,
): Promise<{
	totalCount: number;
	validCount: number;
	expiredCount: number;
	oldestAt: Date | null;
	newestAt: Date | null;
	uniqueNodes: string[];
}> {
	const all = await checkpointer.loadAll(conversationId);

	if (all.length === 0) {
		return {
			expiredCount: 0,
			newestAt: null,
			oldestAt: null,
			totalCount: 0,
			uniqueNodes: [],
			validCount: 0,
		};
	}

	const uniqueNodes = new Set<string>();
	let validCount = 0;
	let expiredCount = 0;

	for (const cp of all) {
		uniqueNodes.add(cp.nodeId);
		if (isCheckpointExpired(cp)) {
			expiredCount++;
		} else {
			validCount++;
		}
	}

	const oldest = all[0];
	const newest = all[all.length - 1];

	return {
		expiredCount,
		newestAt: newest?.createdAt ?? new Date(),
		oldestAt: oldest?.createdAt ?? new Date(),
		totalCount: all.length,
		uniqueNodes: Array.from(uniqueNodes),
		validCount,
	};
}
