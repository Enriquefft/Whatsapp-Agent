/**
 * T113-T114: Graph Integration
 *
 * Extends the agent factory with graph-based workflow orchestration support.
 * This maintains backward compatibility - graph mode is opt-in only.
 */

import type { Agent, AgentConfig } from '../types/agent.js';
import type { ConversationState } from '../types/state.js';
import {
  type GraphDefinition,
  type ExecutionResult,
  type Checkpointer,
  type CheckpointerConfig,
  type StateReducerConfig,
  type RecoveryManagerConfig,
  GraphExecutor,
  createInMemoryCheckpointer,
  createStateReducer,
  reducers,
  buildNodeContext,
  RecoveryManager,
  resumeConversation,
} from '../orchestration/index.js';
import type { MemoryProvider } from '../memory/interface.js';

// =============================================================================
// Extended Configuration Types
// =============================================================================

/**
 * Orchestration mode configuration
 */
export interface OrchestrationConfig<S extends ConversationState = ConversationState> {
  /** Orchestration type: 'simple' (default) or 'graph' */
  type: 'simple' | 'graph';
  /** Graph definition (required for graph mode) */
  graph?: GraphDefinition<S>;
  /** Checkpointer configuration */
  checkpointer?: CheckpointerConfig | Checkpointer<S>;
  /** State reducer configuration */
  stateReducer?: StateReducerConfig<S>;
  /** Recovery options */
  recovery?: {
    enabled?: boolean;
    maxCheckpointAge?: number;
    validateState?: boolean;
  };
}

/**
 * Extended agent configuration with orchestration support
 */
export interface GraphAgentConfig<S extends ConversationState = ConversationState> extends AgentConfig {
  /** Orchestration configuration */
  orchestration?: OrchestrationConfig<S>;
}

/**
 * Graph execution interface
 */
export interface GraphExecutionInterface<S extends ConversationState = ConversationState> {
  /** Execute the graph from the beginning */
  execute: (conversationId: string, initialState?: Partial<S>) => Promise<ExecutionResult<S>>;
  /** Resume a conversation from its last checkpoint */
  resume: (conversationId: string) => Promise<ExecutionResult<S>>;
  /** Check if a conversation can be resumed */
  canResume: (conversationId: string) => Promise<boolean>;
  /** Get the current state of a conversation */
  getState: (conversationId: string) => Promise<S | null>;
  /** Clear checkpoints for a conversation */
  clearCheckpoints: (conversationId: string) => Promise<void>;
}

/**
 * Extended agent interface with graph support
 */
export interface GraphAgent<S extends ConversationState = ConversationState> extends Agent {
  /** Narrowed config with orchestration */
  config: GraphAgentConfig<S>;
  /** Graph execution interface (only present in graph mode) */
  graph?: GraphExecutionInterface<S>;
  /** Check if agent is in graph mode */
  isGraphMode: boolean;
}

// =============================================================================
// Mode Detection
// =============================================================================

/**
 * Check if config specifies graph mode
 */
export function isGraphMode<S extends ConversationState>(config: GraphAgentConfig<S>): boolean {
  return config.orchestration?.type === 'graph';
}

/**
 * Get graph definition from config
 */
export function getGraphConfig<S extends ConversationState>(
  config: GraphAgentConfig<S>
): GraphDefinition<S> | null {
  if (!isGraphMode(config)) {
    return null;
  }
  return config.orchestration?.graph ?? null;
}

/**
 * Get checkpointer configuration from config
 */
export function getCheckpointerConfig<S extends ConversationState>(
  config: GraphAgentConfig<S>
): CheckpointerConfig {
  const orchestration = config.orchestration;

  if (!orchestration?.checkpointer) {
    return { provider: 'memory', ttl: 86400 }; // Default: 1 day TTL
  }

  if ('provider' in orchestration.checkpointer) {
    return orchestration.checkpointer;
  }

  // It's already a Checkpointer instance
  return { provider: 'memory' };
}

/**
 * Get or create checkpointer from config
 */
export function getOrCreateCheckpointer<S extends ConversationState>(
  config: GraphAgentConfig<S>
): Checkpointer<S> {
  const orchestration = config.orchestration;

  if (!orchestration?.checkpointer) {
    return createInMemoryCheckpointer<S>();
  }

  // If it's already a Checkpointer instance
  if (
    typeof orchestration.checkpointer === 'object' &&
    'save' in orchestration.checkpointer &&
    'load' in orchestration.checkpointer
  ) {
    return orchestration.checkpointer as Checkpointer<S>;
  }

  // Create checkpointer based on config
  const checkpointerConfig = orchestration.checkpointer as CheckpointerConfig;

  switch (checkpointerConfig.provider) {
    case 'redis':
      // Redis checkpointer would be imported dynamically
      throw new Error('Redis checkpointer requires separate package: @whatsagent/checkpointer-redis');

    case 'postgres':
      // Postgres checkpointer would be imported dynamically
      throw new Error('Postgres checkpointer requires separate package: @whatsagent/checkpointer-postgres');

    case 'memory':
    default: {
      const memoryConfig: Parameters<typeof createInMemoryCheckpointer<S>>[0] = {};
      if (checkpointerConfig.ttl !== undefined) {
        memoryConfig.ttl = checkpointerConfig.ttl;
      }
      if (checkpointerConfig.maxCheckpoints !== undefined) {
        memoryConfig.maxCheckpoints = checkpointerConfig.maxCheckpoints;
      }
      return createInMemoryCheckpointer<S>(Object.keys(memoryConfig).length > 0 ? memoryConfig : undefined);
    }
  }
}

