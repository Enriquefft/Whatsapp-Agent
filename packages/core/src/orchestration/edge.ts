/**
 * T091: Edge interface and builder
 *
 * Defines the GraphEdge interface and utilities for creating edges
 * that connect nodes in the graph-based workflow orchestration system.
 */

import type { ConversationState } from '../types/state.js';

/**
 * Condition function that determines if an edge should be traversed
 */
export type EdgeCondition<S = ConversationState> = (state: S) => boolean;

/**
 * Graph edge definition connecting two nodes
 */
export interface GraphEdge<S = ConversationState> {
  /** Source node ID */
  from: string;
  /** Target node ID */
  to: string;
  /** Optional condition function - if not provided, edge is always traversable */
  condition?: EdgeCondition<S>;
  /** Priority for edge selection when multiple edges match (higher = more priority) */
  priority?: number;
  /** Human-readable label for the edge */
  label?: string;
  /** Optional edge metadata */
  metadata?: Record<string, unknown>;
}

/**
 * Configuration for defining an edge
 */
export interface EdgeConfig<S = ConversationState> {
  /** Source node ID */
  from: string;
  /** Target node ID */
  to: string;
  /** Optional condition function */
  condition?: EdgeCondition<S>;
  /** Priority for edge selection (higher = more priority, default: 0) */
  priority?: number;
  /** Human-readable label */
  label?: string;
  /** Optional metadata */
  metadata?: Record<string, unknown>;
}

/**
 * Define a graph edge with full configuration
 *
 * @example
 * ```typescript
 * const edge = defineEdge({
 *   from: 'classify',
 *   to: 'retrieve',
 *   condition: (state) => state.data.intent === 'question',
 *   priority: 10,
 *   label: 'Question Intent',
 * });
 * ```
 */
export function defineEdge<S = ConversationState>(
  config: EdgeConfig<S>
): GraphEdge<S> {
  // Validate required fields
  if (!config.from || typeof config.from !== 'string') {
    throw new Error('Edge from is required and must be a string');
  }
  if (!config.to || typeof config.to !== 'string') {
    throw new Error('Edge to is required and must be a string');
  }
  if (config.from === config.to) {
    throw new Error('Edge cannot connect a node to itself');
  }

  // Validate condition if provided
  if (config.condition !== undefined && typeof config.condition !== 'function') {
    throw new Error('Edge condition must be a function');
  }

  // Validate priority if provided
  if (config.priority !== undefined && typeof config.priority !== 'number') {
    throw new Error('Edge priority must be a number');
  }

  return {
    from: config.from,
    to: config.to,
    ...(config.condition !== undefined && { condition: config.condition }),
    priority: config.priority ?? 0,
    ...(config.label !== undefined && { label: config.label }),
    ...(config.metadata !== undefined && { metadata: config.metadata }),
  };
}

/**
 * Simplified edge definition
 *
 * @example
 * ```typescript
 * const edge = createEdge('nodeA', 'nodeB');
 * const conditionalEdge = createEdge('classify', 'greet', s => s.data.intent === 'greeting');
 * ```
 */
export function createEdge<S = ConversationState>(
  from: string,
  to: string,
  condition?: EdgeCondition<S>,
  options?: Partial<Omit<EdgeConfig<S>, 'from' | 'to' | 'condition'>>
): GraphEdge<S> {
  return defineEdge({
    from,
    to,
    ...(condition !== undefined && { condition }),
    ...(options?.priority !== undefined && { priority: options.priority }),
    ...(options?.label !== undefined && { label: options.label }),
    ...(options?.metadata !== undefined && { metadata: options.metadata }),
  });
}

/**
 * Helper that creates an always-true condition
 * Use this for unconditional edges that should always be traversed
 *
 * @example
 * ```typescript
 * const edge = defineEdge({
 *   from: 'retrieve',
 *   to: 'generate',
 *   condition: always(),
 * });
 * ```
 */
export function always(): EdgeCondition<any> {
  return () => true;
}

/**
 * Helper that creates an always-false condition
 * Use this for edges that should never be traversed automatically
 */
export function never(): EdgeCondition<any> {
  return () => false;
}

/**
 * Type guard to check if a value is a valid GraphEdge
 */
export function isGraphEdge<S = ConversationState>(
  value: unknown
): value is GraphEdge<S> {
  if (!value || typeof value !== 'object') return false;
  const edge = value as Record<string, unknown>;
  return (
    typeof edge['from'] === 'string' &&
    typeof edge['to'] === 'string' &&
    (edge['condition'] === undefined || typeof edge['condition'] === 'function')
  );
}

