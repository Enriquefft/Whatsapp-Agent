/**
 * T096: Node retry logic
 *
 * Provides retry functionality with exponential backoff and jitter
 * for handling transient failures in node execution.
 */

import type { RetryPolicy } from './node.js';

/**
 * Default retry policy with sensible defaults
 */
export const defaultRetryPolicy: RetryPolicy = {
  maxAttempts: 3,
  backoffMs: 100,
  backoffMultiplier: 2,
  maxBackoffMs: 5000,
};

/**
 * Error that indicates retry was exhausted
 */
export class RetryExhaustedError extends Error {
  constructor(
    message: string,
    public readonly lastError: Error,
    public readonly attempts: number,
    public readonly policy: RetryPolicy
  ) {
    super(message);
    this.name = 'RetryExhaustedError';
  }
}

/**
 * Information about a retry attempt
 */
export interface RetryAttemptInfo {
  /** Current attempt number (1-based) */
  attempt: number;
  /** Maximum attempts allowed */
  maxAttempts: number;
  /** The error that triggered this retry */
  error: Error;
  /** Delay in ms before next attempt */
  delayMs: number;
  /** Whether this is the last attempt */
  isLastAttempt: boolean;
}

/**
 * Callback for retry events
 */
export type OnRetryCallback = (info: RetryAttemptInfo) => void | Promise<void>;

/**
 * Options for retry execution
 */
export interface RetryOptions {
  /** Callback invoked before each retry */
  onRetry?: OnRetryCallback;
  /** Abort signal for cancellation */
  signal?: AbortSignal;
  /** Custom function to determine if error is retryable */
  isRetryable?: (error: Error) => boolean;
}

/**
 * Calculate delay for a specific attempt with exponential backoff and jitter
 */
export function calculateBackoff(
  attempt: number,
  policy: RetryPolicy
): number {
  const { backoffMs, backoffMultiplier = 2, maxBackoffMs = 30000 } = policy;

  // Calculate base exponential backoff
  const exponentialDelay = backoffMs * Math.pow(backoffMultiplier, attempt - 1);

  // Cap at maximum
  const cappedDelay = Math.min(exponentialDelay, maxBackoffMs);

  // Add jitter (±25%) to prevent thundering herd
  const jitter = cappedDelay * 0.25 * (Math.random() * 2 - 1);

  return Math.max(0, Math.round(cappedDelay + jitter));
}

/**
 * Check if an error is retryable based on policy
 */
export function isRetryableError(
  error: Error,
  policy: RetryPolicy
): boolean {
  // Check against retryable error patterns if specified
  if (policy.retryableErrors && policy.retryableErrors.length > 0) {
    const errorString = `${error.name}: ${error.message}`;
    return policy.retryableErrors.some((pattern) =>
      errorString.toLowerCase().includes(pattern.toLowerCase())
    );
  }

  // Check against non-retryable error patterns if specified
  if (policy.nonRetryableErrors && policy.nonRetryableErrors.length > 0) {
    const errorString = `${error.name}: ${error.message}`;
    const isNonRetryable = policy.nonRetryableErrors.some((pattern) =>
      errorString.toLowerCase().includes(pattern.toLowerCase())
    );
    // If it matches non-retryable pattern, don't retry
    // Otherwise, retry all errors
    return !isNonRetryable;
  }

  // Default: when a retry policy is specified, retry all errors
  // (This allows tests/users to simply define maxAttempts without filtering)
  return true;
}

/**
 * Sleep for a specified duration with optional abort signal
 */
async function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new Error('Operation aborted'));
      return;
    }

    const timer = setTimeout(resolve, ms);

    signal?.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(new Error('Operation aborted'));
    });
  });
}

/**
 * Execute a function with retry logic
 *
 * @example
 * ```typescript
 * const result = await executeWithRetry(
 *   () => fetchData(),
 *   { maxAttempts: 3, backoffMs: 100, backoffMultiplier: 2 },
 *   (info) => console.log(`Retry ${info.attempt}/${info.maxAttempts}`)
 * );
 * ```
 */
export async function executeWithRetry<T>(
  fn: () => Promise<T>,
  policy: RetryPolicy,
  onRetry?: OnRetryCallback
): Promise<T> {
  const options: RetryOptions = {};
  if (onRetry !== undefined) {
    options.onRetry = onRetry;
  }
  return executeWithRetryOptions(fn, policy, options);
}

