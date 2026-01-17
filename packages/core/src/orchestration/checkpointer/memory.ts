/**
 * T099: In-memory checkpointer
 *
 * Memory-based checkpoint storage for development and testing.
 * Data is not persisted across restarts.
 */

import type { ConversationState } from '../../types/state.js';
import type {
  Checkpoint,
  CheckpointInput,
  Checkpointer,
  AdvancedCheckpointer,
} from './interface.js';
import {
  generateCheckpointId,
  calculateExpiresAt,
  isCheckpointExpired,
} from './interface.js';

/**
 * Configuration for in-memory checkpointer
 */
export interface InMemoryCheckpointerConfig {
  /** Time-to-live for checkpoints in seconds */
  ttl?: number;
  /** Maximum checkpoints to keep per conversation (0 = unlimited) */
  maxCheckpoints?: number;
  /** Interval for automatic cleanup in milliseconds (0 = disabled) */
  cleanupInterval?: number;
}

/**
 * In-memory implementation of the Checkpointer interface
 *
 * Stores checkpoints in a Map structure for fast access.
 * Supports TTL, max checkpoint limits, and automatic cleanup.
 *
 * @example
 * ```typescript
 * const checkpointer = new InMemoryCheckpointer({
 *   ttl: 3600,          // 1 hour TTL
 *   maxCheckpoints: 10, // Keep last 10 checkpoints per conversation
 * });
 *
 * await checkpointer.save({
 *   conversationId: 'conv-123',
 *   nodeId: 'classify',
 *   state: { ... },
 *   executionPath: ['start', 'classify'],
 * });
 * ```
 */
