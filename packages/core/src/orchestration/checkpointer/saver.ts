/**
 * T100: Checkpoint save logic
 *
 * High-level functions for saving checkpoints with validation
 * and performance monitoring.
 */

import type { ConversationState } from '../../types/state.js';
import type {
  Checkpoint,
  CheckpointInput,
  Checkpointer,
} from './interface.js';

/**
 * Options for saving a checkpoint
 */
export interface SaveCheckpointOptions {
  /** Tenant ID for multi-tenant isolation */
  tenantId?: string;
  /** Additional metadata to include */
  metadata?: Record<string, unknown>;
  /** TTL override for this checkpoint (seconds) */
  ttl?: number;
}

/**
 * Result of a save operation with timing
 */
export interface SaveResult<S = ConversationState> {
  /** The saved checkpoint */
  checkpoint: Checkpoint<S>;
  /** Save duration in milliseconds */
  durationMs: number;
  /** Whether save met the P99 target (<50ms) */
  metTarget: boolean;
}

/** P99 latency target for save operations */
const SAVE_LATENCY_TARGET_MS = 50;

/**
 * Save a checkpoint with validation and timing
 *
 * @example
 * ```typescript
 * const result = await saveCheckpoint(
 *   checkpointer,
 *   conversationState,
 *   'classify',
 *   ['start', 'classify'],
 *   { tenantId: 'tenant-123' }
 * );
 *
 * if (!result.metTarget) {
 *   console.warn(`Save took ${result.durationMs}ms, exceeds target`);
 * }
 * ```
 */
export async function saveCheckpoint<S = ConversationState>(
  checkpointer: Checkpointer<S>,
  state: S,
  nodeId: string,
  executionPath: string[],
  options: SaveCheckpointOptions = {}
): Promise<SaveResult<S>> {
  const { tenantId, metadata, ttl } = options;

  // Validate required state property
  const conversationId = (state as any).conversationId;
  if (!conversationId || typeof conversationId !== 'string') {
    throw new Error('State must have a conversationId property');
  }

  // Build checkpoint input
  const input: CheckpointInput<S> = {
    conversationId,
    nodeId,
    state,
    executionPath: [...executionPath],
    ...(tenantId !== undefined && { tenantId }),
    ...(metadata !== undefined && { metadata }),
    ...(ttl !== undefined && { expiresAt: new Date(Date.now() + ttl * 1000) }),
  };

  // Save with timing
  const start = performance.now();
  const checkpoint = await checkpointer.save(input);
  const durationMs = performance.now() - start;

  return {
    checkpoint,
    durationMs: Math.round(durationMs * 100) / 100,
    metTarget: durationMs < SAVE_LATENCY_TARGET_MS,
  };
}

/**
 * Save checkpoint with automatic retry on failure
 */
export async function saveCheckpointWithRetry<S = ConversationState>(
  checkpointer: Checkpointer<S>,
  state: S,
  nodeId: string,
  executionPath: string[],
  options: SaveCheckpointOptions & { maxRetries?: number } = {}
): Promise<SaveResult<S>> {
  const maxRetries = options.maxRetries ?? 2;
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await saveCheckpoint(
        checkpointer,
        state,
        nodeId,
        executionPath,
        options
      );
    } catch (error) {
      lastError = error as Error;
      if (attempt < maxRetries) {
        // Exponential backoff: 50ms, 100ms, 200ms...
        await new Promise((r) => setTimeout(r, 50 * Math.pow(2, attempt)));
      }
    }
  }

  throw new Error(
    `Failed to save checkpoint after ${maxRetries + 1} attempts: ${lastError?.message}`
  );
}

/**
 * Batch save multiple checkpoints
 */
export async function saveCheckpointBatch<S = ConversationState>(
  checkpointer: Checkpointer<S>,
  checkpoints: Array<{
    state: S;
    nodeId: string;
    executionPath: string[];
    options?: SaveCheckpointOptions;
  }>
): Promise<Array<SaveResult<S>>> {
  return Promise.all(
    checkpoints.map(({ state, nodeId, executionPath, options }) =>
      saveCheckpoint(checkpointer, state, nodeId, executionPath, options)
    )
  );
}
