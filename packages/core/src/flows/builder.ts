/**
 * T115: Flow Builder API
 *
 * A fluent API for building conversation flow graphs.
 * Makes it easier to define complex workflows with minimal boilerplate.
 */

import { z } from 'zod';
import type { ConversationState } from '../types/state.js';
import {
  type GraphDefinition,
  type EdgeCondition,
  type NodeContext,
  type RetryPolicy,
  GraphBuilder,
  defineNode,
  defineEdge,
  always,
  when,
  conditions,
} from '../orchestration/index.js';

/**
 * Node function type for flow builder
 */
export type NodeFunction<S = ConversationState> = (
  state: S,
  context: NodeContext
) => Promise<Partial<S>>;

/**
 * Flow builder for creating graph workflows with a fluent API
 *
 * @example
 * ```typescript
 * const flow = createFlow<MyState>()
 *   .start('classify')
 *   .node('classify', async (state) => {
 *     // Classify intent
 *     return { intent: 'question' };
 *   })
 *   .node('retrieve', async (state) => {
 *     // Retrieve context
 *     return { context: '...' };
 *   })
 *   .node('generate', async (state) => {
 *     // Generate response
 *     return { response: '...' };
 *   })
 *   .edge('classify', 'retrieve', (s) => s.intent === 'question')
 *   .edge('classify', 'generate', (s) => s.intent === 'greeting')
 *   .edge('retrieve', 'generate')
 *   .end('generate')
 *   .build();
 * ```
 */
export class FlowBuilder<S extends ConversationState = ConversationState> {
  private graphBuilder: GraphBuilder<S>;
  private nodes = new Map<string, { fn: NodeFunction<S>; config?: Partial<NodeConfig> }>();
  private entryNodeId?: string;

  constructor(id?: string) {
    this.graphBuilder = new GraphBuilder<S>(id ?? `flow_${Date.now()}`);
  }

  /**
   * Set the entry node for the flow
   */
  start(nodeId: string): this {
    this.entryNodeId = nodeId;
    this.graphBuilder.setEntry(nodeId);
    return this;
  }

  /**
   * Add a node to the flow
   */
  node(
    id: string,
    fn: NodeFunction<S>,
    config?: Partial<NodeConfig>
  ): this {
    if (config) {
      this.nodes.set(id, { fn, config });
    } else {
      this.nodes.set(id, { fn });
    }

    // Create the graph node - only include defined properties
    const nodeConfig: Parameters<typeof defineNode<S>>[0] = {
      id,
      name: config?.name ?? id,
      async execute(state: S, context: NodeContext): Promise<Partial<S>> {
        return fn(state, context);
      },
    };

    if (config?.timeout !== undefined) {
      nodeConfig.timeout = config.timeout;
    }
    if (config?.retryPolicy !== undefined) {
      nodeConfig.retryPolicy = config.retryPolicy;
    }
    if (config?.metadata !== undefined) {
      nodeConfig.metadata = config.metadata;
    }

    const graphNode = defineNode<S>(nodeConfig);
    this.graphBuilder.addNode(graphNode);
    return this;
  }

  /**
   * Add an edge (transition) between nodes
   */
  edge(
    from: string,
    to: string,
    condition?: EdgeCondition<S> | ((state: S) => boolean),
    options?: { priority?: number; label?: string }
  ): this {
    const edgeConfig: Parameters<typeof defineEdge<S>>[0] = {
      from,
      to,
      condition: condition ?? always(),
    };

    if (options?.priority !== undefined) {
      edgeConfig.priority = options.priority;
    }
    if (options?.label !== undefined) {
      edgeConfig.label = options.label;
    }

    const graphEdge = defineEdge<S>(edgeConfig);
    this.graphBuilder.addEdge(graphEdge);
    return this;
  }

  /**
   * Add a conditional edge based on field value
   */
  when(
    from: string,
    to: string,
    field: keyof S,
    value: unknown,
    options?: { priority?: number; label?: string }
  ): this {
    const predicate = (state: S) => state[field] === value;
    return this.edge(from, to, when<S>(predicate), options);
  }

  /**
   * Add an unconditional edge (always transition)
   */
  then(from: string, to: string): this {
    return this.edge(from, to, always());
  }

