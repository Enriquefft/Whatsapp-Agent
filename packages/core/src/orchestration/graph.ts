/**
 * T092: Graph definition builder
 *
 * Provides the GraphDefinition interface and GraphBuilder class
 * for constructing workflow graphs with nodes and edges.
 */

import type { z } from 'zod';
import type { ConversationState } from '../types/state.js';
import type { GraphNode, NodeConfig, NodeExecuteFunction } from './node.js';
import type { GraphEdge, EdgeCondition } from './edge.js';
import { defineNode } from './node.js';
import { defineEdge } from './edge.js';

/**
 * Complete graph definition containing all nodes and edges
 */
export interface GraphDefinition<S = ConversationState> {
  /** Unique identifier for the graph */
  id: string;
  /** Human-readable name for the graph */
  name?: string;
  /** Map of node IDs to node definitions */
  nodes: Map<string, GraphNode<S>>;
  /** Array of edge definitions */
  edges: GraphEdge<S>[];
  /** ID of the entry node (start point) */
  entryNode: string;
  /** IDs of end nodes (terminal states) */
  endNodes: string[];
  /** Optional Zod schema for state validation */
  stateSchema?: z.ZodSchema<S>;
  /** Optional graph metadata */
  metadata?: Record<string, unknown>;
}

/**
 * Error thrown during graph building
 */
export class GraphBuildError extends Error {
  constructor(
    message: string,
    public readonly details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'GraphBuildError';
  }
}

/**
 * Builder class for constructing graph definitions fluently
 *
 * @example
 * ```typescript
 * const graph = new GraphBuilder<MyState>('my-workflow')
 *   .addNode({
 *     id: 'classify',
 *     name: 'Classify Intent',
 *     execute: async (state) => ({ data: { intent: 'greeting' } }),
 *   })
 *   .addNode({
 *     id: 'respond',
 *     name: 'Generate Response',
 *     execute: async (state) => ({ response: 'Hello!' }),
 *   })
 *   .addEdge({ from: 'classify', to: 'respond' })
 *   .setEntry('classify')
 *   .addEnd('respond')
 *   .build();
 * ```
 */
export class GraphBuilder<S = ConversationState> {
  private readonly id: string;
  private name?: string;
  private nodes: Map<string, GraphNode<S>> = new Map();
  private edges: GraphEdge<S>[] = [];
  private entryNode: string | null = null;
  private endNodes: Set<string> = new Set();
  private stateSchema?: z.ZodSchema<S>;
  private metadata?: Record<string, unknown>;

  constructor(id: string) {
    if (!id || typeof id !== 'string') {
      throw new GraphBuildError('Graph id is required and must be a string');
    }
    this.id = id;
  }

  /**
   * Set a human-readable name for the graph
   */
  setName(name: string): this {
    this.name = name;
    return this;
  }

  /**
   * Add a node to the graph
   */
  addNode(node: GraphNode<S> | NodeConfig<S>): this {
    const graphNode = 'execute' in node && typeof node.execute === 'function'
      ? (node as GraphNode<S>)
      : defineNode(node as NodeConfig<S>);

    if (this.nodes.has(graphNode.id)) {
      throw new GraphBuildError(`Node with id "${graphNode.id}" already exists`, {
        nodeId: graphNode.id,
      });
    }

    this.nodes.set(graphNode.id, graphNode);
    return this;
  }

  /**
   * Add a node using simplified syntax
   */
  node(
    id: string,
    execute: NodeExecuteFunction<S>,
    options?: Partial<Omit<NodeConfig<S>, 'id' | 'execute'>>
  ): this {
    return this.addNode({
      id,
      name: options?.name ?? id,
      execute,
      ...(options?.retryPolicy !== undefined && { retryPolicy: options.retryPolicy }),
      ...(options?.timeout !== undefined && { timeout: options.timeout }),
      ...(options?.metadata !== undefined && { metadata: options.metadata }),
    });
  }

  /**
   * Add multiple nodes at once
   */
  addNodes(nodes: Array<GraphNode<S> | NodeConfig<S>>): this {
    for (const node of nodes) {
      this.addNode(node);
    }
    return this;
  }