export class InMemoryCheckpointer<S = ConversationState>
  implements AdvancedCheckpointer<S>
{
  /** Map of conversationId -> checkpoints (sorted by createdAt) */
  private checkpoints: Map<string, Checkpoint<S>[]> = new Map();
  /** Map of checkpointId -> conversationId for fast lookup */
  private idIndex: Map<string, string> = new Map();
  /** Cleanup interval timer */
  private cleanupTimer?: ReturnType<typeof setInterval>;
  /** Configuration */
  private config: InMemoryCheckpointerConfig;

  constructor(config: InMemoryCheckpointerConfig = {}) {
    this.config = {
      maxCheckpoints: config.maxCheckpoints ?? 0,
      cleanupInterval: config.cleanupInterval ?? 0,
    };
    if (config.ttl !== undefined) {
      this.config.ttl = config.ttl;
    }

    // Start automatic cleanup if configured
    if (this.config.cleanupInterval && this.config.cleanupInterval > 0) {
      this.startCleanupJob();
    }
  }

  /**
   * Save a new checkpoint
   */
  async save(input: CheckpointInput<S>): Promise<Checkpoint<S>> {
    const now = new Date();
    const expiresAt = input.expiresAt ?? calculateExpiresAt(this.config.ttl);

    const checkpoint: Checkpoint<S> = {
      id: generateCheckpointId(),
      conversationId: input.conversationId,
      nodeId: input.nodeId,
      state: input.state,
      executionPath: input.executionPath,
      createdAt: now,
      ...(input.tenantId !== undefined && { tenantId: input.tenantId }),
      ...(input.metadata !== undefined && { metadata: input.metadata }),
      ...(expiresAt !== undefined && { expiresAt }),
    };

    // Get or create checkpoints array for this conversation
    let convCheckpoints = this.checkpoints.get(input.conversationId);
    if (!convCheckpoints) {
      convCheckpoints = [];
      this.checkpoints.set(input.conversationId, convCheckpoints);
    }

    // Add checkpoint
    convCheckpoints.push(checkpoint);

    // Index by ID
    this.idIndex.set(checkpoint.id, input.conversationId);

    // Enforce max checkpoints limit
    if (
      this.config.maxCheckpoints &&
      this.config.maxCheckpoints > 0 &&
      convCheckpoints.length > this.config.maxCheckpoints
    ) {
      // Remove oldest checkpoints
      const toRemove = convCheckpoints.splice(
        0,
        convCheckpoints.length - this.config.maxCheckpoints
      );
      for (const removed of toRemove) {
        this.idIndex.delete(removed.id);
      }
    }

    return checkpoint;
  }

  /**
   * Load the latest checkpoint for a conversation
   */
  async load(conversationId: string): Promise<Checkpoint<S> | null> {
    const convCheckpoints = this.checkpoints.get(conversationId);
    if (!convCheckpoints || convCheckpoints.length === 0) {
      return null;
    }

    // Get most recent non-expired checkpoint
    for (let i = convCheckpoints.length - 1; i >= 0; i--) {
      const checkpoint = convCheckpoints[i];
      if (checkpoint && !isCheckpointExpired(checkpoint)) {
        return checkpoint;
      }
    }

    return null;
  }

  /**
   * Load all checkpoints for a conversation (oldest first)
   */
  async loadAll(conversationId: string): Promise<Checkpoint<S>[]> {
    const convCheckpoints = this.checkpoints.get(conversationId);
    if (!convCheckpoints) {
      return [];
    }

    // Filter out expired checkpoints
    return convCheckpoints.filter((cp) => !isCheckpointExpired(cp));
  }

  /**
   * Load checkpoint for a specific node
   */
  async loadForNode(
    conversationId: string,
    nodeId: string
  ): Promise<Checkpoint<S> | null> {
    const convCheckpoints = this.checkpoints.get(conversationId);
    if (!convCheckpoints) {
      return null;
    }

    // Find most recent checkpoint at this node
    for (let i = convCheckpoints.length - 1; i >= 0; i--) {
      const checkpoint = convCheckpoints[i];
      if (checkpoint && checkpoint.nodeId === nodeId && !isCheckpointExpired(checkpoint)) {
        return checkpoint;
      }
    }

    return null;
  }

  /**
   * Delete a specific checkpoint
   */
  async delete(checkpointId: string): Promise<void> {
    const conversationId = this.idIndex.get(checkpointId);
    if (!conversationId) {
      return; // Already deleted or never existed
    }

    const convCheckpoints = this.checkpoints.get(conversationId);
    if (convCheckpoints) {
      const index = convCheckpoints.findIndex((cp) => cp.id === checkpointId);
      if (index !== -1) {
        convCheckpoints.splice(index, 1);
        if (convCheckpoints.length === 0) {
          this.checkpoints.delete(conversationId);
        }
      }
    }

    this.idIndex.delete(checkpointId);
  }

  /**
   * Delete all checkpoints for a conversation
   */
  async deleteAll(conversationId: string): Promise<number> {
    const convCheckpoints = this.checkpoints.get(conversationId);
    if (!convCheckpoints) {
      return 0;
    }

    const count = convCheckpoints.length;

    // Remove from ID index
    for (const cp of convCheckpoints) {
      this.idIndex.delete(cp.id);
    }

    // Remove conversation entry
    this.checkpoints.delete(conversationId);

    return count;
  }

  /**
   * Clean up expired checkpoints
   */
  async cleanup(olderThan: Date): Promise<number> {
    let deleted = 0;

    for (const [conversationId, convCheckpoints] of this.checkpoints) {
      const remaining: Checkpoint<S>[] = [];

      for (const checkpoint of convCheckpoints) {
        if (checkpoint.createdAt < olderThan || isCheckpointExpired(checkpoint)) {
          this.idIndex.delete(checkpoint.id);
          deleted++;
        } else {
          remaining.push(checkpoint);
        }
      }

      if (remaining.length === 0) {
        this.checkpoints.delete(conversationId);
      } else {
        this.checkpoints.set(conversationId, remaining);
      }
    }

    return deleted;
  }

  /**
   * Count checkpoints for a conversation
   */
  async count(conversationId: string): Promise<number> {
    const convCheckpoints = this.checkpoints.get(conversationId);
    return convCheckpoints?.length ?? 0;
  }

  /**
   * Check if a checkpoint exists
   */
  async exists(checkpointId: string): Promise<boolean> {
    return this.idIndex.has(checkpointId);
  }

  /**
   * Get all conversation IDs with checkpoints
   */
  getConversationIds(): string[] {
    return Array.from(this.checkpoints.keys());
  }

  /**
   * Get total number of checkpoints across all conversations
   */
  getTotalCount(): number {
    let total = 0;
    for (const checkpoints of this.checkpoints.values()) {
      total += checkpoints.length;
    }
    return total;
  }

  /**
   * Clear all checkpoints
   */
  clear(): void {
    this.checkpoints.clear();
    this.idIndex.clear();
  }

  /**
   * Start the automatic cleanup job
   */
  private startCleanupJob(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
    }

    this.cleanupTimer = setInterval(async () => {
      try {
        await this.cleanup(new Date());
      } catch (error) {
        console.error('Checkpoint cleanup failed:', error);
      }
    }, this.config.cleanupInterval);
  }

  /**
   * Stop the automatic cleanup job
   */
  stopCleanup(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      delete this.cleanupTimer;
    }
  }

  /**
   * Dispose of resources
   */
  dispose(): void {
    this.stopCleanup();
    this.clear();
  }
}

/**
 * Create an in-memory checkpointer
 *
 * @example
 * ```typescript
 * const checkpointer = createInMemoryCheckpointer({
 *   ttl: 3600,
 *   maxCheckpoints: 10,
 * });
 * ```
 */
export function createInMemoryCheckpointer<S = ConversationState>(
  config?: InMemoryCheckpointerConfig
): Checkpointer<S> {
  return new InMemoryCheckpointer<S>(config);
}
