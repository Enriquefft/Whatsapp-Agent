/**
 * T093: Graph validation
 *
 * Provides comprehensive validation for graph definitions including:
 * - Cycle detection (DAG requirement)
 * - Edge target validation
 * - Entry/end node validation
 * - Reachability analysis
 * - Orphan node detection
 */

import type { ConversationState } from '../types/state.js';
import type { GraphDefinition } from './graph.js';
import { getOutgoingEdges, getIncomingEdges } from './graph.js';

/**
 * Validation error types
 */
export type ValidationErrorType =
  | 'CYCLE_DETECTED'
  | 'MISSING_ENTRY_NODE'
  | 'MISSING_END_NODE'
  | 'UNREACHABLE_NODE'
  | 'ORPHAN_NODE'
  | 'INVALID_EDGE_SOURCE'
  | 'INVALID_EDGE_TARGET'
  | 'NO_NODES'
  | 'NO_PATH_TO_END'
  | 'SELF_LOOP'
  | 'DUPLICATE_EDGE';

/**
 * Validation error with detailed information
 */
export interface ValidationError {
  /** Error type identifier */
  type: ValidationErrorType;
  /** Human-readable error message */
  message: string;
  /** Related node IDs */
  nodeIds?: string[];
  /** Related edge details */
  edge?: { from: string; to: string };
  /** Path where issue was found (for cycles) */
  path?: string[];
}

/**
 * Result of graph validation
 */
export interface ValidationResult {
  /** Whether the graph is valid */
  valid: boolean;
  /** List of validation errors */
  errors: ValidationError[];
  /** List of validation warnings (non-blocking issues) */
  warnings: ValidationError[];
  /** Statistics about the graph */
  stats?: GraphStats;
}

/**
 * Statistics about a validated graph
 */
export interface GraphStats {
  /** Total number of nodes */
  nodeCount: number;
  /** Total number of edges */
  edgeCount: number;
  /** Number of end nodes */
  endNodeCount: number;
  /** Maximum path depth from entry to any end */
  maxDepth: number;
  /** Number of conditional edges */
  conditionalEdgeCount: number;
}

/**
 * Validate a graph definition for correctness
 *
 * @example
 * ```typescript
 * const graph = createGraph('test')
 *   .node('a', async (s) => s)
 *   .node('b', async (s) => s)
 *   .edge('a', 'b')
 *   .start('a')
 *   .end('b')
 *   .build();
 *
 * const result = validateGraph(graph);
 * if (!result.valid) {
 *   console.error('Graph validation failed:', result.errors);
 * }
 * ```
 */
