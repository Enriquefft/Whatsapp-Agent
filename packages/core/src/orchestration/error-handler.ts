/**
 * T107: Error state handling
 *
 * Provides error handling and classification for graph workflow execution.
 * Helps determine which errors are retryable and how to handle them.
 */

import type { Checkpointer } from './checkpointer/interface.js';

/**
 * Types of graph execution errors
 */
export type GraphErrorType =
  | 'node_error'
  | 'timeout'
  | 'validation'
  | 'edge_error'
  | 'recovery_error'
  | 'checkpoint_error'
  | 'context_error';

/**
 * Structured error for graph execution
 */
export interface GraphError {
  /** Type of error */
  type: GraphErrorType;
  /** Node ID where the error occurred */
  nodeId: string;
  /** Human-readable error message */
  message: string;
  /** Original error stack trace */
  stack?: string;
  /** Whether this error can be retried */
  retryable: boolean;
  /** The original error that caused this */
  cause?: Error;
  /** Timestamp when the error occurred */
  timestamp: Date;
  /** Additional error metadata */
  metadata?: Record<string, unknown>;
}

/**
 * Error class for graph execution errors
 */
export class GraphExecutionError extends Error {
  readonly type: GraphErrorType;
  readonly nodeId: string;
  readonly retryable: boolean;
  readonly timestamp: Date;
  readonly metadata?: Record<string, unknown>;

  constructor(
    message: string,
    options: {
      type: GraphErrorType;
      nodeId: string;
      retryable?: boolean;
      cause?: Error;
      metadata?: Record<string, unknown>;
    }
  ) {
    super(message);
    this.name = 'GraphExecutionError';
    this.type = options.type;
    this.nodeId = options.nodeId;
    this.retryable = options.retryable ?? false;
    this.timestamp = new Date();
    if (options.metadata !== undefined) {
      this.metadata = options.metadata;
    }

    if (options.cause) {
      this.cause = options.cause;
      this.stack = `${this.stack}\n\nCaused by: ${options.cause.stack}`;
    }
  }

  /**
   * Convert to GraphError interface
   */
  toGraphError(): GraphError {
    return {
      type: this.type,
      nodeId: this.nodeId,
      message: this.message,
      ...(this.stack !== undefined && { stack: this.stack }),
      retryable: this.retryable,
      ...(this.cause !== undefined && { cause: this.cause as Error }),
      timestamp: this.timestamp,
      ...(this.metadata !== undefined && { metadata: this.metadata }),
    };
  }
}

// =============================================================================
// Error Classification
// =============================================================================

/**
 * Known retryable error patterns
 */
const RETRYABLE_ERROR_PATTERNS = [
  /timeout/i,
  /ECONNRESET/i,
  /ETIMEDOUT/i,
  /ECONNREFUSED/i,
  /ENOTFOUND/i,
  /rate.?limit/i,
  /too.?many.?requests/i,
  /503/,
  /502/,
  /504/,
  /service.?unavailable/i,
  /temporary/i,
  /transient/i,
];

/**
 * Known non-retryable error patterns
 */
const NON_RETRYABLE_ERROR_PATTERNS = [
  /invalid/i,
  /validation.?failed/i,
  /not.?found/i,
  /unauthorized/i,
  /forbidden/i,
  /400/,
  /401/,
  /403/,
  /404/,
];

/**
 * Check if an error is retryable based on its message and type
 */
export function isRetryableError(error: Error): boolean {
  const message = error.message.toLowerCase();
  const name = error.name.toLowerCase();

  // Check known non-retryable patterns first
  for (const pattern of NON_RETRYABLE_ERROR_PATTERNS) {
    if (pattern.test(message) || pattern.test(name)) {
      return false;
    }
  }

  // Check known retryable patterns
  for (const pattern of RETRYABLE_ERROR_PATTERNS) {
    if (pattern.test(message) || pattern.test(name)) {
      return true;
    }
  }

  // Check for specific error types
  if (error.name === 'TimeoutError') return true;
  if (error.name === 'NetworkError') return true;
  if (error.name === 'RetryableError') return true;

  // Default to non-retryable for safety
  return false;
}

/**
 * Classify an error into a GraphErrorType
 */