  /**
   * Mark a node as an end node
   */
  end(nodeId: string): this {
    this.graphBuilder.addEnd(nodeId);
    return this;
  }

  /**
   * Set the state schema for validation
   */
  schema(schema: z.ZodSchema<S>): this {
    this.graphBuilder.setStateSchema(schema);
    return this;
  }

  /**
   * Build the graph definition
   */
  build(): GraphDefinition<S> {
    // Ensure entry node is set
    if (!this.entryNodeId) {
      const firstNode = this.nodes.keys().next().value;
      if (firstNode) {
        this.graphBuilder.setEntry(firstNode);
      }
    }

    return this.graphBuilder.build();
  }
}

/**
 * Node configuration options
 */
interface NodeConfig {
  name: string;
  timeout: number;
  retryPolicy: RetryPolicy;
  metadata: Record<string, unknown>;
}

/**
 * Create a new flow builder
 */
export function createFlow<S extends ConversationState = ConversationState>(
  id?: string
): FlowBuilder<S> {
  return new FlowBuilder<S>(id);
}

// =============================================================================
// Declarative Flow Definition
// =============================================================================

/**
 * Declarative node definition
 */
export interface FlowNodeDefinition<S = ConversationState> {
  /** Node ID (required) */
  id: string;
  /** Node name (optional, defaults to id) */
  name?: string;
  /** Node execution function */
  execute: NodeFunction<S>;
  /** Node configuration */
  config?: Partial<NodeConfig>;
}

/**
 * Declarative edge definition
 */
export interface FlowEdgeDefinition<S = ConversationState> {
  /** Source node ID */
  from: string;
  /** Target node ID */
  to: string;
  /** Condition for transition */
  condition?: EdgeCondition<S> | ((state: S) => boolean);
  /** Edge priority (higher = evaluated first) */
  priority?: number;
  /** Edge label for debugging */
  label?: string;
}

/**
 * Declarative flow definition
 */
export interface FlowDefinition<S = ConversationState> {
  /** Flow ID */
  id?: string;
  /** Entry node ID */
  entry: string;
  /** End node IDs */
  ends: string[];
  /** Node definitions */
  nodes: FlowNodeDefinition<S>[];
  /** Edge definitions */
  edges: FlowEdgeDefinition<S>[];
  /** State schema */
  schema?: z.ZodSchema<S>;
}

/**
 * Create a graph from a declarative flow definition
 *
 * @example
 * ```typescript
 * const graph = defineFlow({
 *   id: 'support-flow',
 *   entry: 'classify',
 *   ends: ['end'],
 *   nodes: [
 *     { id: 'classify', execute: classifyIntent },
 *     { id: 'retrieve', execute: retrieveContext },
 *     { id: 'generate', execute: generateResponse },
 *     { id: 'end', execute: async (s) => s },
 *   ],
 *   edges: [
 *     { from: 'classify', to: 'retrieve', condition: (s) => s.intent === 'question' },
 *     { from: 'classify', to: 'generate', condition: (s) => s.intent === 'greeting' },
 *     { from: 'retrieve', to: 'generate' },
 *     { from: 'generate', to: 'end' },
 *   ],
 * });
 * ```
 */
export function defineFlow<S extends ConversationState = ConversationState>(
  definition: FlowDefinition<S>
): GraphDefinition<S> {
  const builder = createFlow<S>(definition.id);

  // Set entry
  builder.start(definition.entry);

  // Add nodes
  for (const node of definition.nodes) {
    const nodeConfig: Partial<NodeConfig> = {};
    if (node.name !== undefined) {
      nodeConfig.name = node.name;
    }
    if (node.config) {
      Object.assign(nodeConfig, node.config);
    }
    builder.node(node.id, node.execute, Object.keys(nodeConfig).length > 0 ? nodeConfig : undefined);
  }

  // Add edges
  for (const edge of definition.edges) {
    const edgeOptions: { priority?: number; label?: string } = {};
    if (edge.priority !== undefined) {
      edgeOptions.priority = edge.priority;
    }
    if (edge.label !== undefined) {
      edgeOptions.label = edge.label;
    }
    builder.edge(edge.from, edge.to, edge.condition ?? always(), Object.keys(edgeOptions).length > 0 ? edgeOptions : undefined);
  }

  // Add end nodes
  for (const endNode of definition.ends) {
    builder.end(endNode);
  }

  // Add schema if provided
  if (definition.schema) {
    builder.schema(definition.schema);
  }

  return builder.build();
}

