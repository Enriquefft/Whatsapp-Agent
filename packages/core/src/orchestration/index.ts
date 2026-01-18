/**
 * Graph-Based Workflow Orchestration
 *
 * This module provides the complete system for building and executing
 * graph-based conversation workflows with:
 * - Nodes: Individual steps in the workflow
 * - Edges: Transitions between nodes with optional conditions
 * - Graphs: Complete workflow definitions
 * - Validation: Graph correctness checking
 * - Execution: Graph runner with checkpointing
 * - Checkpointing: State persistence and recovery
 */

// Checkpointing system (T098-T102)
export * from "./checkpointer/index.js";
// Edge conditions (T095)
export {
	createConditionEvaluator,
	type EdgeEvaluationResult,
	type EvaluationOptions,
	evaluateEdges,
	evaluateEdgesAsync,
	evaluateEdgesWithDetails,
	getPossibleNextNodes,
	hasPathBetween,
} from "./conditions.js";
// Context builder (T097)
export {
	buildNodeContext,
	ContextBuilder,
	type ContextBuilderOptions,
	contextBuilder,
	createChildContext,
	createCollectingLogger,
	createConsoleLogger,
	createNoopMemoryProvider,
	createTestContext,
	extendContext,
} from "./context.js";
// Edge primitives (T091)
export {
	always,
	cloneEdge,
	conditions,
	createEdge,
	defineEdge,
	type EdgeCondition,
	type EdgeConfig,
	fromNode,
	type GraphEdge,
	isGraphEdge,
	never,
	when,
} from "./edge.js";
export {
	aggregateErrors,
	classifyError,
	createErrorBoundary,
	createErrorHandler,
	type ErrorAggregation,
	type GraphError,
	type GraphErrorType,
	GraphExecutionError,
	getRecoverySuggestion,
	handleNodeError,
	type RecoverySuggestion,
	withErrorBoundary,
} from "./error-handler.js";
// Graph executor (T094)
export {
	createExecutor,
	type ExecutionResult,
	ExecutionTimeoutError,
	type ExecutorConfig,
	executeGraph,
	GraphExecutor,
	MaxExecutionsError,
} from "./executor.js";
// Graph primitives (T092)
export {
	cloneGraph,
	createGraph,
	defineGraph,
	GraphBuildError,
	GraphBuilder,
	type GraphDefinition,
	getIncomingEdges,
	getNodeIds,
	getOutgoingEdges,
	isGraphDefinition,
	isNodeReachable,
} from "./graph.js";
// Node primitives (T090)
export {
	type ConversationRef,
	cloneNode,
	createDelayNode,
	createNode,
	createPassthroughNode,
	createRetryPolicy,
	defaultRetryPolicy,
	defineNode,
	type GraphNode,
	isGraphNode,
	type Logger,
	type NodeConfig,
	type NodeContext,
	type NodeExecuteFunction,
	type RetryPolicy,
} from "./node.js";
// Built-in nodes (T109-T112)
export * from "./nodes/index.js";
// Recovery system (T106-T108)
export {
	createGraphAwareRecoveryManager,
	createRecoveryManager,
	defaultRecoveryConfig,
	GraphAwareRecoveryManager,
	RecoveryManager,
	type RecoveryManagerConfig,
	type RecoveryResult,
	type RecoveryStrategy,
	recoveryPresets,
} from "./recovery.js";
export {
	canResumeConversation,
	createResumeBuilder,
	determineResumeStrategy,
	findResumePoint,
	getNodeStateDiff,
	getStateAtNode,
	ResumeBuilder,
	type ResumeOptions,
	type ResumeResult,
	type ResumeStrategy,
	reconstructExecutionPath,
	resumeConversation,
	resumeWithRecovery,
} from "./resume.js";
// Retry logic (T096)
export {
	calculateBackoff,
	executeWithRetry,
	executeWithRetryMetadata,
	executeWithRetryOptions,
	isRetryableError,
	type OnRetryCallback,
	type RetryAttemptInfo,
	RetryExhaustedError,
	type RetryOptions,
	type RetryResult,
	retryPresets,
	withRetry,
} from "./retry.js";
// State management (T103-T105)
export * from "./state/index.js";
// Graph validation (T093)
export {
	assertValidGraph,
	ensureValidGraph,
	type GraphStats,
	getTopologicalOrder,
	quickValidate,
	type ValidationError,
	type ValidationErrorType,
	type ValidationResult,
	validateGraph,
} from "./validator.js";