/**
 * Clone an edge with optional overrides
 */
export function cloneEdge<S = ConversationState>(
  edge: GraphEdge<S>,
  overrides?: Partial<EdgeConfig<S>>
): GraphEdge<S> {
  const condition = overrides?.condition ?? edge.condition;
  const label = overrides?.label ?? edge.label;
  const priority = overrides?.priority ?? edge.priority;
  const metadata = { ...edge.metadata, ...overrides?.metadata };
  const hasMetadata = Object.keys(metadata).length > 0;

  return defineEdge({
    from: overrides?.from ?? edge.from,
    to: overrides?.to ?? edge.to,
    ...(condition !== undefined && { condition }),
    ...(priority !== undefined && { priority }),
    ...(label !== undefined && { label }),
    ...(hasMetadata && { metadata }),
  });
}

// =============================================================================
// Built-in Condition Helpers
// =============================================================================

/**
 * Built-in condition helpers for common edge conditions
 */
export const conditions = {
  /**
   * Check if a field equals a specific value
   */
  eq: <S, K extends keyof S>(field: K, value: S[K]): EdgeCondition<S> =>
    (state: S) => state[field] === value,

  /**
   * Check if a field does not equal a specific value
   */
  neq: <S, K extends keyof S>(field: K, value: S[K]): EdgeCondition<S> =>
    (state: S) => state[field] !== value,

  /**
   * Check if a numeric field is greater than a value
   */
  gt: <S>(field: keyof S, value: number): EdgeCondition<S> =>
    (state: S) => (state[field] as number) > value,

  /**
   * Check if a numeric field is greater than or equal to a value
   */
  gte: <S>(field: keyof S, value: number): EdgeCondition<S> =>
    (state: S) => (state[field] as number) >= value,

  /**
   * Check if a numeric field is less than a value
   */
  lt: <S>(field: keyof S, value: number): EdgeCondition<S> =>
    (state: S) => (state[field] as number) < value,

  /**
   * Check if a numeric field is less than or equal to a value
   */
  lte: <S>(field: keyof S, value: number): EdgeCondition<S> =>
    (state: S) => (state[field] as number) <= value,

  /**
   * Check if an array field includes a specific value
   */
  includes: <S>(field: keyof S, value: unknown): EdgeCondition<S> =>
    (state: S) => Array.isArray(state[field]) && (state[field] as unknown[]).includes(value),

  /**
   * Check if a string field matches a regex pattern
   */
  matches: <S>(field: keyof S, pattern: RegExp): EdgeCondition<S> =>
    (state: S) => pattern.test(state[field] as string),

  /**
   * Check if a field is truthy
   */
  truthy: <S>(field: keyof S): EdgeCondition<S> =>
    (state: S) => Boolean(state[field]),

  /**
   * Check if a field is falsy
   */
  falsy: <S>(field: keyof S): EdgeCondition<S> =>
    (state: S) => !state[field],

  /**
   * Check if a field exists (is not null or undefined)
   */
  exists: <S>(field: keyof S): EdgeCondition<S> =>
    (state: S) => state[field] != null,

  /**
   * Combine multiple conditions with AND logic
   */
  and: <S>(...fns: Array<EdgeCondition<S>>): EdgeCondition<S> =>
    (state: S) => fns.every((f) => f(state)),

  /**
   * Combine multiple conditions with OR logic
   */
  or: <S>(...fns: Array<EdgeCondition<S>>): EdgeCondition<S> =>
    (state: S) => fns.some((f) => f(state)),

  /**
   * Negate a condition
   */
  not: <S>(fn: EdgeCondition<S>): EdgeCondition<S> =>
    (state: S) => !fn(state),

  /**
   * Check a nested data field value
   */
  dataEq: <S extends { data: Record<string, unknown> }>(
    field: string,
    value: unknown
  ): EdgeCondition<S> =>
    (state: S) => state.data[field] === value,

  /**
   * Check a nested data field with custom predicate
   */
  data: <S extends { data: Record<string, unknown> }>(
    field: string,
    predicate: (value: unknown) => boolean
  ): EdgeCondition<S> =>
    (state: S) => predicate(state.data[field]),
};

/**
 * Create a condition from a simple predicate function
 */
export function when<S = ConversationState>(
  predicate: (state: S) => boolean
): EdgeCondition<S> {
  return predicate;
}

/**
 * Create a condition that checks the current node
 */
export function fromNode<S extends { currentNode: string }>(
  nodeId: string
): EdgeCondition<S> {
  return (state) => state.currentNode === nodeId;
}
