/**
 * T094: Graph executor core
 *
 * The main orchestration engine that executes graph-based workflows.
 * Handles node execution, edge evaluation, checkpointing, and recovery.
 */

import type { ConversationState } from '../types/state.js';
import type { GraphNode, NodeContext } from './node.js';
import type { GraphDefinition } from './graph.js';
import type { Checkpointer, Checkpoint } from './checkpointer/interface.js';
import type { GraphEdge } from './edge.js';
import { evaluateEdgesWithDetails } from './conditions.js';
import { executeWithRetry } from './retry.js';
import { createChildContext } from './context.js';

/**
 * Build a topological order for graph execution
 * Handles diamond patterns by tracking dependencies
 */
function buildTopologicalOrder<S>(
  graph: GraphDefinition<S>,
  startNode: string
): string[] {
  const order: string[] = [];
  const visited = new Set<string>();
  const inProgress = new Set<string>();

  // Build reverse dependency map (node -> predecessors)
  const predecessors = new Map<string, Set<string>>();
  for (const nodeId of graph.nodes.keys()) {
    predecessors.set(nodeId, new Set());
  }
  for (const edge of graph.edges) {
    const preds = predecessors.get(edge.to);
    if (preds) {
      preds.add(edge.from);
    }
  }

  // DFS to build order
  function visit(nodeId: string): void {
    if (visited.has(nodeId)) return;
    if (inProgress.has(nodeId)) {
      throw new Error(`Cycle detected in graph at node "${nodeId}"`);
    }

    inProgress.add(nodeId);

    // Visit all successors first
    const outgoing = graph.edges.filter(e => e.from === nodeId);
    for (const edge of outgoing) {
      visit(edge.to);
    }

    inProgress.delete(nodeId);
    visited.add(nodeId);
    order.unshift(nodeId);
  }

  visit(startNode);
  return order;
}

/**
 * Check if a node should be executed based on executed predecessors and edge conditions
 * Also tracks which outgoing edges have been "taken" for conditional routing
 */
function canExecuteNode<S>(
  nodeId: string,
  edges: GraphEdge<S>[],
  executedNodes: Set<string>,
  takenEdges: Set<string>,
  state: S
): boolean {
  // Find all edges that point TO this node
  const incomingEdges = edges.filter(e => e.to === nodeId);

  if (incomingEdges.length === 0) {
    // Entry node or isolated node - can always execute
    return true;
  }

  // Check if at least one incoming edge has been activated
  // An edge is activated if:
  // 1. Source is executed
  // 2. Condition matches (or no condition)
  // 3. The edge key is in takenEdges (meaning it was the winning edge from that source)
  for (const edge of incomingEdges) {
    const edgeKey = `${edge.from}->${edge.to}`;
    if (takenEdges.has(edgeKey)) {
      return true;
    }
  }

  return false;
}

/**
 * After executing a node, determine which outgoing edges should be taken
 * Respects priority for conditional routing
 */
function activateOutgoingEdges<S>(
  nodeId: string,
  edges: GraphEdge<S>[],
  state: S,
  takenEdges: Set<string>
): void {
  // Find all outgoing edges from this node
  const outgoingEdges = edges.filter(e => e.from === nodeId);

  if (outgoingEdges.length === 0) {
    return;
  }

  // For unconditional edges (no condition), activate all of them (diamond pattern)
  // For conditional edges, activate only the highest priority matching one
  const unconditionalEdges = outgoingEdges.filter(e => !e.condition);
  const conditionalEdges = outgoingEdges.filter(e => e.condition);

  // Activate all unconditional edges
  for (const edge of unconditionalEdges) {
    takenEdges.add(`${edge.from}->${edge.to}`);
  }

  // For conditional edges, find matching ones and pick highest priority
  if (conditionalEdges.length > 0) {
    const matchingEdges = conditionalEdges.filter(e => {
      try {
        return e.condition!(state);
      } catch {
        return false;
      }
    });

    if (matchingEdges.length > 0) {
      // Sort by priority (highest first) and take the first one
      const sorted = [...matchingEdges].sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));
      const winner = sorted[0];
      if (winner) {
        takenEdges.add(`${winner.from}->${winner.to}`);
      }
    }
  }
}

/**
 * Result of graph execution
 */