  /**
   * Add an edge between nodes
   */
  addEdge(edge: GraphEdge<S>): this {
    const graphEdge = defineEdge(edge);
    this.edges.push(graphEdge);
    return this;
  }

  /**
   * Add an edge using simplified syntax
   */
  edge(
    from: string,
    to: string,
    condition?: EdgeCondition<S>,
    options?: { priority?: number; label?: string }
  ): this {
    return this.addEdge({
      from,
      to,
      ...(condition !== undefined && { condition }),
      ...(options?.priority !== undefined && { priority: options.priority }),
      ...(options?.label !== undefined && { label: options.label }),
    });
  }

  /**
   * Add multiple edges at once
   */
  addEdges(edges: GraphEdge<S>[]): this {
    for (const edge of edges) {
      this.addEdge(edge);
    }
    return this;
  }

  /**
   * Set the entry node (starting point)
   */
  setEntry(nodeId: string): this {
    this.entryNode = nodeId;
    return this;
  }

  /**
   * Alias for setEntry - sets starting node
   */
  start(nodeId: string): this {
    return this.setEntry(nodeId);
  }

  /**
   * Add an end node (terminal state)
   */
  addEnd(nodeId: string): this {
    this.endNodes.add(nodeId);
    return this;
  }

  /**
   * Alias for addEnd - marks a node as terminal
   */
  end(nodeId: string): this {
    return this.addEnd(nodeId);
  }

  /**
   * Add multiple end nodes
   */
  addEnds(nodeIds: string[]): this {
    for (const nodeId of nodeIds) {
      this.endNodes.add(nodeId);
    }
    return this;
  }

  /**
   * Set Zod schema for state validation
   */
  setStateSchema(schema: z.ZodSchema<S>): this {
    this.stateSchema = schema;
    return this;
  }

  /**
   * Set graph metadata
   */
  setMetadata(metadata: Record<string, unknown>): this {
    this.metadata = metadata;
    return this;
  }

  /**
   * Add metadata to existing metadata
   */
  addMetadata(key: string, value: unknown): this {
    this.metadata = { ...this.metadata, [key]: value };
    return this;
  }

  /**
   * Build the final graph definition
   * @throws {GraphBuildError} if the graph is invalid
   */
  build(): GraphDefinition<S> {
    // Validate entry node is set
    if (!this.entryNode) {
      throw new GraphBuildError('Entry node must be set');
    }

    // Validate entry node exists
    if (!this.nodes.has(this.entryNode)) {
      throw new GraphBuildError(`Entry node "${this.entryNode}" does not exist`, {
        entryNode: this.entryNode,
        availableNodes: Array.from(this.nodes.keys()),
      });
    }

    // Validate at least one end node
    if (this.endNodes.size === 0) {
      throw new GraphBuildError('At least one end node must be defined');
    }

    // Validate all end nodes exist
    for (const endNode of this.endNodes) {
      if (!this.nodes.has(endNode)) {
        throw new GraphBuildError(`End node "${endNode}" does not exist`, {
          endNode,
          availableNodes: Array.from(this.nodes.keys()),
        });
      }
    }

    // Validate all edge endpoints exist
    for (const edge of this.edges) {
      if (!this.nodes.has(edge.from)) {
        throw new GraphBuildError(
          `Edge source node "${edge.from}" does not exist`,
          { edge, availableNodes: Array.from(this.nodes.keys()) }
        );
      }
      if (!this.nodes.has(edge.to)) {
        throw new GraphBuildError(
          `Edge target node "${edge.to}" does not exist`,
          { edge, availableNodes: Array.from(this.nodes.keys()) }
        );
      }
    }

    return {
      id: this.id,
      ...(this.name !== undefined && { name: this.name }),
      nodes: new Map(this.nodes),
      edges: [...this.edges],
      entryNode: this.entryNode,
      endNodes: Array.from(this.endNodes),
      ...(this.stateSchema !== undefined && { stateSchema: this.stateSchema }),
      ...(this.metadata !== undefined && { metadata: this.metadata }),
    };
  }
}