// =============================================================================
// Common Flow Patterns
// =============================================================================

/**
 * Create a linear flow (sequence of nodes)
 *
 * @example
 * ```typescript
 * const graph = createLinearFlow([
 *   { id: 'step1', execute: step1Fn },
 *   { id: 'step2', execute: step2Fn },
 *   { id: 'step3', execute: step3Fn },
 * ]);
 * ```
 */
export function createLinearFlow<S extends ConversationState = ConversationState>(
  steps: FlowNodeDefinition<S>[],
  options?: { id?: string; schema?: z.ZodSchema<S> }
): GraphDefinition<S> {
  if (steps.length === 0) {
    throw new Error('Linear flow requires at least one step');
  }

  const edges: FlowEdgeDefinition<S>[] = [];

  // Create edges between consecutive nodes
  for (let i = 0; i < steps.length - 1; i++) {
    const fromStep = steps[i];
    const toStep = steps[i + 1];
    if (fromStep && toStep) {
      edges.push({
        from: fromStep.id,
        to: toStep.id,
      });
    }
  }

  const firstStep = steps[0];
  const lastStep = steps[steps.length - 1];

  const flowDef: FlowDefinition<S> = {
    entry: firstStep!.id,
    ends: [lastStep!.id],
    nodes: steps,
    edges,
  };

  if (options?.id !== undefined) {
    flowDef.id = options.id;
  }
  if (options?.schema !== undefined) {
    flowDef.schema = options.schema;
  }

  return defineFlow<S>(flowDef);
}

/**
 * Create a branching flow (one node branches to multiple based on conditions)
 *
 * @example
 * ```typescript
 * const graph = createBranchingFlow({
 *   entry: { id: 'classify', execute: classifyFn },
 *   branches: [
 *     { condition: (s) => s.type === 'A', node: { id: 'handleA', execute: handleA } },
 *     { condition: (s) => s.type === 'B', node: { id: 'handleB', execute: handleB } },
 *   ],
 *   end: { id: 'complete', execute: completeFn },
 * });
 * ```
 */
export function createBranchingFlow<S extends ConversationState = ConversationState>(
  config: {
    entry: FlowNodeDefinition<S>;
    branches: Array<{
      condition: EdgeCondition<S> | ((state: S) => boolean);
      node: FlowNodeDefinition<S>;
      priority?: number;
    }>;
    end: FlowNodeDefinition<S>;
    id?: string;
    schema?: z.ZodSchema<S>;
  }
): GraphDefinition<S> {
  const nodes: FlowNodeDefinition<S>[] = [
    config.entry,
    ...config.branches.map((b) => b.node),
    config.end,
  ];

  const edges: FlowEdgeDefinition<S>[] = [
    // Entry to each branch
    ...config.branches.map((b, i) => ({
      from: config.entry.id,
      to: b.node.id,
      condition: b.condition,
      priority: b.priority ?? config.branches.length - i, // Higher priority for earlier branches
    })),
    // Each branch to end
    ...config.branches.map((b) => ({
      from: b.node.id,
      to: config.end.id,
    })),
  ];

  const flowDef: FlowDefinition<S> = {
    entry: config.entry.id,
    ends: [config.end.id],
    nodes,
    edges,
  };

  if (config.id !== undefined) {
    flowDef.id = config.id;
  }
  if (config.schema !== undefined) {
    flowDef.schema = config.schema;
  }

  return defineFlow<S>(flowDef);
}

/**
 * Create a loop flow (with retry/validation loop)
 *
 * @example
 * ```typescript
 * const graph = createLoopFlow({
 *   process: { id: 'collect', execute: collectInfoFn },
 *   validate: { id: 'validate', execute: validateFn },
 *   continueCondition: (s) => !s.isValid && s.attempts < 3,
 *   end: { id: 'complete', execute: completeFn },
 * });
 * ```
 */
