/**
 * T108: Conversation resume logic
 *
 * Provides logic for resuming conversations from checkpoints
 * after interruption, failure, or system restart.
 */

import type { ConversationState } from '../types/state.js';
import type { Checkpoint, Checkpointer } from './checkpointer/interface.js';
import type { GraphDefinition } from './graph.js';
import type { GraphExecutor, ExecutionResult } from './executor.js';
import type { NodeContext } from './node.js';
import type { RecoveryManager } from './recovery.js';

/**
 * Result of a resume operation
 */
export interface ResumeResult<S extends ConversationState> {
  /** Whether the resume was successful */
  success: boolean;
  /** The final execution result */
  result?: ExecutionResult<S>;
  /** Resume metadata */
  metadata: {
    /** The checkpoint used for resume */
    checkpoint?: Checkpoint<S>;
    /** Node where execution resumed */
    resumeNode?: string;
    /** Number of nodes skipped */
    skippedNodes: number;
    /** Total execution time */
    totalDuration: number;
    /** Time spent in resume logic */
    resumeOverhead: number;
  };
  /** Error if resume failed */
  error?: Error;
}

/**
 * Options for resume operation
 */
export interface ResumeOptions {
  /** Force resume even if checkpoint is stale */
  force?: boolean;
  /** Validate state before resume */
  validateState?: boolean;
  /** Maximum checkpoint age to accept (ms) */
  maxCheckpointAge?: number;
  /** Skip to a specific node instead of using checkpoint */
  targetNode?: string;
  /** Clear checkpoints after successful resume */
  clearCheckpointsOnSuccess?: boolean;
}

/**
 * Resume a conversation from its last checkpoint
 *
 * @example
 * ```typescript
 * const result = await resumeConversation(
 *   executor,
 *   'conv-123',
 *   context
 * );
 *
 * if (result.success) {
 *   console.log('Resumed from:', result.metadata.resumeNode);
 *   console.log('Final state:', result.result.finalState);
 * }
 * ```
 */
export async function resumeConversation<S extends ConversationState>(
  executor: GraphExecutor<S>,
  conversationId: string,
  context: NodeContext,
  options?: ResumeOptions
): Promise<ResumeResult<S>> {
  const startTime = Date.now();

  try {
    // Get the checkpointer from the executor
    const checkpointer = executor.getCheckpointer();
    if (!checkpointer) {
      return {
        success: false,
        metadata: {
          skippedNodes: 0,
          totalDuration: Date.now() - startTime,
          resumeOverhead: Date.now() - startTime,
        },
        error: new Error('Executor does not have a checkpointer configured'),
      };
    }

    // Load the latest checkpoint
    const checkpoint = await checkpointer.load(conversationId);
    if (!checkpoint) {
      return {
        success: false,
        metadata: {
          skippedNodes: 0,
          totalDuration: Date.now() - startTime,
          resumeOverhead: Date.now() - startTime,
        },
        error: new Error(`No checkpoint found for conversation: ${conversationId}`),
      };
    }

    // Check checkpoint age
    if (options?.maxCheckpointAge && !options?.force) {
      const age = Date.now() - checkpoint.createdAt.getTime();
      if (age > options.maxCheckpointAge) {
        return {
          success: false,
          metadata: {
            checkpoint,
            skippedNodes: 0,
            totalDuration: Date.now() - startTime,
            resumeOverhead: Date.now() - startTime,
          },
          error: new Error(
            `Checkpoint is too old: ${age}ms > ${options.maxCheckpointAge}ms`
          ),
        };
      }
    }

    // Determine the resume node
    const resumeNode = options?.targetNode ?? findResumePoint(checkpoint, executor.getGraph());

    // Calculate skipped nodes
    const skippedNodes = checkpoint.executionPath.length;

    const resumeOverhead = Date.now() - startTime;

    // Execute from the resume point
    const result = await executor.execute(
      checkpoint.state,
      context,
      resumeNode
    );

    // Clear checkpoints on success if requested
    if (options?.clearCheckpointsOnSuccess && result.status === 'completed') {
      const checkpoints = await checkpointer.loadAll(conversationId);
      for (const cp of checkpoints) {
        await checkpointer.delete(cp.id);
      }
    }

    return {
      success: true,
      result,
      metadata: {
        checkpoint,
        resumeNode,
        skippedNodes,
        totalDuration: Date.now() - startTime,
        resumeOverhead,
      },
    };
  } catch (error) {
    return {
      success: false,
      metadata: {
        skippedNodes: 0,
        totalDuration: Date.now() - startTime,
        resumeOverhead: Date.now() - startTime,
      },
      error: error instanceof Error ? error : new Error(String(error)),
    };
  }
}

