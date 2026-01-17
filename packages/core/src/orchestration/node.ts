/**
 * T090: Node interface and builder
 *
 * Defines the GraphNode interface and utilities for creating nodes
 * in the graph-based workflow orchestration system.
 */

import type { Agent } from '../types/agent.js';
import type { MemoryProvider } from '../memory/interface.js';
import type { Tool } from '../types/tool.js';
import type { ConversationState } from '../types/state.js';

/**
 * Retry policy configuration for node execution
 */
export interface RetryPolicy {
  /** Maximum number of execution attempts (including the first) */
  maxAttempts: number;
  /** Initial backoff delay in milliseconds */
  backoffMs: number;
  /** Multiplier for exponential backoff (default: 2) */
  backoffMultiplier?: number;
  /** Maximum backoff delay in milliseconds */
  maxBackoffMs?: number;
  /** List of error types/messages that should trigger retry (if set, only these errors are retried) */
  retryableErrors?: string[];
  /** List of error types/messages that should NOT be retried (if set, all other errors are retried) */
  nonRetryableErrors?: string[];
}

/**
 * Logger interface for node execution
 */
export interface Logger {
  debug(message: string, meta?: Record<string, unknown>): void;
  info(message: string, meta?: Record<string, unknown>): void;
  warn(message: string, meta?: Record<string, unknown>): void;
  error(message: string, meta?: Record<string, unknown>): void;
}

/**
 * Conversation reference passed to node execution
 */