export function classifyError(error: Error, _context?: { nodeId?: string }): GraphErrorType {
  const message = error.message.toLowerCase();
  const name = error.name.toLowerCase();

  // Timeout errors
  if (
    name.includes('timeout') ||
    message.includes('timeout') ||
    message.includes('timed out')
  ) {
    return 'timeout';
  }

  // Validation errors
  if (
    name.includes('validation') ||
    message.includes('validation') ||
    name.includes('zod') ||
    message.includes('invalid')
  ) {
    return 'validation';
  }

  // Checkpoint errors
  if (
    message.includes('checkpoint') ||
    message.includes('save failed') ||
    message.includes('load failed')
  ) {
    return 'checkpoint_error';
  }

  // Recovery errors
  if (message.includes('recovery') || message.includes('resume')) {
    return 'recovery_error';
  }

  // Edge/condition errors
  if (message.includes('edge') || message.includes('condition') || message.includes('transition')) {
    return 'edge_error';
  }

  // Context errors
  if (message.includes('context') || message.includes('missing')) {
    return 'context_error';
  }

  // Default to node error
  return 'node_error';
}

// =============================================================================
// Error Handling
// =============================================================================

/**
 * Handle a node execution error
 *
 * Creates a structured GraphError and optionally saves an error checkpoint
 */
export async function handleNodeError<S>(
  error: Error,
  state: S,
  nodeId: string,
  checkpointer?: Checkpointer<S>,
  options?: {
    saveErrorCheckpoint?: boolean;
    conversationId?: string;
    executionPath?: string[];
  }
): Promise<GraphError> {
  const errorType = classifyError(error, { nodeId });
  const retryable = isRetryableError(error);

  const errorCode = (error as unknown as { code?: string }).code;
  const graphError: GraphError = {
    type: errorType,
    nodeId,
    message: error.message,
    ...(error.stack !== undefined && { stack: error.stack }),
    retryable,
    cause: error,
    timestamp: new Date(),
    metadata: {
      errorName: error.name,
      ...(errorCode !== undefined && { errorCode }),
    },
  };

  // Optionally save an error checkpoint
  if (checkpointer && options?.saveErrorCheckpoint && options?.conversationId) {
    try {
      await checkpointer.save({
        conversationId: options.conversationId,
        nodeId,
        state,
        executionPath: options.executionPath ?? [],
        metadata: {
          error: true,
          errorType,
          errorMessage: error.message,
          retryable,
        },
      });
    } catch {
      // Ignore checkpoint errors during error handling
    }
  }

  return graphError;
}

/**
 * Create an error handler function with preset configuration
 */
export function createErrorHandler<S>(options: {
  checkpointer?: Checkpointer<S>;
  saveErrorCheckpoints?: boolean;
  onError?: (error: GraphError) => void;
}): (error: Error, state: S, nodeId: string, context?: {
  conversationId?: string;
  executionPath?: string[];
}) => Promise<GraphError> {
  return async (error, state, nodeId, context) => {
    const handleOptions: {
      saveErrorCheckpoint?: boolean;
      conversationId?: string;
      executionPath?: string[];
    } = {};

    if (options.saveErrorCheckpoints !== undefined) {
      handleOptions.saveErrorCheckpoint = options.saveErrorCheckpoints;
    }
    if (context?.conversationId !== undefined) {
      handleOptions.conversationId = context.conversationId;
    }
    if (context?.executionPath !== undefined) {
      handleOptions.executionPath = context.executionPath;
    }

    const graphError = await handleNodeError(
      error,
      state,
      nodeId,
      options.checkpointer,
      Object.keys(handleOptions).length > 0 ? handleOptions : undefined
    );

    if (options.onError) {
      options.onError(graphError);
    }

    return graphError;
  };
}

// =============================================================================
// Error Recovery Suggestions
// =============================================================================

/**
 * Recovery suggestion for an error
 */
export interface RecoverySuggestion {
  /** Type of recovery action */
  action: 'retry' | 'skip' | 'restart' | 'rollback' | 'fail';
  /** Human-readable description */
  description: string;
  /** Node to resume from (for rollback) */
  resumeNode?: string;
  /** Delay before retry (ms) */
  retryDelay?: number;
}

/**
 * Get a recovery suggestion for an error
 */
export function getRecoverySuggestion(error: GraphError): RecoverySuggestion {
  switch (error.type) {
    case 'timeout':
      return {
        action: 'retry',
        description: 'Retry the operation with increased timeout',
        retryDelay: 1000,
      };

    case 'node_error':
      if (error.retryable) {
        return {
          action: 'retry',
          description: 'Retry the failed node',
          retryDelay: 500,
        };
      }
      return {
        action: 'fail',
        description: 'Node execution failed with non-retryable error',
      };

    case 'validation':
      return {
        action: 'fail',
        description: 'State validation failed - check node output',
      };

    case 'edge_error':
      return {
        action: 'fail',
        description: 'Edge condition evaluation failed',
      };

    case 'checkpoint_error':
      return {
        action: 'skip',
        description: 'Checkpoint operation failed - continue without checkpoint',
      };

    case 'recovery_error':
      return {
        action: 'restart',
        description: 'Recovery failed - restart from beginning',
      };

    case 'context_error':
      return {
        action: 'fail',
        description: 'Execution context is invalid',
      };

    default:
      return {
        action: 'fail',
        description: 'Unknown error occurred',
      };
  }
}

