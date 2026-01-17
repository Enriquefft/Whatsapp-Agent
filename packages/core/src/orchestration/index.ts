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

// Node primitives (T090)
export {
  type GraphNode,
  type NodeConfig,
  type NodeContext,
  type NodeExecuteFunction,
  type RetryPolicy,
  type Logger,
  type ConversationRef,
  defineNode,
  createNode,
  createPassthroughNode,
  createDelayNode,
  cloneNode,
  isGraphNode,
  defaultRetryPolicy,
  createRetryPolicy,
} from './node.js';

// Edge primitives (T091)
export {
  type GraphEdge,
  type EdgeConfig,
  type EdgeCondition,
  defineEdge,
  createEdge,
  cloneEdge,
  isGraphEdge,
  always,
  never,
  when,
  fromNode,
  conditions,
} from './edge.js';

// Graph primitives (T092)
export {
  type GraphDefinition,
  GraphBuilder,
  GraphBuildError,
  createGraph,
  defineGraph,
  cloneGraph,
  isGraphDefinition,
  getNodeIds,
  getOutgoingEdges,
  getIncomingEdges,
  isNodeReachable,
} from './graph.js';

// Graph validation (T093)
export {
  type ValidationResult,
  type ValidationError,
  type ValidationErrorType,
  type GraphStats,
  validateGraph,
  quickValidate,
  assertValidGraph,
  ensureValidGraph,
  getTopologicalOrder,
} from './validator.js';

// Graph executor (T094)
export {
  GraphExecutor,
  type ExecutionResult,
  type ExecutorConfig,
  ExecutionTimeoutError,
  MaxExecutionsError,
  createExecutor,
  executeGraph,
} from './executor.js';

// Edge conditions (T095)
export {
  evaluateEdges,
  evaluateEdgesWithDetails,
  evaluateEdgesAsync,
  getPossibleNextNodes,
  hasPathBetween,
  createConditionEvaluator,
  type EdgeEvaluationResult,
  type EvaluationOptions,
} from './conditions.js';

// Retry logic (T096)
export {
  executeWithRetry,
  executeWithRetryOptions,
  executeWithRetryMetadata,
  withRetry,
  calculateBackoff,
  isRetryableError,
  RetryExhaustedError,
  retryPresets,
  type RetryOptions,
  type RetryAttemptInfo,
  type OnRetryCallback,
  type RetryResult,
} from './retry.js';

// Context builder (T097)
export {
  buildNodeContext,
  createTestContext,
  createConsoleLogger,
  createCollectingLogger,
  createNoopMemoryProvider,
  extendContext,
  createChildContext,
  ContextBuilder,
  contextBuilder,
  type ContextBuilderOptions,
} from './context.js';

// Checkpointing system (T098-T102)
export * from './checkpointer/index.js';

// State management (T103-T105)
export * from './state/index.js';

// Recovery system (T106-T108)
export {
  type RecoveryResult,
  type RecoveryManagerConfig,
  type RecoveryStrategy,
  RecoveryManager,
  GraphAwareRecoveryManager,
  createRecoveryManager,
  createGraphAwareRecoveryManager,
  defaultRecoveryConfig,
  recoveryPresets,
} from './recovery.js';

export {
  type GraphErrorType,
  type GraphError,
  type RecoverySuggestion,
  type ErrorAggregation,
  GraphExecutionError,
  classifyError,
  handleNodeError,
  createErrorHandler,
  getRecoverySuggestion,
  aggregateErrors,
  withErrorBoundary,
  createErrorBoundary,
} from './error-handler.js';

export {
  type ResumeResult,
  type ResumeOptions,
  type ResumeStrategy,
  resumeConversation,
  findResumePoint,
  canResumeConversation,
  determineResumeStrategy,
  resumeWithRecovery,
  reconstructExecutionPath,
  getStateAtNode,
  getNodeStateDiff,
  ResumeBuilder,
  createResumeBuilder,
} from './resume.js';

// Built-in nodes (T109-T112)
export * from './nodes/index.js';