/**
 * Find the appropriate resume point in the graph
 *
 * The checkpoint's nodeId represents the last successfully executed node.
 * We need to find the next node to continue execution.
 */
export function findResumePoint<S extends ConversationState>(
  checkpoint: Checkpoint<S>,
  graph: GraphDefinition<S>
): string {
  const lastNode = checkpoint.nodeId;

  // If the last node is an end node, the conversation was complete
  if (graph.endNodes.includes(lastNode)) {
    // Return the last node - executor will recognize it's complete
    return lastNode;
  }

  // Check if the last node still exists in the graph
  if (!graph.nodes.has(lastNode)) {
    // Node was removed - need to find a valid ancestor
    const validAncestor = findValidAncestorNode(
      checkpoint.executionPath,
      graph
    );
    return validAncestor ?? graph.entryNode;
  }

  // Return the last node - the executor will evaluate edges
  // to determine the actual next node
  return lastNode;
}

/**
 * Find a valid ancestor node when the checkpoint's node no longer exists
 */
function findValidAncestorNode<S extends ConversationState>(
  executionPath: string[],
  graph: GraphDefinition<S>
): string | null {
  // Walk backwards through the path to find a valid node
  for (let i = executionPath.length - 1; i >= 0; i--) {
    const nodeId = executionPath[i];
    if (nodeId && graph.nodes.has(nodeId)) {
      return nodeId;
    }
  }
  return null;
}

/**
 * Check if a conversation can be resumed
 */
export async function canResumeConversation<S extends ConversationState>(
  checkpointer: Checkpointer<S>,
  conversationId: string,
  graph: GraphDefinition<S>,
  options?: {
    maxCheckpointAge?: number;
  }
): Promise<{
  canResume: boolean;
  checkpoint: Checkpoint<S> | null;
  reason?: string;
}> {
  const checkpoint = await checkpointer.load(conversationId);

  if (!checkpoint) {
    return {
      canResume: false,
      checkpoint: null,
      reason: 'No checkpoint found',
    };
  }

  // Check checkpoint age
  if (options?.maxCheckpointAge) {
    const age = Date.now() - checkpoint.createdAt.getTime();
    if (age > options.maxCheckpointAge) {
      return {
        canResume: false,
        checkpoint,
        reason: `Checkpoint too old: ${age}ms`,
      };
    }
  }

  // Check if the checkpoint node exists in the graph
  const resumePoint = findResumePoint(checkpoint, graph);
  if (!graph.nodes.has(resumePoint) && resumePoint !== graph.entryNode) {
    return {
      canResume: false,
      checkpoint,
      reason: `Resume node ${resumePoint} not found in graph`,
    };
  }

  return {
    canResume: true,
    checkpoint,
  };
}

// =============================================================================
// Resume Strategies
// =============================================================================

/**
 * Resume strategy type
 */
export type ResumeStrategy = 'continue' | 'restart' | 'replay_last' | 'skip';

/**
 * Determine the best resume strategy based on error and state
 */