// =============================================================================
// Error Aggregation
// =============================================================================

/**
 * Aggregated errors from graph execution
 */
export interface ErrorAggregation {
  /** Total number of errors */
  total: number;
  /** Errors by type */
  byType: Record<GraphErrorType, GraphError[]>;
  /** Errors by node */
  byNode: Record<string, GraphError[]>;
  /** Number of retryable errors */
  retryableCount: number;
  /** First error that occurred */
  first: GraphError | null;
  /** Last error that occurred */
  last: GraphError | null;
}

/**
 * Aggregate multiple errors
 */
export function aggregateErrors(errors: GraphError[]): ErrorAggregation {
  const byType: Record<GraphErrorType, GraphError[]> = {
    node_error: [],
    timeout: [],
    validation: [],
    edge_error: [],
    recovery_error: [],
    checkpoint_error: [],
    context_error: [],
  };

  const byNode: Record<string, GraphError[]> = {};
  let retryableCount = 0;

  for (const error of errors) {
    byType[error.type].push(error);

    let nodeErrors = byNode[error.nodeId];
    if (!nodeErrors) {
      nodeErrors = [];
      byNode[error.nodeId] = nodeErrors;
    }
    nodeErrors.push(error);

    if (error.retryable) {
      retryableCount++;
    }
  }

  // Sort by timestamp
  const sorted = [...errors].sort(
    (a, b) => a.timestamp.getTime() - b.timestamp.getTime()
  );

  return {
    total: errors.length,
    byType,
    byNode,
    retryableCount,
    first: sorted[0] ?? null,
    last: sorted[sorted.length - 1] ?? null,
  };
}

// =============================================================================
// Error Boundary
// =============================================================================

/**
 * Error boundary that catches and handles errors during execution
 */
export async function withErrorBoundary<T, S>(
  fn: () => Promise<T>,
  options: {
    nodeId: string;
    state: S;
    onError?: (error: GraphError) => void;
    fallback?: T;
    checkpointer?: Checkpointer<S>;
    conversationId?: string;
    executionPath?: string[];
  }
): Promise<{ success: true; result: T } | { success: false; error: GraphError }> {
  try {
    const result = await fn();
    return { success: true, result };
  } catch (error) {
    const handleOptions: {
      saveErrorCheckpoint?: boolean;
      conversationId?: string;
      executionPath?: string[];
    } = {
      saveErrorCheckpoint: !!options.checkpointer,
    };

    if (options.conversationId !== undefined) {
      handleOptions.conversationId = options.conversationId;
    }
    if (options.executionPath !== undefined) {
      handleOptions.executionPath = options.executionPath;
    }

    const graphError = await handleNodeError(
      error instanceof Error ? error : new Error(String(error)),
      options.state,
      options.nodeId,
      options.checkpointer,
      handleOptions
    );

    if (options.onError) {
      options.onError(graphError);
    }

    return { success: false, error: graphError };
  }
}

/**
 * Create a reusable error boundary
 */
export function createErrorBoundary<S>(config: {
  checkpointer?: Checkpointer<S>;
  onError?: (error: GraphError) => void;
}): <T>(
  fn: () => Promise<T>,
  context: {
    nodeId: string;
    state: S;
    conversationId?: string;
    executionPath?: string[];
  }
) => Promise<{ success: true; result: T } | { success: false; error: GraphError }> {
  return async (fn, context) => {
    const opts: {
      nodeId: string;
      state: S;
      onError?: (error: GraphError) => void;
      checkpointer?: Checkpointer<S>;
      conversationId?: string;
      executionPath?: string[];
    } = {
      nodeId: context.nodeId,
      state: context.state,
    };

    if (config.checkpointer !== undefined) {
      opts.checkpointer = config.checkpointer;
    }
    if (config.onError !== undefined) {
      opts.onError = config.onError;
    }
    if (context.conversationId !== undefined) {
      opts.conversationId = context.conversationId;
    }
    if (context.executionPath !== undefined) {
      opts.executionPath = context.executionPath;
    }

    return withErrorBoundary(fn, opts);
  };
}
