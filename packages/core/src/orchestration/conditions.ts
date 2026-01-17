/**
 * T095: Edge condition evaluator
 *
 * Provides logic for evaluating edge conditions to determine
 * the next node to execute in the graph workflow.
 */

import type { ConversationState } from '../types/state.js';
import type { GraphEdge } from './edge.js';

/**
 * Result of edge evaluation
 */
export interface EdgeEvaluationResult<S = ConversationState> {
  /** ID of the next node, or null if no matching edge */
  nextNode: string | null;
  /** The edge that was selected */
  selectedEdge: GraphEdge<S> | null;
  /** All edges that matched their conditions */
  matchingEdges: GraphEdge<S>[];
  /** Whether evaluation was successful */
  success: boolean;
  /** Error message if evaluation failed */
  error?: string;
}

/**
 * Options for edge evaluation
 */
export interface EvaluationOptions {
  /** Throw error if no matching edge (default: false) */
  throwOnNoMatch?: boolean;
  /** Throw error if multiple edges match with same priority (default: false) */
  throwOnAmbiguous?: boolean;
  /** Default node to return if no edge matches */
  defaultNode?: string;
}

/**
 * Evaluate edges from a node and determine the next node
 *
 * Selection rules:
 * 1. Filter to edges from the current node
 * 2. Evaluate each edge's condition (if no condition, always matches)
 * 3. Select the matching edge with highest priority
 * 4. If multiple edges have same priority, select first one
 *
 * @example
 * ```typescript
 * const edges = [
 *   { from: 'classify', to: 'question', condition: s => s.intent === 'question', priority: 10 },
 *   { from: 'classify', to: 'greeting', condition: s => s.intent === 'greeting', priority: 5 },
 *   { from: 'classify', to: 'fallback', priority: 0 }, // Default fallback
 * ];
 *
 * const nextNode = evaluateEdges(edges, state, 'classify');
 * // Returns 'question' if intent is 'question'
 * ```
 */
export function evaluateEdges<S = ConversationState>(
  edges: GraphEdge<S>[],
  state: S,
  currentNode: string
): string | null {
  const result = evaluateEdgesWithDetails(edges, state, currentNode);
  return result.nextNode;
}

/**
 * Evaluate edges with detailed result information
 */
export function evaluateEdgesWithDetails<S = ConversationState>(
  edges: GraphEdge<S>[],
  state: S,
  currentNode: string,
  options: EvaluationOptions = {}
): EdgeEvaluationResult<S> {
  const { throwOnNoMatch = false, throwOnAmbiguous = false, defaultNode } = options;

  // Filter to edges from current node
  const outgoingEdges = edges.filter((edge) => edge.from === currentNode);

  if (outgoingEdges.length === 0) {
    if (throwOnNoMatch && !defaultNode) {
      throw new Error(`No edges found from node "${currentNode}"`);
    }
    return {
      nextNode: defaultNode ?? null,
      selectedEdge: null,
      matchingEdges: [],
      success: defaultNode != null,
      error: `No edges from node "${currentNode}"`,
    };
  }

  // Evaluate conditions and collect matching edges
  const matchingEdges: GraphEdge<S>[] = [];

  for (const edge of outgoingEdges) {
    try {
      // No condition means always match
      if (!edge.condition || edge.condition(state)) {
        matchingEdges.push(edge);
      }
    } catch (error) {
      // Log condition evaluation errors but don't fail
      console.warn(
        `Error evaluating condition for edge ${edge.from} -> ${edge.to}:`,
        error
      );
    }
  }

  if (matchingEdges.length === 0) {
    if (throwOnNoMatch && !defaultNode) {
      throw new Error(
        `No matching edges from node "${currentNode}" for current state`
      );
    }
    return {
      nextNode: defaultNode ?? null,
      selectedEdge: null,
      matchingEdges: [],
      success: defaultNode != null,
      error: `No matching edges from node "${currentNode}"`,
    };
  }

  // Sort by priority (highest first)
  const sortedEdges = [...matchingEdges].sort(
    (a, b) => (b.priority ?? 0) - (a.priority ?? 0)
  );

  // Select the first edge with highest priority
  const selectedEdge = sortedEdges[0];
  if (!selectedEdge) {
    return {
      nextNode: null,
      selectedEdge: null,
      matchingEdges,
      success: false,
      error: `No edges found after sorting from node "${currentNode}"`,
    };
  }

  // Check for ambiguous matches (multiple edges with same highest priority)
  const highestPriority = selectedEdge.priority ?? 0;
  const topPriorityEdges = sortedEdges.filter(
    (e) => (e.priority ?? 0) === highestPriority
  );

  if (throwOnAmbiguous && topPriorityEdges.length > 1) {
    const targets = topPriorityEdges.map((e) => e.to).join(', ');
    throw new Error(
      `Ambiguous edge selection from "${currentNode}": multiple edges with priority ${highestPriority} to [${targets}]`
    );
  }

  return {
    nextNode: selectedEdge.to,
    selectedEdge,
    matchingEdges,
    success: true,
  };
}