export interface ConversationRef {
  id: string;
  tenantId?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Context provided to node execute functions
 */
export interface NodeContext {
  /** The agent instance */
  agent: Agent;
  /** Current conversation reference */
  conversation: ConversationRef;
  /** Available tools for this node */
  tools: Tool[];
  /** Memory provider for state persistence */
  memory: MemoryProvider;
  /** Logger for structured logging */
  logger: Logger;
  /** Abort signal for cancellation */
  signal?: AbortSignal;
  /** Additional context metadata */
  metadata?: Record<string, unknown>;
}

/**
 * Function signature for node execution
 */
export type NodeExecuteFunction<S = ConversationState> = (
  state: S,
  context: NodeContext
) => Promise<Partial<S>>;

/**
 * Graph node definition
 */
export interface GraphNode<S = ConversationState> {
  /** Unique identifier for the node */
  id: string;
  /** Human-readable name */
  name: string;
  /** Node execution function */
  execute: NodeExecuteFunction<S>;
  /** Optional retry policy for failures */
  retryPolicy?: RetryPolicy;
  /** Optional timeout in milliseconds */
  timeout?: number;
  /** Optional node metadata */
  metadata?: Record<string, unknown>;
}

/**
 * Configuration for defining a node
 */
export interface NodeConfig<S = ConversationState> {
  /** Unique identifier for the node */
  id: string;
  /** Human-readable name */
  name: string;
  /** Node execution function */
  execute: NodeExecuteFunction<S>;
  /** Optional retry policy */
  retryPolicy?: RetryPolicy;
  /** Optional timeout in milliseconds */
  timeout?: number;
  /** Optional metadata */
  metadata?: Record<string, unknown>;
}

/**
 * Define a graph node with full configuration
 *
 * @example
 * ```typescript
 * const classifyNode = defineNode({
 *   id: 'classify',
 *   name: 'Classify Intent',
 *   execute: async (state, context) => {
 *     const intent = await classifyIntent(state.messages);
 *     return { data: { ...state.data, intent } };
 *   },
 *   retryPolicy: { maxAttempts: 3, backoffMs: 100 },
 *   timeout: 5000,
 * });
 * ```
 */
export function defineNode<S = ConversationState>(
  config: NodeConfig<S>
): GraphNode<S> {
  // Validate required fields
  if (!config.id || typeof config.id !== 'string') {
    throw new Error('Node id is required and must be a string');
  }
  if (!config.name || typeof config.name !== 'string') {
    throw new Error('Node name is required and must be a string');
  }
  if (!config.execute || typeof config.execute !== 'function') {
    throw new Error('Node execute function is required');
  }

  // Validate retry policy if provided
  if (config.retryPolicy) {
    if (config.retryPolicy.maxAttempts < 1) {
      throw new Error('Retry policy maxAttempts must be at least 1');
    }
    if (config.retryPolicy.backoffMs < 0) {
      throw new Error('Retry policy backoffMs must be non-negative');
    }
  }

  // Validate timeout if provided
  if (config.timeout !== undefined && config.timeout <= 0) {
    throw new Error('Node timeout must be positive');
  }

  return {
    id: config.id,
    name: config.name,
    execute: config.execute,
    ...(config.retryPolicy !== undefined && { retryPolicy: config.retryPolicy }),
    ...(config.timeout !== undefined && { timeout: config.timeout }),
    ...(config.metadata !== undefined && { metadata: config.metadata }),
  };
}

/**
 * Simplified node definition with just id and execute function
 *
 * @example
 * ```typescript
 * const node = createNode('greet', async (state) => ({
 *   messages: [...state.messages, { role: 'assistant', content: 'Hello!' }]
 * }));
 * ```
 */
export function createNode<S = ConversationState>(
  id: string,
  execute: NodeExecuteFunction<S>,
  options?: Partial<Omit<NodeConfig<S>, 'id' | 'execute'>>
): GraphNode<S> {
  return defineNode({
    id,
    name: options?.name ?? id,
    execute,
    ...(options?.retryPolicy !== undefined && { retryPolicy: options.retryPolicy }),
    ...(options?.timeout !== undefined && { timeout: options.timeout }),
    ...(options?.metadata !== undefined && { metadata: options.metadata }),
  });
}

/**
 * Default retry policy with sensible defaults
 */
export const defaultRetryPolicy: RetryPolicy = {
  maxAttempts: 3,
  backoffMs: 100,
  backoffMultiplier: 2,
  maxBackoffMs: 5000,
};

/**
 * Create a retry policy with custom configuration
 */
export function createRetryPolicy(
  config: Partial<RetryPolicy>
): RetryPolicy {
  return {
    ...defaultRetryPolicy,
    ...config,
  };
}

/**
 * No-op node that passes state through unchanged
 * Useful for placeholder or testing purposes
 */
export function createPassthroughNode<S = ConversationState>(
  id: string,
  name?: string
): GraphNode<S> {
  return defineNode({
    id,
    name: name ?? `Passthrough: ${id}`,
    execute: async (state) => state,
  });
}

/**
 * Delay node that waits for specified duration
 * Useful for rate limiting or timing control
 */
export function createDelayNode<S = ConversationState>(
  id: string,
  delayMs: number,
  options?: { name?: string }
): GraphNode<S> {
  return defineNode({
    id,
    name: options?.name ?? `Delay: ${delayMs}ms`,
    execute: async (state, context) => {
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(resolve, delayMs);

        // Handle cancellation
        if (context.signal) {
          context.signal.addEventListener('abort', () => {
            clearTimeout(timer);
            reject(new Error('Node execution aborted'));
          });
        }
      });
      return state;
    },
  });
}

/**
 * Type guard to check if a value is a valid GraphNode
 */
export function isGraphNode<S = ConversationState>(
  value: unknown
): value is GraphNode<S> {
  if (!value || typeof value !== 'object') return false;
  const node = value as Record<string, unknown>;
  return (
    typeof node['id'] === 'string' &&
    typeof node['name'] === 'string' &&
    typeof node['execute'] === 'function'
  );
}

/**
 * Clone a node with optional overrides
 */
export function cloneNode<S = ConversationState>(
  node: GraphNode<S>,
  overrides?: Partial<NodeConfig<S>>
): GraphNode<S> {
  const retryPolicy = overrides?.retryPolicy ?? node.retryPolicy;
  const timeout = overrides?.timeout ?? node.timeout;
  const metadata = { ...node.metadata, ...overrides?.metadata };
  const hasMetadata = Object.keys(metadata).length > 0;

  return defineNode({
    id: overrides?.id ?? node.id,
    name: overrides?.name ?? node.name,
    execute: overrides?.execute ?? node.execute,
    ...(retryPolicy !== undefined && { retryPolicy }),
    ...(timeout !== undefined && { timeout }),
    ...(hasMetadata && { metadata }),
  });
}