/**
 * Get state reducer from config
 */
export function getStateReducer<S extends ConversationState>(
  config: GraphAgentConfig<S>
): ((current: S, update: Partial<S>) => S) | undefined {
  const reducerConfig = config.orchestration?.stateReducer;

  if (!reducerConfig) {
    // Default reducer for ConversationState - uses double cast because S may not have these fields
    return createStateReducer<S>({
      messages: reducers.append(),
      data: reducers.deepMerge(),
    } as unknown as StateReducerConfig<S>);
  }

  return createStateReducer(reducerConfig);
}

// =============================================================================
// Graph Agent Factory
// =============================================================================

/**
 * Create graph execution interface for an agent
 */
export function createGraphExecutionInterface<S extends ConversationState = ConversationState>(
  config: GraphAgentConfig<S>,
  agent: Agent,
  memoryProvider?: MemoryProvider
): GraphExecutionInterface<S> {
  const graph = config.orchestration?.graph;

  if (!graph) {
    throw new Error('Graph definition is required for graph mode');
  }

  const checkpointer = getOrCreateCheckpointer<S>(config);
  const recoveryConfig = config.orchestration?.recovery;

  // Create executor (stateReducer is applied internally by checkpointer)
  const executor = new GraphExecutor<S>(graph, checkpointer, {
    maxNodeExecutions: 100,
    globalTimeout: 300000, // 5 minutes
  });

  // Create recovery manager with properly structured config
  const recoveryManagerConfig: RecoveryManagerConfig = {};
  if (recoveryConfig?.maxCheckpointAge !== undefined) {
    recoveryManagerConfig.maxCheckpointAge = recoveryConfig.maxCheckpointAge;
  }
  if (recoveryConfig?.validateState !== undefined) {
    recoveryManagerConfig.validateState = recoveryConfig.validateState;
  }
  const recoveryManager = new RecoveryManager<S>(checkpointer, recoveryManagerConfig);

  return {
    async execute(conversationId: string, initialState?: Partial<S>): Promise<ExecutionResult<S>> {
      // Build initial state
      const state: S = {
        conversationId,
        currentNode: graph.entryNode,
        messages: [],
        data: {},
        createdAt: new Date(),
        updatedAt: new Date(),
        ...initialState,
      } as S;

      // Build context with properly structured options
      const contextOptions: Parameters<typeof buildNodeContext>[2] = {};
      if (config.tools !== undefined) {
        contextOptions.tools = config.tools;
      }
      if (memoryProvider !== undefined) {
        contextOptions.memory = memoryProvider;
      }
      const context = await buildNodeContext(
        agent,
        conversationId,
        Object.keys(contextOptions).length > 0 ? contextOptions : undefined
      );

      return executor.execute(state, context);
    },

    async resume(conversationId: string): Promise<ExecutionResult<S>> {
      // Build context with properly structured options
      const contextOptions: Parameters<typeof buildNodeContext>[2] = {};
      if (config.tools !== undefined) {
        contextOptions.tools = config.tools;
      }
      if (memoryProvider !== undefined) {
        contextOptions.memory = memoryProvider;
      }
      const context = await buildNodeContext(
        agent,
        conversationId,
        Object.keys(contextOptions).length > 0 ? contextOptions : undefined
      );

      const result = await resumeConversation(executor, conversationId, context);

      if (result.success && result.result) {
        return result.result;
      }

      throw new Error(result.error?.message ?? 'Resume failed');
    },

    async canResume(conversationId: string): Promise<boolean> {
      return recoveryManager.canRecover(conversationId);
    },

    async getState(conversationId: string): Promise<S | null> {
      const result = await recoveryManager.recover(conversationId);
      return result.state;
    },

    async clearCheckpoints(conversationId: string): Promise<void> {
      await recoveryManager.clearCheckpoints(conversationId);
    },
  };
}

/**
 * Extend an existing agent with graph capabilities
 */
export function withGraphOrchestration<S extends ConversationState = ConversationState>(
  agent: Agent,
  config: GraphAgentConfig<S>,
  memoryProvider?: MemoryProvider
): GraphAgent<S> {
  const isGraph = isGraphMode(config);

  // Build base agent with graph properties
  const graphAgent: GraphAgent<S> = {
    id: agent.id,
    config: agent.config,
    simulator: agent.simulator,
    isGraphMode: isGraph,
  };

  if (isGraph) {
    graphAgent.graph = createGraphExecutionInterface<S>(config, agent, memoryProvider);
  }

  return graphAgent;
}