/**
 * Find all possible next nodes from current node (ignoring conditions)
 */
export function getPossibleNextNodes<S = ConversationState>(
  edges: GraphEdge<S>[],
  currentNode: string
): string[] {
  return edges
    .filter((edge) => edge.from === currentNode)
    .map((edge) => edge.to);
}

/**
 * Check if there's any path from one node to another
 */
export function hasPathBetween<S = ConversationState>(
  edges: GraphEdge<S>[],
  fromNode: string,
  toNode: string
): boolean {
  const visited = new Set<string>();
  const queue = [fromNode];

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current === toNode) return true;
    if (visited.has(current)) continue;
    visited.add(current);

    const nextNodes = getPossibleNextNodes(edges, current);
    for (const next of nextNodes) {
      if (!visited.has(next)) {
        queue.push(next);
      }
    }
  }

  return false;
}

/**
 * Create a condition evaluator with cached state access
 */
export function createConditionEvaluator<S = ConversationState>(
  state: S
): (edge: GraphEdge<S>) => boolean {
  return (edge: GraphEdge<S>): boolean => {
    if (!edge.condition) return true;
    try {
      return edge.condition(state);
    } catch {
      return false;
    }
  };
}

/**
 * Evaluate multiple edges in parallel and return all matching ones
 */
export async function evaluateEdgesAsync<S = ConversationState>(
  edges: GraphEdge<S>[],
  state: S,
  currentNode: string
): Promise<EdgeEvaluationResult<S>> {
  // Filter to outgoing edges
  const outgoingEdges = edges.filter((edge) => edge.from === currentNode);

  if (outgoingEdges.length === 0) {
    return {
      nextNode: null,
      selectedEdge: null,
      matchingEdges: [],
      success: false,
      error: `No edges from node "${currentNode}"`,
    };
  }

  // Evaluate conditions in parallel
  const results = await Promise.all(
    outgoingEdges.map(async (edge) => {
      try {
        const matches = !edge.condition || edge.condition(state);
        return { edge, matches };
      } catch {
        return { edge, matches: false };
      }
    })
  );

  const matchingEdges = results
    .filter((r) => r.matches)
    .map((r) => r.edge);

  if (matchingEdges.length === 0) {
    return {
      nextNode: null,
      selectedEdge: null,
      matchingEdges: [],
      success: false,
      error: `No matching edges from node "${currentNode}"`,
    };
  }

  // Sort by priority and select highest
  const sortedEdges = [...matchingEdges].sort(
    (a, b) => (b.priority ?? 0) - (a.priority ?? 0)
  );
  const selectedEdge = sortedEdges[0];

  if (!selectedEdge) {
    return {
      nextNode: null,
      selectedEdge: null,
      matchingEdges,
      success: false,
      error: `No edges found after sorting from node "${currentNode}"`,
    };
  }

  return {
    nextNode: selectedEdge.to,
    selectedEdge,
    matchingEdges,
    success: true,
  };
}

// Re-export condition helpers from edge module for convenience
export { conditions, when, always, never, fromNode } from './edge.js';
