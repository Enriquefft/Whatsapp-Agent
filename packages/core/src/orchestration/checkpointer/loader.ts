/**
 * T101: Checkpoint load logic
 *
 * High-level functions for loading checkpoints with validation
 * and recovery logic.
 */

import type { ConversationState } from '../../types/state.js';
import type { Checkpoint, Checkpointer } from './interface.js';
import { isCheckpointExpired } from './interface.js';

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
  options: LoadCheckpointOptions = {}
): Promise<LoadResult<S>> {
  const { skipExpired = true, validateState } = options;

  const start = performance.now();
  const checkpoint = await checkpointer.load(conversationId);
  const durationMs = performance.now() - start;

  if (!checkpoint) {
    return {
      checkpoint: null,
      found: false,
      expired: false,
      valid: false,
      durationMs: Math.round(durationMs * 100) / 100,
    };
  }

  const expired = isCheckpointExpired(checkpoint);
  if (expired && skipExpired) {
    return {
      checkpoint: null,
      found: true,
      expired: true,
      valid: false,
      durationMs: Math.round(durationMs * 100) / 100,
    };
  }

  const valid = validateState ? validateState(checkpoint.state) : true;

  return {
    checkpoint,
    found: true,
    expired,
    valid,
    durationMs: Math.round(durationMs * 100) / 100,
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
  options: LoadCheckpointOptions = {}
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
  stepIndex: number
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
  conversationId: string
): Promise<{
  path: string[];
  checkpoints: Checkpoint<S>[];
  latestNode: string | null;
}> {
  const checkpoints = await checkpointer.loadAll(conversationId);

  if (checkpoints.length === 0) {
    return {
      path: [],
      checkpoints: [],
      latestNode: null,
    };
  }

  const latest = checkpoints[checkpoints.length - 1];
  if (!latest) {
    return {
      path: [],
      checkpoints,
      latestNode: null,
    };
  }

  return {
    path: latest.executionPath,
    checkpoints,
    latestNode: latest.nodeId,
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
  } = {}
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
      checkpoint: null,
      resumeNode: null,
      canResume: false,
      reason: 'No checkpoint found',
    };
  }

  // Check expiration
  if (isCheckpointExpired(checkpoint)) {
    return {
      checkpoint,
      resumeNode: null,
      canResume: false,
      reason: 'Checkpoint expired',
    };
  }

  // Validate state if validator provided
  if (validateState && !validateState(checkpoint.state)) {
    return {
      checkpoint,
      resumeNode: null,
      canResume: false,
      reason: 'State validation failed',
    };
  }

  // Check if node exists in current graph
  if (validNodeIds && !validNodeIds.has(checkpoint.nodeId)) {
    return {
      checkpoint,
      resumeNode: null,
      canResume: false,
      reason: `Node "${checkpoint.nodeId}" not found in current graph`,
    };
  }

  return {
    checkpoint,
    resumeNode: checkpoint.nodeId,
    canResume: true,
  };
}

/**
 * Compare two checkpoints to see which is newer
 */
export function compareCheckpoints<S>(
  a: Checkpoint<S>,
  b: Checkpoint<S>
): number {
  return a.createdAt.getTime() - b.createdAt.getTime();
}

/**
 * Get checkpoint statistics for a conversation
 */
export async function getCheckpointStats<S = ConversationState>(
  checkpointer: Checkpointer<S>,
  conversationId: string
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
      totalCount: 0,
      validCount: 0,
      expiredCount: 0,
      oldestAt: null,
      newestAt: null,
      uniqueNodes: [],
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
    totalCount: all.length,
    validCount,
    expiredCount,
    oldestAt: oldest?.createdAt ?? new Date(),
    newestAt: newest?.createdAt ?? new Date(),
    uniqueNodes: Array.from(uniqueNodes),
  };
}
