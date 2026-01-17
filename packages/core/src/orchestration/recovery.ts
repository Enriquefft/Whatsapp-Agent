/**
 * T106: Recovery manager
 *
 * Provides recovery capabilities for graph workflows using checkpoints.
 * Allows resuming conversations from their last successful state.
 */

import type { Checkpoint, Checkpointer } from './checkpointer/interface.js';
import type { GraphDefinition } from './graph.js';
import { loadLatestCheckpoint, findResumeCheckpoint } from './checkpointer/loader.js';

/**
 * Result of a recovery attempt
 */
export interface RecoveryResult<S> {
  /** Whether recovery was successful */
  recovered: boolean;
  /** The recovered state, or null if not recovered */
  state: S | null;
  /** The checkpoint used for recovery, or null if not recovered */
  checkpoint: Checkpoint<S> | null;
  /** The node ID to resume from, or null if not recovered */
  resumeNode: string | null;
  /** Additional metadata about the recovery */
  metadata?: {
    /** Number of checkpoints found */
    checkpointCount?: number;
    /** Time since the checkpoint was created */
    checkpointAge?: number;
    /** Execution path up to the checkpoint */
    executionPath?: string[];
  };
}

/**
 * Configuration for recovery manager
 */
export interface RecoveryManagerConfig {
  /** Maximum age of checkpoints to consider for recovery (ms) */
  maxCheckpointAge?: number;
  /** Whether to validate recovered state against schema */
  validateState?: boolean;
  /** Custom recovery strategy */
  strategy?: 'latest' | 'last_successful' | 'specific_node';
  /** Specific node to recover to (for 'specific_node' strategy) */
  targetNode?: string;
}

/**
 * Recovery manager for graph workflows
 *
 * @example
 * ```typescript
 * const recovery = new RecoveryManager(checkpointer);
 *
 * // Check if recovery is possible
 * if (await recovery.canRecover(conversationId)) {
 *   const result = await recovery.recover(conversationId);
 *   if (result.recovered) {
 *     // Resume from result.state at result.resumeNode
 *   }
 * }
 * ```
 */
export class RecoveryManager<S> {
  constructor(
    private readonly checkpointer: Checkpointer<S>,
    private readonly config: RecoveryManagerConfig = {}
  ) {}

  /**
   * Attempt to recover a conversation from checkpoints
   */
  async recover(conversationId: string): Promise<RecoveryResult<S>> {
    try {
      // Find the appropriate checkpoint based on strategy
      const checkpoint = await this.findRecoveryCheckpoint(conversationId);

      if (!checkpoint) {
        return {
          recovered: false,
          state: null,
          checkpoint: null,
          resumeNode: null,
        };
      }

      // Check checkpoint age if configured
      if (this.config.maxCheckpointAge) {
        const age = Date.now() - checkpoint.createdAt.getTime();
        if (age > this.config.maxCheckpointAge) {
          return {
            recovered: false,
            state: null,
            checkpoint: null,
            resumeNode: null,
            metadata: {
              checkpointAge: age,
            },
          };
        }
      }

      // Determine the resume node
      const resumeNode = this.determineResumeNode(checkpoint);

      return {
        recovered: true,
        state: checkpoint.state,
        checkpoint,
        resumeNode,
        metadata: {
          checkpointAge: Date.now() - checkpoint.createdAt.getTime(),
          executionPath: checkpoint.executionPath,
        },
      };
    } catch (error) {
      // Recovery failed - return unsuccessful result
      return {
        recovered: false,
        state: null,
        checkpoint: null,
        resumeNode: null,
      };
    }
  }

