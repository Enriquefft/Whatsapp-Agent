/**
 * Flow Builder Module
 *
 * Provides a fluent API for building conversation flow graphs.
 */

export {
  // Builder
  FlowBuilder,
  createFlow,

  // Declarative API
  type FlowDefinition,
  type FlowNodeDefinition,
  type FlowEdgeDefinition,
  defineFlow,

  // Flow patterns
  createLinearFlow,
  createBranchingFlow,
  createLoopFlow,

  // Composition
  composeFlows,

  // Re-exports from orchestration
  type NodeFunction,
  conditions,
  always,
  when,
} from './builder.js';
