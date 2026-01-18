/**
 * Flow Builder Module
 *
 * Provides a fluent API for building conversation flow graphs.
 */

export {
	always,
	// Composition
	composeFlows,
	conditions,
	createBranchingFlow,
	createFlow,
	// Flow patterns
	createLinearFlow,
	createLoopFlow,
	defineFlow,
	// Builder
	FlowBuilder,
	// Declarative API
	type FlowDefinition,
	type FlowEdgeDefinition,
	type FlowNodeDefinition,
	// Re-exports from orchestration
	type NodeFunction,
	when,
} from "./builder.js";