export interface ExecutionResult<S = ConversationState> {
  /** Final state after execution */
  finalState: S;
  /** Ordered list of executed node IDs */
  executionPath: string[];
  /** IDs of checkpoints created during execution */
  checkpoints: string[];
  /** Total execution duration in milliseconds */
  duration: number;
  /** Execution status */
  status: 'completed' | 'error' | 'timeout' | 'aborted';
  /** Error information if status is 'error' */
  error?: {
    message: string;
    nodeId: string;
    stack?: string;
  };
  /** The end node that was reached (if completed) */
  endNode?: string;
}

/**
 * Configuration for the graph executor
 */
export interface ExecutorConfig {
  /** Default timeout for nodes without explicit timeout (ms) */
  defaultNodeTimeout?: number;
  /** Global execution timeout (ms) */
  globalTimeout?: number;
  /** Whether to checkpoint after each node (default: true) */
  checkpointAfterNode?: boolean;
  /** Maximum number of nodes to execute (circuit breaker) */
  maxNodeExecutions?: number;
  /** Custom state merger function */
  stateMerger?: <S>(current: S, update: Partial<S>) => S;
  /** Whether to validate graph before execution */
  validateBeforeExecution?: boolean;
}

/**
 * Default executor configuration
 */
const defaultExecutorConfig: ExecutorConfig = {
  defaultNodeTimeout: 30000, // 30 seconds
  globalTimeout: 300000, // 5 minutes
  checkpointAfterNode: true,
  maxNodeExecutions: 100,
  validateBeforeExecution: true,
};

/**
 * Error thrown when execution times out
 */
export class ExecutionTimeoutError extends Error {
  constructor(
    message: string,
    public readonly nodeId: string,
    public readonly timeoutMs: number
  ) {
    super(message);
    this.name = 'ExecutionTimeoutError';
  }
}

/**
 * Error thrown when max node executions is exceeded
 */
export class MaxExecutionsError extends Error {
  constructor(
    message: string,
    public readonly maxExecutions: number,
    public readonly executionPath: string[]
  ) {
    super(message);
    this.name = 'MaxExecutionsError';
  }
}

/**
 * Graph executor for running workflow graphs
 *
 * @example
 * ```typescript
 * const graph = createGraph('support')
 *   .node('classify', classifyIntent)
 *   .node('respond', generateResponse)
 *   .edge('classify', 'respond')
 *   .start('classify')
 *   .end('respond')
 *   .build();
 *
 * const executor = new GraphExecutor(graph, checkpointer);
 * const result = await executor.execute(initialState, context);
 * ```
 */
export class GraphExecutor<S = ConversationState> {
  private readonly graph: GraphDefinition<S>;
  private readonly checkpointer: Checkpointer<S> | null;
  private readonly config: ExecutorConfig;

  constructor(
    graph: GraphDefinition<S>,
    checkpointer: Checkpointer<S> | null = null,
    config: Partial<ExecutorConfig> = {}
  ) {
    this.graph = graph;
    this.checkpointer = checkpointer;
    this.config = { ...defaultExecutorConfig, ...config };
  }