// =============================================================================
// Convenience Builders
// =============================================================================

/**
 * Create a graph-enabled agent configuration
 */
export function createGraphConfig<S extends ConversationState = ConversationState>(
  baseConfig: AgentConfig,
  graphConfig: {
    graph: GraphDefinition<S>;
    checkpointer?: CheckpointerConfig | Checkpointer<S>;
    stateReducer?: StateReducerConfig<S>;
    recovery?: OrchestrationConfig<S>['recovery'];
  }
): GraphAgentConfig<S> {
  const orchestration: OrchestrationConfig<S> = {
    type: 'graph',
    graph: graphConfig.graph,
  };

  if (graphConfig.checkpointer !== undefined) {
    orchestration.checkpointer = graphConfig.checkpointer;
  }
  if (graphConfig.stateReducer !== undefined) {
    orchestration.stateReducer = graphConfig.stateReducer;
  }
  if (graphConfig.recovery !== undefined) {
    orchestration.recovery = graphConfig.recovery;
  }

  return {
    ...baseConfig,
    orchestration,
  };
}

/**
 * Create a default orchestration config for simple mode
 */
export function createSimpleOrchestrationConfig(): OrchestrationConfig {
  return {
    type: 'simple',
  };
}

// =============================================================================
// Type Guards
// =============================================================================

/**
 * Check if an agent has graph capabilities
 */
export function hasGraphCapabilities<S extends ConversationState = ConversationState>(
  agent: Agent | GraphAgent<S>
): agent is GraphAgent<S> {
  return 'isGraphMode' in agent && (agent as GraphAgent<S>).isGraphMode === true;
}

/**
 * Assert that an agent has graph capabilities
 */
export function assertGraphCapabilities<S extends ConversationState = ConversationState>(
  agent: Agent | GraphAgent<S>
): asserts agent is GraphAgent<S> {
  if (!hasGraphCapabilities(agent)) {
    throw new Error(
      'Agent is not in graph mode. Enable graph mode by setting orchestration.type to "graph" in config.'
    );
  }
}

// =============================================================================
// Event Hooks
// =============================================================================

/**
 * Graph execution event types
 */
export type GraphEventType =
  | 'execution:start'
  | 'execution:complete'
  | 'execution:error'
  | 'node:enter'
  | 'node:exit'
  | 'node:error'
  | 'checkpoint:saved'
  | 'checkpoint:loaded'
  | 'recovery:start'
  | 'recovery:complete';

/**
 * Graph execution event
 */
export interface GraphEvent<S extends ConversationState = ConversationState> {
  type: GraphEventType;
  conversationId: string;
  nodeId?: string;
  state?: S;
  error?: Error;
  timestamp: Date;
  metadata?: Record<string, unknown>;
}

/**
 * Graph event handler
 */
export type GraphEventHandler<S extends ConversationState = ConversationState> = (event: GraphEvent<S>) => void | Promise<void>;

/**
 * Create an event-emitting graph execution interface
 */
export function createEventEmittingGraphInterface<S extends ConversationState = ConversationState>(
  baseInterface: GraphExecutionInterface<S>,
  handler: GraphEventHandler<S>
): GraphExecutionInterface<S> {
  const emit = async (event: Omit<GraphEvent<S>, 'timestamp'>) => {
    await handler({ ...event, timestamp: new Date() });
  };

  return {
    async execute(conversationId: string, initialState?: Partial<S>): Promise<ExecutionResult<S>> {
      await emit({ type: 'execution:start', conversationId, state: initialState as S });

      try {
        const result = await baseInterface.execute(conversationId, initialState);
        await emit({
          type: 'execution:complete',
          conversationId,
          state: result.finalState,
          metadata: { status: result.status, duration: result.duration },
        });
        return result;
      } catch (error) {
        await emit({
          type: 'execution:error',
          conversationId,
          error: error instanceof Error ? error : new Error(String(error)),
        });
        throw error;
      }
    },

    async resume(conversationId: string): Promise<ExecutionResult<S>> {
      await emit({ type: 'recovery:start', conversationId });

      try {
        const result = await baseInterface.resume(conversationId);
        await emit({
          type: 'recovery:complete',
          conversationId,
          state: result.finalState,
        });
        return result;
      } catch (error) {
        await emit({
          type: 'execution:error',
          conversationId,
          error: error instanceof Error ? error : new Error(String(error)),
        });
        throw error;
      }
    },

    canResume: baseInterface.canResume.bind(baseInterface),
    getState: baseInterface.getState.bind(baseInterface),
    clearCheckpoints: baseInterface.clearCheckpoints.bind(baseInterface),
  };
}