  /**
   * Check if recovery is possible for a conversation
   */
  async canRecover(conversationId: string): Promise<boolean> {
    try {
      const checkpoint = await this.findRecoveryCheckpoint(conversationId);

      if (!checkpoint) {
        return false;
      }

      // Check checkpoint age if configured
      if (this.config.maxCheckpointAge) {
        const age = Date.now() - checkpoint.createdAt.getTime();
        if (age > this.config.maxCheckpointAge) {
          return false;
        }
      }

      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get recovery information without actually recovering
   */
  async getRecoveryInfo(conversationId: string): Promise<{
    canRecover: boolean;
    checkpointCount: number;
    latestCheckpoint: Checkpoint<S> | null;
    oldestCheckpoint: Checkpoint<S> | null;
    executionPath: string[];
  }> {
    const checkpoints = await this.checkpointer.loadAll(conversationId);

    if (checkpoints.length === 0) {
      return {
        canRecover: false,
        checkpointCount: 0,
        latestCheckpoint: null,
        oldestCheckpoint: null,
        executionPath: [],
      };
    }

    // Sort by creation time (newest first)
    const sorted = [...checkpoints].sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
    );

    const latest = sorted[0];
    const oldest = sorted[sorted.length - 1];

    return {
      canRecover: true,
      checkpointCount: checkpoints.length,
      latestCheckpoint: latest ?? null,
      oldestCheckpoint: oldest ?? null,
      executionPath: latest?.executionPath ?? [],
    };
  }

  /**
   * Clear all checkpoints for a conversation
   */
  async clearCheckpoints(conversationId: string): Promise<number> {
    const checkpoints = await this.checkpointer.loadAll(conversationId);

    for (const checkpoint of checkpoints) {
      await this.checkpointer.delete(checkpoint.id);
    }

    return checkpoints.length;
  }

  /**
   * Recover to a specific checkpoint by ID
   */
  async recoverToCheckpoint(checkpointId: string): Promise<RecoveryResult<S>> {
    // This requires loading all checkpoints and finding the specific one
    // For advanced checkpointers, we could add a loadById method

    if ('loadById' in this.checkpointer) {
      const checkpoint = await (this.checkpointer as any).loadById(checkpointId);

      if (!checkpoint) {
        return {
          recovered: false,
          state: null,
          checkpoint: null,
          resumeNode: null,
        };
      }

      return {
        recovered: true,
        state: checkpoint.state,
        checkpoint,
        resumeNode: this.determineResumeNode(checkpoint),
        metadata: {
          checkpointAge: Date.now() - checkpoint.createdAt.getTime(),
          executionPath: checkpoint.executionPath,
        },
      };
    }

    // Fallback: search through all conversations (not recommended)
    throw new Error(
      'Checkpoint ID recovery requires an AdvancedCheckpointer with loadById support'
    );
  }

  /**
   * Find the appropriate checkpoint for recovery
   */
  private async findRecoveryCheckpoint(
    conversationId: string
  ): Promise<Checkpoint<S> | null> {
    switch (this.config.strategy) {
      case 'specific_node':
        if (!this.config.targetNode) {
          throw new Error('targetNode is required for specific_node strategy');
        }
        return this.findCheckpointForNode(conversationId, this.config.targetNode);

      case 'last_successful': {
        const result = await findResumeCheckpoint(this.checkpointer, conversationId);
        return result.checkpoint;
      }

      case 'latest':
      default: {
        const result = await loadLatestCheckpoint(this.checkpointer, conversationId);
        return result.checkpoint;
      }
    }
  }

  /**
   * Find a checkpoint for a specific node
   */
  private async findCheckpointForNode(
    conversationId: string,
    nodeId: string
  ): Promise<Checkpoint<S> | null> {
    const checkpoints = await this.checkpointer.loadAll(conversationId);

    // Find the most recent checkpoint that was at this node
    const matching = checkpoints
      .filter((cp) => cp.nodeId === nodeId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    return matching[0] ?? null;
  }

  /**
   * Determine the node to resume execution from
   */
  private determineResumeNode(checkpoint: Checkpoint<S>): string {
    // The checkpoint was taken AFTER executing a node,
    // so we need to resume from the NEXT node.
    // The nodeId in checkpoint is the last successfully executed node.
    // The executor should find the next node based on edge evaluation.
    return checkpoint.nodeId;
  }
}

/**
 * Create a recovery manager with default configuration
 */
export function createRecoveryManager<S>(
  checkpointer: Checkpointer<S>,
  config?: RecoveryManagerConfig
): RecoveryManager<S> {
  return new RecoveryManager(checkpointer, config);
}

// =============================================================================
// Recovery Strategies
// =============================================================================

/**
 * Recovery strategy type
 */
export type RecoveryStrategy = 'latest' | 'last_successful' | 'specific_node';

/**
 * Default recovery configuration
 */
export const defaultRecoveryConfig: RecoveryManagerConfig = {
  strategy: 'latest',
  validateState: false,
};

/**
 * Recovery configuration presets
 */
export const recoveryPresets = {
  /** Always use the latest checkpoint */
  latest: {
    strategy: 'latest' as const,
    validateState: false,
  },

  /** Use the last checkpoint marked as successful */
  lastSuccessful: {
    strategy: 'last_successful' as const,
    validateState: true,
  },

  /** Quick recovery with short TTL */
  quick: {
    strategy: 'latest' as const,
    maxCheckpointAge: 5 * 60 * 1000, // 5 minutes
    validateState: false,
  },

  /** Strict recovery with validation */
  strict: {
    strategy: 'latest' as const,
    validateState: true,
    maxCheckpointAge: 60 * 60 * 1000, // 1 hour
  },
};

// =============================================================================
// Graph-Aware Recovery
// =============================================================================

/**
 * Recovery manager with graph awareness
 *
 * Provides additional recovery capabilities that require knowledge
 * of the graph structure.
 */
export class GraphAwareRecoveryManager<S> extends RecoveryManager<S> {
  constructor(
    checkpointer: Checkpointer<S>,
    private readonly graph: GraphDefinition<S>,
    config?: RecoveryManagerConfig
  ) {
    super(checkpointer, config);
  }

  /**
   * Find a valid resume point within the graph
   *
   * Ensures the recovery node actually exists in the graph
   * and is reachable from the entry point.
   */
  async findValidResumePoint(conversationId: string): Promise<{
    nodeId: string;
    checkpoint: Checkpoint<S>;
  } | null> {
    const result = await this.recover(conversationId);

    if (!result.recovered || !result.resumeNode || !result.checkpoint) {
      return null;
    }

    // Verify the node exists in the graph
    if (!this.graph.nodes.has(result.resumeNode)) {
      // Node no longer exists - try to find a valid ancestor
      return this.findValidAncestor(result.checkpoint);
    }

    return {
      nodeId: result.resumeNode,
      checkpoint: result.checkpoint,
    };
  }

  /**
   * Find a valid ancestor node when the original node is no longer valid
   */
  private findValidAncestor(
    checkpoint: Checkpoint<S>
  ): { nodeId: string; checkpoint: Checkpoint<S> } | null {
    // Walk back through the execution path to find a valid node
    const path = [...checkpoint.executionPath].reverse();

    for (const nodeId of path) {
      if (this.graph.nodes.has(nodeId)) {
        return { nodeId, checkpoint };
      }
    }

    // No valid ancestor found - restart from entry
    return {
      nodeId: this.graph.entryNode,
      checkpoint,
    };
  }

  /**
   * Check if recovery would require re-executing any nodes
   */
  async wouldRequireReExecution(conversationId: string): Promise<{
    required: boolean;
    nodes: string[];
  }> {
    const result = await this.recover(conversationId);

    if (!result.recovered || !result.checkpoint) {
      return { required: false, nodes: [] };
    }

    // Compare checkpoint's execution path with current graph
    const reExecuteNodes: string[] = [];
    const executionPath = result.checkpoint.executionPath;

    for (let i = 0; i < executionPath.length - 1; i++) {
      const nodeId = executionPath[i];
      const nextNodeId = executionPath[i + 1];

      if (!nodeId || !nextNodeId) continue;

      // Check if the edge still exists
      const node = this.graph.nodes.get(nodeId);
      if (!node) {
        reExecuteNodes.push(nodeId);
        continue;
      }

      // Check if there's still an edge to the next node
      const hasEdge = this.graph.edges.some(
        (e) => e.from === nodeId && e.to === nextNodeId
      );

      if (!hasEdge) {
        // Path is broken - everything after this needs re-execution
        reExecuteNodes.push(...executionPath.slice(i + 1));
        break;
      }
    }

    return {
      required: reExecuteNodes.length > 0,
      nodes: reExecuteNodes,
    };
  }
}

/**
 * Create a graph-aware recovery manager
 */
export function createGraphAwareRecoveryManager<S>(
  checkpointer: Checkpointer<S>,
  graph: GraphDefinition<S>,
  config?: RecoveryManagerConfig
): GraphAwareRecoveryManager<S> {
  return new GraphAwareRecoveryManager(checkpointer, graph, config);
}