  /**
   * Execute the graph from entry node or resume point
   * Uses topological ordering to handle diamond dependency patterns
   */
  async execute(
    initialState: S,
    context: NodeContext,
    resumeFrom?: string
  ): Promise<ExecutionResult<S>> {
    const startTime = performance.now();
    const executionPath: string[] = [];
    const checkpointIds: string[] = [];
    let currentState = initialState;
    const executedNodes = new Set<string>();
    const takenEdges = new Set<string>();

    // Handle resume: load checkpoint and prepare to continue from next node
    if (resumeFrom) {
      const checkpoint = this.checkpointer ? await this.checkpointer.load((initialState as any).conversationId) : null;
      if (checkpoint) {
        executionPath.push(...checkpoint.executionPath);
        currentState = checkpoint.state;
        for (const nodeId of checkpoint.executionPath) {
          executedNodes.add(nodeId);
        }
      }

      // Activate outgoing edges from the resume node so successors can execute
      activateOutgoingEdges(resumeFrom, this.graph.edges, currentState, takenEdges);

      // Check if resumeFrom is an end node
      if (this.graph.endNodes.includes(resumeFrom)) {
        return this.createResult(
          currentState,
          executionPath,
          checkpointIds,
          startTime,
          'completed',
          undefined,
          resumeFrom
        );
      }
    }

    // Build topological order starting from entry node (or use resume point for edge evaluation)
    const startNode = this.graph.entryNode;
    const topoOrder = buildTopologicalOrder(this.graph, startNode);

    // Set up global timeout
    const globalTimeoutMs = this.config.globalTimeout!;
    let globalTimeoutId: ReturnType<typeof setTimeout> | null = null;
    let timedOut = false;

    if (globalTimeoutMs > 0) {
      globalTimeoutId = setTimeout(() => {
        timedOut = true;
      }, globalTimeoutMs);
    }

    try {
      let executionCount = 0;

      for (const currentNodeId of topoOrder) {
        // Skip already executed nodes (from resume)
        if (executedNodes.has(currentNodeId)) {
          continue;
        }

        // Check for abort
        if (context.signal?.aborted) {
          return this.createResult(
            currentState,
            executionPath,
            checkpointIds,
            startTime,
            'aborted'
          );
        }

        // Check for timeout
        if (timedOut) {
          return this.createResult(
            currentState,
            executionPath,
            checkpointIds,
            startTime,
            'timeout',
            {
              message: `Global timeout exceeded (${globalTimeoutMs}ms)`,
              nodeId: currentNodeId,
            }
          );
        }

        // Circuit breaker
        executionCount++;
        if (executionCount > this.config.maxNodeExecutions!) {
          throw new MaxExecutionsError(
            `Max node executions exceeded (${this.config.maxNodeExecutions})`,
            this.config.maxNodeExecutions!,
            executionPath
          );
        }

        // Check if this node is reachable based on edge conditions and taken edges
        if (!canExecuteNode(currentNodeId, this.graph.edges, executedNodes, takenEdges, currentState)) {
          continue;
        }

        // Get current node
        const node = this.graph.nodes.get(currentNodeId);
        if (!node) {
          throw new Error(`Node "${currentNodeId}" not found in graph`);
        }

        // Execute the node
        try {
          currentState = await this.executeNode(node, currentState, context);
          executionPath.push(currentNodeId);
          executedNodes.add(currentNodeId);

          // Activate outgoing edges based on state (for conditional routing and diamond patterns)
          activateOutgoingEdges(currentNodeId, this.graph.edges, currentState, takenEdges);
        } catch (error) {
          const err = error as Error;

          // Check if this is a timeout error
          if (err instanceof ExecutionTimeoutError) {
            return this.createResult(
              currentState,
              executionPath,
              checkpointIds,
              startTime,
              'timeout',
              {
                message: err.message,
                nodeId: err.nodeId,
              }
            );
          }

          const errorInfo: { message: string; nodeId: string; stack?: string } = {
            message: err.message,
            nodeId: currentNodeId,
          };
          if (err.stack !== undefined) {
            errorInfo.stack = err.stack;
          }
          return this.createResult(
            currentState,
            executionPath,
            checkpointIds,
            startTime,
            'error',
            errorInfo
          );
        }

        // Checkpoint if enabled
        if (this.config.checkpointAfterNode && this.checkpointer) {
          try {
            const checkpoint = await this.createCheckpoint(
              currentState,
              currentNodeId,
              executionPath
            );
            if (checkpoint) {
              checkpointIds.push(checkpoint.id);
            }
          } catch (error) {
            // Log but don't fail on checkpoint errors
            context.logger.warn('Failed to create checkpoint', {
              error: (error as Error).message,
              nodeId: currentNodeId,
            });
          }
        }

        // Check if we've reached an end node
        if (this.graph.endNodes.includes(currentNodeId)) {
          return this.createResult(
            currentState,
            executionPath,
            checkpointIds,
            startTime,
            'completed',
            undefined,
            currentNodeId
          );
        }
      }

      // If we've processed all nodes but didn't reach an end node
      const lastExecuted = executionPath[executionPath.length - 1];
      if (lastExecuted && !this.graph.endNodes.includes(lastExecuted)) {
        // Check if there are outgoing edges that didn't match
        const outgoingEdges = this.graph.edges.filter(e => e.from === lastExecuted);
        if (outgoingEdges.length > 0) {
          throw new Error(`No matching edge from node "${lastExecuted}": no conditions matched`);
        }
      }

      return this.createResult(
        currentState,
        executionPath,
        checkpointIds,
        startTime,
        'completed',
        undefined,
        lastExecuted
      );
    } finally {
      if (globalTimeoutId) {
        clearTimeout(globalTimeoutId);
      }
    }
  }