export function createLoopFlow<S extends ConversationState = ConversationState>(
  config: {
    process: FlowNodeDefinition<S>;
    validate: FlowNodeDefinition<S>;
    continueCondition: EdgeCondition<S> | ((state: S) => boolean);
    end: FlowNodeDefinition<S>;
    id?: string;
    schema?: z.ZodSchema<S>;
  }
): GraphDefinition<S> {
  const exitCondition: EdgeCondition<S> = (state: S) => {
    const continueResult = typeof config.continueCondition === 'function'
      ? config.continueCondition(state)
      : false;
    return !continueResult;
  };

  const flowDef: FlowDefinition<S> = {
    entry: config.process.id,
    ends: [config.end.id],
    nodes: [config.process, config.validate, config.end],
    edges: [
      // Process to validate
      { from: config.process.id, to: config.validate.id },
      // Validate back to process (loop)
      { from: config.validate.id, to: config.process.id, condition: config.continueCondition, priority: 1 },
      // Validate to end (exit)
      { from: config.validate.id, to: config.end.id, condition: exitCondition, priority: 0 },
    ],
  };

  if (config.id !== undefined) {
    flowDef.id = config.id;
  }
  if (config.schema !== undefined) {
    flowDef.schema = config.schema;
  }

  return defineFlow<S>(flowDef);
}

// =============================================================================
// Flow Composition
// =============================================================================

/**
 * Compose multiple flows into a single flow
 */
export function composeFlows<S extends ConversationState = ConversationState>(
  flows: GraphDefinition<S>[],
  connections: Array<{
    from: { flow: number; node: string };
    to: { flow: number; node: string };
    condition?: EdgeCondition<S>;
  }>,
  options?: {
    id?: string;
    entry?: { flow: number; node: string };
    ends?: Array<{ flow: number; node: string }>;
  }
): GraphDefinition<S> {
  if (flows.length === 0) {
    throw new Error('composeFlows requires at least one flow');
  }

  const builder = createFlow<S>(options?.id);

  // Add all nodes from all flows (with prefixed IDs)
  for (let i = 0; i < flows.length; i++) {
    const flow = flows[i];
    if (!flow) continue;

    const prefix = `flow${i}_`;

    for (const [nodeId, node] of flow.nodes) {
      const nodeConfig: Partial<NodeConfig> = {};
      if (node.name !== undefined) nodeConfig.name = node.name;
      if (node.timeout !== undefined) nodeConfig.timeout = node.timeout;
      if (node.retryPolicy !== undefined) nodeConfig.retryPolicy = node.retryPolicy;
      if (node.metadata !== undefined) nodeConfig.metadata = node.metadata;

      builder.node(
        prefix + nodeId,
        node.execute,
        Object.keys(nodeConfig).length > 0 ? nodeConfig : undefined
      );
    }

    // Add internal edges from the flow
    for (const edge of flow.edges) {
      const edgeOptions: { priority?: number; label?: string } = {};
      if (edge.priority !== undefined) edgeOptions.priority = edge.priority;
      if (edge.label !== undefined) edgeOptions.label = edge.label;

      builder.edge(
        prefix + edge.from,
        prefix + edge.to,
        edge.condition,
        Object.keys(edgeOptions).length > 0 ? edgeOptions : undefined
      );
    }
  }

  // Add connection edges between flows
  for (const conn of connections) {
    const fromId = `flow${conn.from.flow}_${conn.from.node}`;
    const toId = `flow${conn.to.flow}_${conn.to.node}`;
    builder.edge(fromId, toId, conn.condition ?? always());
  }

  // Set entry
  if (options?.entry) {
    builder.start(`flow${options.entry.flow}_${options.entry.node}`);
  } else {
    const firstFlow = flows[0]!;
    builder.start(`flow0_${firstFlow.entryNode}`);
  }

  // Set ends
  if (options?.ends) {
    for (const end of options.ends) {
      builder.end(`flow${end.flow}_${end.node}`);
    }
  } else {
    // Use end nodes from last flow
    const lastFlow = flows[flows.length - 1]!;
    for (const endNode of lastFlow.endNodes) {
      builder.end(`flow${flows.length - 1}_${endNode}`);
    }
  }

  return builder.build();
}

// =============================================================================
// Export
// =============================================================================

export { conditions, always, when };