/**
 * Execute a function with retry logic and full options
 */
export async function executeWithRetryOptions<T>(
  fn: () => Promise<T>,
  policy: RetryPolicy,
  options: RetryOptions = {}
): Promise<T> {
  const { onRetry, signal, isRetryable } = options;
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= policy.maxAttempts; attempt++) {
    // Check for abort before each attempt
    if (signal?.aborted) {
      throw new Error('Operation aborted');
    }

    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;

      // Check if we should retry
      const shouldRetry =
        attempt < policy.maxAttempts &&
        (isRetryable
          ? isRetryable(lastError)
          : isRetryableError(lastError, policy));

      if (!shouldRetry) {
        break;
      }

      // Calculate delay for next attempt
      const delayMs = calculateBackoff(attempt, policy);

      // Invoke retry callback
      if (onRetry) {
        await onRetry({
          attempt,
          maxAttempts: policy.maxAttempts,
          error: lastError,
          delayMs,
          isLastAttempt: attempt === policy.maxAttempts - 1,
        });
      }

      // Wait before retry
      await sleep(delayMs, signal);
    }
  }

  // All retries exhausted
  throw new RetryExhaustedError(
    `Retry exhausted after ${policy.maxAttempts} attempts: ${lastError?.message}`,
    lastError!,
    policy.maxAttempts,
    policy
  );
}

/**
 * Create a retry policy with custom configuration
 */
export function createRetryPolicy(
  config: Partial<RetryPolicy>
): RetryPolicy {
  return {
    ...defaultRetryPolicy,
    ...config,
  };
}

/**
 * Retry policy presets for common scenarios
 */
export const retryPresets = {
  /** Quick retry for fast operations */
  quick: createRetryPolicy({
    maxAttempts: 3,
    backoffMs: 50,
    backoffMultiplier: 2,
    maxBackoffMs: 500,
  }),

  /** Standard retry for API calls */
  standard: createRetryPolicy({
    maxAttempts: 3,
    backoffMs: 100,
    backoffMultiplier: 2,
    maxBackoffMs: 5000,
  }),

  /** Aggressive retry for critical operations */
  aggressive: createRetryPolicy({
    maxAttempts: 5,
    backoffMs: 200,
    backoffMultiplier: 2,
    maxBackoffMs: 30000,
  }),

  /** No retry - fail immediately */
  none: createRetryPolicy({
    maxAttempts: 1,
    backoffMs: 0,
  }),

  /** LLM-specific retry (handles rate limits) */
  llm: createRetryPolicy({
    maxAttempts: 3,
    backoffMs: 1000,
    backoffMultiplier: 2,
    maxBackoffMs: 60000,
    retryableErrors: ['rate limit', '429', 'too many requests', 'timeout'],
  }),
};

/**
 * Wrap a function with retry logic
 */
export function withRetry<T extends (...args: any[]) => Promise<any>>(
  fn: T,
  policy: RetryPolicy,
  options?: Omit<RetryOptions, 'signal'>
): T {
  return ((...args: Parameters<T>): ReturnType<T> => {
    return executeWithRetryOptions(() => fn(...args), policy, options) as ReturnType<T>;
  }) as unknown as T;
}

/**
 * Result of a retry operation with metadata
 */
export interface RetryResult<T> {
  /** The result value */
  value: T;
  /** Number of attempts made */
  attempts: number;
  /** Total time spent (including delays) */
  totalTimeMs: number;
  /** Whether any retries occurred */
  retried: boolean;
}

/**
 * Execute with retry and return metadata about the operation
 */
export async function executeWithRetryMetadata<T>(
  fn: () => Promise<T>,
  policy: RetryPolicy,
  options: RetryOptions = {}
): Promise<RetryResult<T>> {
  const startTime = Date.now();
  let attempts = 0;

  const wrappedOnRetry: OnRetryCallback = async (info) => {
    if (options.onRetry) {
      await options.onRetry(info);
    }
  };

  const wrappedFn = async () => {
    attempts++;
    return fn();
  };

  const value = await executeWithRetryOptions(wrappedFn, policy, {
    ...options,
    onRetry: wrappedOnRetry,
  });

  return {
    value,
    attempts,
    totalTimeMs: Date.now() - startTime,
    retried: attempts > 1,
  };
}