/**
 * Create a new graph builder
 *
 * @example
 * ```typescript
 * const graph = createGraph<MyState>('support-workflow')
 *   .node('start', async (s) => s)
 *   .node('end', async (s) => s)
 *   .edge('start', 'end')
 *   .start('start')
 *   .end('end')
 *   .build();
 * ```
 */
export function createGraph<S = ConversationState>(id: string): GraphBuilder<S> {
  return new GraphBuilder<S>(id);
}

/**
 * Create a graph from a plain object definition
 */
export function defineGraph<S = ConversationState>(
  config: {
    id: string;
    name?: string;
    nodes: Array<GraphNode<S> | NodeConfig<S>>;
    edges: GraphEdge<S>[];
    entryNode: string;
    endNodes: string[];
    stateSchema?: z.ZodSchema<S>;
    metadata?: Record<string, unknown>;
  }
): GraphDefinition<S> {
  const builder = createGraph<S>(config.id);

  if (config.name) builder.setName(config.name);
  if (config.stateSchema) builder.setStateSchema(config.stateSchema);
  if (config.metadata) builder.setMetadata(config.metadata);

  builder.addNodes(config.nodes);
  builder.addEdges(config.edges);
  builder.setEntry(config.entryNode);
  builder.addEnds(config.endNodes);

  return builder.build();
}

/**
 * Type guard to check if a value is a valid GraphDefinition
 */
export function isGraphDefinition<S = ConversationState>(
  value: unknown
): value is GraphDefinition<S> {
  if (!value || typeof value !== 'object') return false;
  const graph = value as Record<string, unknown>;
  return (
    typeof graph['id'] === 'string' &&
    graph['nodes'] instanceof Map &&
    Array.isArray(graph['edges']) &&
    typeof graph['entryNode'] === 'string' &&
    Array.isArray(graph['endNodes'])
  );
}

/**
 * Clone a graph definition with optional modifications
 */
export function cloneGraph<S = ConversationState>(
  graph: GraphDefinition<S>,
  overrides?: Partial<Pick<GraphDefinition<S>, 'id' | 'name' | 'metadata'>>
): GraphDefinition<S> {
  const name = overrides?.name ?? graph.name;
  const metadata = { ...graph.metadata, ...overrides?.metadata };
  const hasMetadata = Object.keys(metadata).length > 0;

  return {
    id: overrides?.id ?? graph.id,
    ...(name !== undefined && { name }),
    nodes: new Map(graph.nodes),
    edges: [...graph.edges],
    entryNode: graph.entryNode,
    endNodes: [...graph.endNodes],
    ...(graph.stateSchema !== undefined && { stateSchema: graph.stateSchema }),
    ...(hasMetadata && { metadata }),
  };
}

/**
 * Get all node IDs from a graph
 */
export function getNodeIds<S>(graph: GraphDefinition<S>): string[] {
  return Array.from(graph.nodes.keys());
}

/**
 * Get edges leaving a specific node
 */
export function getOutgoingEdges<S>(
  graph: GraphDefinition<S>,
  nodeId: string
): GraphEdge<S>[] {
  return graph.edges.filter((edge) => edge.from === nodeId);
}

/**
 * Get edges entering a specific node
 */
export function getIncomingEdges<S>(
  graph: GraphDefinition<S>,
  nodeId: string
): GraphEdge<S>[] {
  return graph.edges.filter((edge) => edge.to === nodeId);
}

/**
 * Check if a node is reachable from the entry node
 */
export function isNodeReachable<S>(
  graph: GraphDefinition<S>,
  nodeId: string
): boolean {
  const visited = new Set<string>();
  const queue = [graph.entryNode];

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current === nodeId) return true;
    if (visited.has(current)) continue;
    visited.add(current);

    const outgoing = getOutgoingEdges(graph, current);
    for (const edge of outgoing) {
      if (!visited.has(edge.to)) {
        queue.push(edge.to);
      }
    }
  }

  return false;
}