export function determineResumeStrategy<S extends ConversationState>(
  checkpoint: Checkpoint<S>,
  graph: GraphDefinition<S>,
  error?: Error
): {
  strategy: ResumeStrategy;
  reason: string;
  targetNode: string;
} {
  const lastNode = checkpoint.nodeId;
  const errorMetadata = checkpoint.metadata?.['error'] as boolean | undefined;

  // If the last execution had an error, decide based on error type
  if (errorMetadata || error) {
    // Check if the error was retryable
    const retryable = checkpoint.metadata?.['retryable'] as boolean | undefined;

    if (retryable) {
      return {
        strategy: 'replay_last',
        reason: 'Last node had a retryable error',
        targetNode: lastNode,
      };
    }

    // Non-retryable error - try to skip to next node
    const nextNodes = graph.edges
      .filter((e) => e.from === lastNode)
      .map((e) => e.to);

    if (nextNodes.length > 0 && nextNodes[0]) {
      return {
        strategy: 'skip',
        reason: 'Skipping failed node to next available node',
        targetNode: nextNodes[0],
      };
    }

    // No next nodes - restart
    return {
      strategy: 'restart',
      reason: 'No recovery path available',
      targetNode: graph.entryNode,
    };
  }

  // Check if the node still exists
  if (!graph.nodes.has(lastNode)) {
    const ancestor = findValidAncestorNode(checkpoint.executionPath, graph);

    if (ancestor) {
      return {
        strategy: 'continue',
        reason: 'Node removed, resuming from ancestor',
        targetNode: ancestor,
      };
    }

    return {
      strategy: 'restart',
      reason: 'Node removed and no valid ancestor found',
      targetNode: graph.entryNode,
    };
  }

  // Normal resume from last successful node
  return {
    strategy: 'continue',
    reason: 'Continuing from last checkpoint',
    targetNode: lastNode,
  };
}

// =============================================================================
// Resume With Recovery Manager
// =============================================================================

/**
 * Resume a conversation using the recovery manager
 */
export async function resumeWithRecovery<S extends ConversationState>(
  executor: GraphExecutor<S>,
  recoveryManager: RecoveryManager<S>,
  conversationId: string,
  context: NodeContext,
  options?: ResumeOptions
): Promise<ResumeResult<S>> {
  const startTime = Date.now();

  // Use recovery manager to get the recovery result
  const recovery = await recoveryManager.recover(conversationId);

  if (!recovery.recovered || !recovery.state || !recovery.resumeNode) {
    return {
      success: false,
      metadata: {
        skippedNodes: 0,
        totalDuration: Date.now() - startTime,
        resumeOverhead: Date.now() - startTime,
      },
      error: new Error('Recovery manager could not recover the conversation'),
    };
  }

  const resumeOverhead = Date.now() - startTime;
  const skippedNodes = recovery.metadata?.executionPath?.length ?? 0;

  try {
    // Execute from the recovered state
    const result = await executor.execute(
      recovery.state,
      context,
      options?.targetNode ?? recovery.resumeNode
    );

    const metadata: {
      checkpoint?: Checkpoint<S>;
      resumeNode?: string;
      skippedNodes: number;
      totalDuration: number;
      resumeOverhead: number;
    } = {
      skippedNodes,
      totalDuration: Date.now() - startTime,
      resumeOverhead,
    };
    if (recovery.checkpoint) {
      metadata.checkpoint = recovery.checkpoint;
    }
    if (recovery.resumeNode) {
      metadata.resumeNode = recovery.resumeNode;
    }

    return {
      success: true,
      result,
      metadata,
    };
  } catch (error) {
    const metadata: {
      checkpoint?: Checkpoint<S>;
      resumeNode?: string;
      skippedNodes: number;
      totalDuration: number;
      resumeOverhead: number;
    } = {
      skippedNodes,
      totalDuration: Date.now() - startTime,
      resumeOverhead,
    };
    if (recovery.checkpoint) {
      metadata.checkpoint = recovery.checkpoint;
    }
    if (recovery.resumeNode) {
      metadata.resumeNode = recovery.resumeNode;
    }

    return {
      success: false,
      metadata,
      error: error instanceof Error ? error : new Error(String(error)),
    };
  }
}

