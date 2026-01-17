/**
 * Kapso Webhook Error Handling
 * Standardized error types and response handling
 */

import type { ParsedWebhookEvent } from "./types.js";

/**
 * Webhook error types
 */
export enum WebhookErrorType {
  /** Invalid signature */
  INVALID_SIGNATURE = "INVALID_SIGNATURE",

  /** Invalid payload structure */
  INVALID_PAYLOAD = "INVALID_PAYLOAD",

  /** Missing required headers */
  MISSING_HEADERS = "MISSING_HEADERS",

  /** Event processing timeout */
  PROCESSING_TIMEOUT = "PROCESSING_TIMEOUT",

  /** Handler execution error */
  HANDLER_ERROR = "HANDLER_ERROR",

  /** Unknown error */
  UNKNOWN = "UNKNOWN",
}

/**
 * Webhook processing error
 */
export class WebhookError extends Error {
  constructor(
    message: string,
    public readonly type: WebhookErrorType,
    public readonly statusCode: number = 500,
    public readonly details?: Record<string, unknown>
  ) {
    super(message);
    this.name = "WebhookError";
    Error.captureStackTrace(this, this.constructor);
  }

  /**
   * Convert to JSON response
   */
  toJSON(): Record<string, unknown> {
    return {
      error: this.type,
      message: this.message,
      details: this.details,
    };
  }

  /**
   * Create HTTP Response
   */
  toResponse(): Response {
    return new Response(JSON.stringify(this.toJSON()), {
      status: this.statusCode,
      headers: { "Content-Type": "application/json" },
    });
  }

  /**
   * Create invalid signature error
   */
  static invalidSignature(): WebhookError {
    return new WebhookError(
      "Invalid webhook signature",
      WebhookErrorType.INVALID_SIGNATURE,
      401
    );
  }

  /**
   * Create invalid payload error
   */
  static invalidPayload(details?: Record<string, unknown>): WebhookError {
    return new WebhookError(
      "Invalid webhook payload structure",
      WebhookErrorType.INVALID_PAYLOAD,
      400,
      details
    );
  }

  /**
   * Create missing headers error
   */
  static missingHeaders(missing: string[]): WebhookError {
    return new WebhookError(
      `Missing required headers: ${missing.join(", ")}`,
      WebhookErrorType.MISSING_HEADERS,
      400,
      { missing }
    );
  }

  /**
   * Create processing timeout error
   */
  static timeout(timeoutMs: number): WebhookError {
    return new WebhookError(
      `Webhook processing timed out after ${timeoutMs}ms`,
      WebhookErrorType.PROCESSING_TIMEOUT,
      500,
      { timeoutMs }
    );
  }

  /**
   * Create handler error
   */
  static handlerError(error: Error, event?: ParsedWebhookEvent): WebhookError {
    return new WebhookError(
      `Handler execution failed: ${error.message}`,
      WebhookErrorType.HANDLER_ERROR,
      500,
      {
        originalError: error.message,
        stack: error.stack,
        event: event ? { type: event.type, id: "id" in event ? event.id : undefined } : undefined,
      }
    );
  }

  /**
   * Create unknown error
   */
  static unknown(error: unknown): WebhookError {
    const message = error instanceof Error ? error.message : String(error);
    const stack = error instanceof Error ? error.stack : undefined;

    return new WebhookError(
      `Unknown error: ${message}`,
      WebhookErrorType.UNKNOWN,
      500,
      { originalError: message, stack }
    );
  }
}

/**
 * Error handler configuration
 */
export interface ErrorHandlerConfig {
  /**
   * Log errors to console
   * Default: true
   */
  logErrors?: boolean;

  /**
   * Include error details in response
   * Default: false (for security)
   */
  includeDetails?: boolean;

  /**
   * Custom error logger
   */
  logger?: (error: WebhookError) => void;

  /**
   * Error reporting hook (e.g., Sentry, Datadog)
   */
  onError?: (error: WebhookError) => void | Promise<void>;
}

/**
 * Webhook error handler
 */
export class WebhookErrorHandler {
  constructor(private config: ErrorHandlerConfig = {}) {}

  /**
   * Handle error and create response
   */
  handle(error: unknown): Response {
    const webhookError = error instanceof WebhookError
      ? error
      : WebhookError.unknown(error);

    // Log error
    if (this.config.logErrors !== false) {
      if (this.config.logger) {
        this.config.logger(webhookError);
      } else {
        console.error(`[WebhookError] ${webhookError.type}:`, webhookError.message);
        if (webhookError.details) {
          console.error("Details:", webhookError.details);
        }
      }
    }

    // Report error
    if (this.config.onError) {
      try {
        void this.config.onError(webhookError);
      } catch (reportError) {
        console.error("Error reporting failed:", reportError);
      }
    }

    // Create response
    if (this.config.includeDetails) {
      return webhookError.toResponse();
    }

    // Return minimal error response
    return new Response(
      JSON.stringify({
        error: webhookError.type,
        message: webhookError.message,
      }),
      {
        status: webhookError.statusCode,
        headers: { "Content-Type": "application/json" },
      }
    );
  }

  /**
   * Wrap async function with error handling
   */
  wrap<T extends (...args: unknown[]) => Promise<Response>>(
    fn: T
  ): (...args: Parameters<T>) => Promise<Response> {
    return async (...args: Parameters<T>): Promise<Response> => {
      try {
        return await fn(...args);
      } catch (error) {
        return this.handle(error);
      }
    };
  }
}

/**
 * Create error handler instance
 */
export function createErrorHandler(config?: ErrorHandlerConfig): WebhookErrorHandler {
  return new WebhookErrorHandler(config);
}

/**
 * Execute with timeout
 */
export async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number
): Promise<T> {
  const timeout = new Promise<never>((_, reject) => {
    setTimeout(() => {
      reject(WebhookError.timeout(timeoutMs));
    }, timeoutMs);
  });

  return Promise.race([promise, timeout]);
}

/**
 * Safe JSON parse that throws WebhookError
 */
export function safeJsonParse<T = unknown>(text: string): T {
  try {
    return JSON.parse(text) as T;
  } catch (error) {
    throw WebhookError.invalidPayload({
      reason: "Invalid JSON",
      error: error instanceof Error ? error.message : String(error),
    });
  }
}