export function validateGraph<S extends ConversationState = ConversationState>(
  graph: GraphDefinition<S>
): ValidationResult {
  const errors: ValidationError[] = [];
  const warnings: ValidationError[] = [];

  // Check for empty graph
  if (graph.nodes.size === 0) {
    errors.push({
      type: 'NO_NODES',
      message: 'Graph must have at least one node',
    });
    return { valid: false, errors, warnings };
  }

  // Validate entry node exists
  if (!graph.nodes.has(graph.entryNode)) {
    errors.push({
      type: 'MISSING_ENTRY_NODE',
      message: `Entry node "${graph.entryNode}" does not exist in the graph`,
      nodeIds: [graph.entryNode],
    });
  }

  // Validate end nodes exist
  if (graph.endNodes.length === 0) {
    errors.push({
      type: 'MISSING_END_NODE',
      message: 'Graph must have at least one end node',
    });
  } else {
    for (const endNode of graph.endNodes) {
      if (!graph.nodes.has(endNode)) {
        errors.push({
          type: 'MISSING_END_NODE',
          message: `End node "${endNode}" does not exist in the graph`,
          nodeIds: [endNode],
        });
      }
    }
  }

  // Validate all edge endpoints
  for (const edge of graph.edges) {
    // Check for self-loops
    if (edge.from === edge.to) {
      errors.push({
        type: 'SELF_LOOP',
        message: `Edge creates a self-loop on node "${edge.from}"`,
        edge: { from: edge.from, to: edge.to },
        nodeIds: [edge.from],
      });
    }

    if (!graph.nodes.has(edge.from)) {
      errors.push({
        type: 'INVALID_EDGE_SOURCE',
        message: `Edge source node "${edge.from}" does not exist`,
        edge: { from: edge.from, to: edge.to },
        nodeIds: [edge.from],
      });
    }
    if (!graph.nodes.has(edge.to)) {
      errors.push({
        type: 'INVALID_EDGE_TARGET',
        message: `Edge target node "${edge.to}" does not exist`,
        edge: { from: edge.from, to: edge.to },
        nodeIds: [edge.to],
      });
    }
  }

  // Check for duplicate edges
  const edgeSet = new Set<string>();
  for (const edge of graph.edges) {
    const key = `${edge.from}->${edge.to}`;
    if (edgeSet.has(key)) {
      warnings.push({
        type: 'DUPLICATE_EDGE',
        message: `Duplicate edge from "${edge.from}" to "${edge.to}"`,
        edge: { from: edge.from, to: edge.to },
      });
    }
    edgeSet.add(key);
  }

  // Detect cycles using DFS
  const cycleResult = detectCycles(graph);
  if (cycleResult.hasCycle) {
    const error: ValidationError = {
      type: 'CYCLE_DETECTED',
      message: `Cycle detected in graph: ${cycleResult.cyclePath!.join(' -> ')}`,
    };
    if (cycleResult.cyclePath !== undefined) {
      error.path = cycleResult.cyclePath;
    }
    errors.push(error);
  }

  // Check for unreachable nodes (from entry)
  const reachableFromEntry = getReachableNodes(graph, graph.entryNode);
  for (const nodeId of graph.nodes.keys()) {
    if (!reachableFromEntry.has(nodeId)) {
      warnings.push({
        type: 'UNREACHABLE_NODE',
        message: `Node "${nodeId}" is not reachable from entry node`,
        nodeIds: [nodeId],
      });
    }
  }

  // Check for orphan nodes (no incoming or outgoing edges, except entry/end)
  for (const nodeId of graph.nodes.keys()) {
    const incoming = getIncomingEdges(graph, nodeId);
    const outgoing = getOutgoingEdges(graph, nodeId);

    const isEntry = nodeId === graph.entryNode;
    const isEnd = graph.endNodes.includes(nodeId);

    if (incoming.length === 0 && outgoing.length === 0) {
      if (!isEntry && !isEnd) {
        warnings.push({
          type: 'ORPHAN_NODE',
          message: `Node "${nodeId}" has no connections`,
          nodeIds: [nodeId],
        });
      }
    }
  }

  // Check paths to end nodes
  for (const endNode of graph.endNodes) {
    if (!reachableFromEntry.has(endNode)) {
      errors.push({
        type: 'NO_PATH_TO_END',
        message: `No path from entry node to end node "${endNode}"`,
        nodeIds: [graph.entryNode, endNode],
      });
    }
  }

  // Calculate stats if valid
  const result: ValidationResult = {
    valid: errors.length === 0,
    errors,
    warnings,
  };

  if (errors.length === 0) {
    result.stats = calculateGraphStats(graph);
  }

  return result;
}

/**
 * Detect cycles in the graph using DFS
 */
function detectCycles<S extends ConversationState>(
  graph: GraphDefinition<S>
): { hasCycle: boolean; cyclePath?: string[] } {
  const WHITE = 0; // Not visited
  const GRAY = 1; // Being visited (in current path)
  const BLACK = 2; // Fully visited

  const color = new Map<string, number>();
  const parent = new Map<string, string | null>();

  // Initialize all nodes as not visited
  for (const nodeId of graph.nodes.keys()) {
    color.set(nodeId, WHITE);
  }

  function dfs(nodeId: string): string[] | null {
    color.set(nodeId, GRAY);

    const outgoing = getOutgoingEdges(graph, nodeId);
    for (const edge of outgoing) {
      const targetColor = color.get(edge.to);

      if (targetColor === GRAY) {
        // Found a back edge - cycle detected
        // Reconstruct the cycle path
        const cyclePath: string[] = [edge.to, nodeId];
        let current = nodeId;
        while (parent.get(current) && parent.get(current) !== edge.to) {
          current = parent.get(current)!;
          cyclePath.push(current);
        }
        cyclePath.push(edge.to);
        return cyclePath.reverse();
      }

      if (targetColor === WHITE) {
        parent.set(edge.to, nodeId);
        const result = dfs(edge.to);
        if (result) return result;
      }
    }

    color.set(nodeId, BLACK);
    return null;
  }

  // Start DFS from all nodes to handle disconnected components
  for (const nodeId of graph.nodes.keys()) {
    if (color.get(nodeId) === WHITE) {
      const result = dfs(nodeId);
      if (result) {
        return { hasCycle: true, cyclePath: result };
      }
    }
  }

  return { hasCycle: false };
}

/**
 * Get all nodes reachable from a starting node using BFS
 */
function getReachableNodes<S extends ConversationState>(
  graph: GraphDefinition<S>,
  startNode: string
): Set<string> {
  const reachable = new Set<string>();
  const queue = [startNode];

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (reachable.has(current)) continue;
    reachable.add(current);

    const outgoing = getOutgoingEdges(graph, current);
    for (const edge of outgoing) {
      if (!reachable.has(edge.to)) {
        queue.push(edge.to);
      }
    }
  }

  return reachable;
}