// =============================================================================
// State Reconstruction
// =============================================================================

/**
 * Reconstruct the full execution path from checkpoints
 */
export async function reconstructExecutionPath<S extends ConversationState>(
  checkpointer: Checkpointer<S>,
  conversationId: string
): Promise<{
  path: string[];
  states: Array<{ nodeId: string; state: S; timestamp: Date }>;
}> {
  const checkpoints = await checkpointer.loadAll(conversationId);

  // Sort by creation time
  const sorted = [...checkpoints].sort(
    (a, b) => a.createdAt.getTime() - b.createdAt.getTime()
  );

  const path: string[] = [];
  const states: Array<{ nodeId: string; state: S; timestamp: Date }> = [];

  for (const checkpoint of sorted) {
    path.push(checkpoint.nodeId);
    states.push({
      nodeId: checkpoint.nodeId,
      state: checkpoint.state,
      timestamp: checkpoint.createdAt,
    });
  }

  return { path, states };
}

/**
 * Get the state at a specific point in the execution
 */
export async function getStateAtNode<S extends ConversationState>(
  checkpointer: Checkpointer<S>,
  conversationId: string,
  nodeId: string
): Promise<S | null> {
  const checkpoints = await checkpointer.loadAll(conversationId);

  // Find the checkpoint for this node (most recent if multiple)
  const matching = checkpoints
    .filter((cp) => cp.nodeId === nodeId)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  return matching[0]?.state ?? null;
}

/**
 * Compare state before and after a node
 */
export async function getNodeStateDiff<S extends ConversationState>(
  checkpointer: Checkpointer<S>,
  conversationId: string,
  nodeId: string
): Promise<{
  before: S | null;
  after: S | null;
  nodeId: string;
} | null> {
  const { path, states } = await reconstructExecutionPath(checkpointer, conversationId);

  const nodeIndex = path.indexOf(nodeId);
  if (nodeIndex === -1) {
    return null;
  }

  return {
    before: nodeIndex > 0 ? (states[nodeIndex - 1]?.state ?? null) : null,
    after: states[nodeIndex]?.state ?? null,
    nodeId,
  };
}

// =============================================================================
// Resume Builder
// =============================================================================

/**
 * Builder for configuring resume operations
 */
export class ResumeBuilder<S extends ConversationState> {
  private options: ResumeOptions = {};

  constructor(
    private executor: GraphExecutor<S>,
    private conversationId: string,
    private context: NodeContext
  ) {}

  /**
   * Force resume even if checkpoint is stale
   */
  force(value = true): this {
    this.options.force = value;
    return this;
  }

  /**
   * Validate state before resume
   */
  validateState(value = true): this {
    this.options.validateState = value;
    return this;
  }

  /**
   * Set maximum checkpoint age
   */
  maxAge(ms: number): this {
    this.options.maxCheckpointAge = ms;
    return this;
  }

  /**
   * Resume from a specific node
   */
  fromNode(nodeId: string): this {
    this.options.targetNode = nodeId;
    return this;
  }

  /**
   * Clear checkpoints after success
   */
  clearOnSuccess(value = true): this {
    this.options.clearCheckpointsOnSuccess = value;
    return this;
  }

  /**
   * Execute the resume
   */
  async execute(): Promise<ResumeResult<S>> {
    return resumeConversation(
      this.executor,
      this.conversationId,
      this.context,
      this.options
    );
  }
}

/**
 * Create a resume builder
 */
export function createResumeBuilder<S extends ConversationState>(
  executor: GraphExecutor<S>,
  conversationId: string,
  context: NodeContext
): ResumeBuilder<S> {
  return new ResumeBuilder(executor, conversationId, context);
}