  /**
   * Execute a single step and return the updated state
   */
  async step(state: S, context: NodeContext): Promise<S> {
    // Get the current node from state
    const currentNodeId = (state as any).currentNode;
    if (!currentNodeId) {
      throw new Error('State must have a currentNode property for step execution');
    }

    const node = this.graph.nodes.get(currentNodeId);
    if (!node) {
      throw new Error(`Node "${currentNodeId}" not found in graph`);
    }

    return this.executeNode(node, state, context);
  }

  /**
   * Execute a single node with retry and timeout handling
   */
  private async executeNode(
    node: GraphNode<S>,
    state: S,
    context: NodeContext
  ): Promise<S> {
    const nodeContext = createChildContext(context, node.id);
    const timeoutMs = node.timeout ?? this.config.defaultNodeTimeout!;

    // Create execution function
    const executeFn = async (): Promise<Partial<S>> => {
      // Wrap with timeout
      return Promise.race([
        node.execute(state, nodeContext),
        this.createTimeoutPromise(node.id, timeoutMs),
      ]);
    };

    // Execute with retry if policy is defined
    let updates: Partial<S>;

    if (node.retryPolicy) {
      updates = await executeWithRetry(
        executeFn,
        node.retryPolicy,
        (info) => {
          nodeContext.logger.warn(`Retry attempt ${info.attempt}/${info.maxAttempts}`, {
            error: info.error.message,
            delayMs: info.delayMs,
          });
        }
      );
    } else {
      updates = await executeFn();
    }

    // Merge updates into state
    return this.mergeState(state, updates);
  }

  /**
   * Create a checkpoint for current state
   */
  private async createCheckpoint(
    state: S,
    nodeId: string,
    executionPath: string[]
  ): Promise<Checkpoint<S> | null> {
    if (!this.checkpointer) return null;

    const conversationId = (state as any).conversationId;
    if (!conversationId) {
      throw new Error('State must have conversationId for checkpointing');
    }

    return this.checkpointer.save({
      conversationId,
      nodeId,
      state,
      executionPath: [...executionPath],
    });
  }

  /**
   * Merge state updates into current state
   */
  private mergeState(current: S, updates: Partial<S>): S {
    if (this.config.stateMerger) {
      return this.config.stateMerger(current, updates);
    }

    // Default shallow merge
    return { ...current, ...updates };
  }

  /**
   * Create a timeout promise that rejects after specified duration
   */
  private createTimeoutPromise(nodeId: string, timeoutMs: number): Promise<never> {
    return new Promise((_, reject) => {
      setTimeout(() => {
        reject(new ExecutionTimeoutError(
          `Node "${nodeId}" timed out after ${timeoutMs}ms`,
          nodeId,
          timeoutMs
        ));
      }, timeoutMs);
    });
  }

  /**
   * Create execution result object
   */
  private createResult(
    finalState: S,
    executionPath: string[],
    checkpoints: string[],
    startTime: number,
    status: ExecutionResult<S>['status'],
    error?: ExecutionResult<S>['error'],
    endNode?: string
  ): ExecutionResult<S> {
    // Use performance.now() for sub-millisecond precision
    // Round up to ensure non-zero duration is at least 1ms
    const rawDuration = performance.now() - startTime;
    const duration = rawDuration > 0 ? Math.max(1, Math.ceil(rawDuration)) : 0;

    return {
      finalState,
      executionPath,
      checkpoints,
      duration,
      status,
      ...(error !== undefined && { error }),
      ...(endNode !== undefined && { endNode }),
    };
  }

  /**
   * Get the graph definition
   */
  getGraph(): GraphDefinition<S> {
    return this.graph;
  }

  /**
   * Get the checkpointer
   */
  getCheckpointer(): Checkpointer<S> | null {
    return this.checkpointer;
  }
}

/**
 * Create a graph executor with configuration
 */
export function createExecutor<S = ConversationState>(
  graph: GraphDefinition<S>,
  checkpointer?: Checkpointer<S>,
  config?: Partial<ExecutorConfig>
): GraphExecutor<S> {
  return new GraphExecutor(graph, checkpointer ?? null, config);
}

/**
 * Execute a graph once and return the result
 */
export async function executeGraph<S = ConversationState>(
  graph: GraphDefinition<S>,
  initialState: S,
  context: NodeContext,
  options?: {
    checkpointer?: Checkpointer<S>;
    config?: Partial<ExecutorConfig>;
    resumeFrom?: string;
  }
): Promise<ExecutionResult<S>> {
  const executor = createExecutor(
    graph,
    options?.checkpointer,
    options?.config
  );
  return executor.execute(initialState, context, options?.resumeFrom);
}