/**
 * Calculate statistics about the graph
 */
function calculateGraphStats<S extends ConversationState>(graph: GraphDefinition<S>): GraphStats {
  const conditionalEdgeCount = graph.edges.filter(
    (e) => e.condition !== undefined
  ).length;

  // Calculate max depth using BFS with depth tracking
  let maxDepth = 0;
  const depths = new Map<string, number>();
  const queue: Array<{ nodeId: string; depth: number }> = [
    { nodeId: graph.entryNode, depth: 0 },
  ];

  while (queue.length > 0) {
    const { nodeId, depth } = queue.shift()!;

    if (depths.has(nodeId) && depths.get(nodeId)! >= depth) {
      continue;
    }

    depths.set(nodeId, depth);
    maxDepth = Math.max(maxDepth, depth);

    const outgoing = getOutgoingEdges(graph, nodeId);
    for (const edge of outgoing) {
      queue.push({ nodeId: edge.to, depth: depth + 1 });
    }
  }

  return {
    nodeCount: graph.nodes.size,
    edgeCount: graph.edges.length,
    endNodeCount: graph.endNodes.length,
    maxDepth,
    conditionalEdgeCount,
  };
}

/**
 * Quick validation that only checks for critical errors
 * (faster than full validation, good for runtime checks)
 */
export function quickValidate<S extends ConversationState>(
  graph: GraphDefinition<S>
): { valid: boolean; error?: string } {
  // Check entry node
  if (!graph.nodes.has(graph.entryNode)) {
    return { valid: false, error: `Entry node "${graph.entryNode}" not found` };
  }

  // Check at least one end node
  if (graph.endNodes.length === 0) {
    return { valid: false, error: 'No end nodes defined' };
  }

  // Quick cycle check using iterative DFS
  const visited = new Set<string>();
  const inPath = new Set<string>();
  const stack = [graph.entryNode];

  while (stack.length > 0) {
    const nodeId = stack[stack.length - 1];
    if (!nodeId) {
      stack.pop();
      continue;
    }

    if (inPath.has(nodeId)) {
      // We're backtracking
      inPath.delete(nodeId);
      stack.pop();
      continue;
    }

    if (visited.has(nodeId)) {
      stack.pop();
      continue;
    }

    visited.add(nodeId);
    inPath.add(nodeId);

    const outgoing = getOutgoingEdges(graph, nodeId);
    for (const edge of outgoing) {
      if (inPath.has(edge.to)) {
        return { valid: false, error: `Cycle detected involving node "${edge.to}"` };
      }
      if (!visited.has(edge.to)) {
        stack.push(edge.to);
      }
    }
  }

  return { valid: true };
}

/**
 * Assert that a graph is valid, throwing if not
 */
export function assertValidGraph<S extends ConversationState>(graph: GraphDefinition<S>): void {
  const result = validateGraph(graph);
  if (!result.valid) {
    const errorMessages = result.errors.map((e) => e.message).join('; ');
    throw new Error(`Invalid graph: ${errorMessages}`);
  }
}

/**
 * Validate graph and return it if valid, throw if not
 */
export function ensureValidGraph<S extends ConversationState>(
  graph: GraphDefinition<S>
): GraphDefinition<S> {
  assertValidGraph(graph);
  return graph;
}

/**
 * Get topological order of nodes (for execution planning)
 * Returns null if graph has cycles
 */
export function getTopologicalOrder<S extends ConversationState>(
  graph: GraphDefinition<S>
): string[] | null {
  const inDegree = new Map<string, number>();
  const result: string[] = [];

  // Initialize in-degrees
  for (const nodeId of graph.nodes.keys()) {
    inDegree.set(nodeId, 0);
  }

  // Calculate in-degrees
  for (const edge of graph.edges) {
    inDegree.set(edge.to, (inDegree.get(edge.to) || 0) + 1);
  }

  // Find all nodes with no incoming edges
  const queue: string[] = [];
  for (const [nodeId, degree] of inDegree) {
    if (degree === 0) {
      queue.push(nodeId);
    }
  }

  // Process nodes in topological order
  while (queue.length > 0) {
    const nodeId = queue.shift()!;
    result.push(nodeId);

    const outgoing = getOutgoingEdges(graph, nodeId);
    for (const edge of outgoing) {
      const newDegree = inDegree.get(edge.to)! - 1;
      inDegree.set(edge.to, newDegree);
      if (newDegree === 0) {
        queue.push(edge.to);
      }
    }
  }

  // If we didn't process all nodes, there's a cycle
  if (result.length !== graph.nodes.size) {
    return null;
  }

  return result;
}
