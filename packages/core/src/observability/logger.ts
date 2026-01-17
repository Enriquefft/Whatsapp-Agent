/**
 * Logger Factory
 * Structured JSON logging with PII redaction
 */

export type LogLevel = "debug" | "info" | "warn" | "error";

export interface LogContext {
  conversationId?: string;
  userId?: string;
  tenantId?: string;
  agentId?: string;
  [key: string]: unknown;
}

export interface LoggerOptions {
  level?: LogLevel;
  redact?: string[]; // Fields to redact
  prettyPrint?: boolean;
}

/**
 * Logger interface
 */
export interface Logger {
  debug(message: string, context?: LogContext): void;
  info(message: string, context?: LogContext): void;
  warn(message: string, context?: LogContext): void;
  error(message: string, error?: Error, context?: LogContext): void;
  child(context: LogContext): Logger;
}

/**
 * Default fields to redact (PII)
 */
const DEFAULT_REDACT_FIELDS = [
  "password",
  "token",
  "apiKey",
  "api_key",
  "secret",
  "authorization",
  "credit_card",
  "creditCard",
  "ssn",
  "phone",
  "email",
];

/**
 * Simple console logger with JSON output
 */
class ConsoleLogger implements Logger {
  private baseContext: LogContext = {};
  private redactFields: Set<string>;

  constructor(private options: LoggerOptions = {}) {
    this.redactFields = new Set([
      ...DEFAULT_REDACT_FIELDS,
      ...(options.redact || []),
    ]);
  }

  debug(message: string, context?: LogContext): void {
    this.log("debug", message, context);
  }

  info(message: string, context?: LogContext): void {
    this.log("info", message, context);
  }

  warn(message: string, context?: LogContext): void {
    this.log("warn", message, context);
  }

  error(message: string, error?: Error, context?: LogContext): void {
    this.log("error", message, {
      ...context,
      error: error
        ? {
            name: error.name,
            message: error.message,
            stack: error.stack,
          }
        : undefined,
    });
  }

  child(context: LogContext): Logger {
    const childLogger = new ConsoleLogger(this.options);
    childLogger.baseContext = { ...this.baseContext, ...context };
    childLogger.redactFields = this.redactFields;
    return childLogger;
  }

  private log(level: LogLevel, message: string, context?: LogContext): void {
    // Skip if log level is too low
    const levels: LogLevel[] = ["debug", "info", "warn", "error"];
    const currentLevelIndex = levels.indexOf(this.options.level || "info");
    const messageLevelIndex = levels.indexOf(level);

    if (messageLevelIndex < currentLevelIndex) {
      return;
    }

    const logEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      ...this.baseContext,
      ...this.redactContext(context || {}),
    };

    if (this.options.prettyPrint) {
      console[level === "debug" ? "log" : level](
        `[${logEntry.timestamp}] ${level.toUpperCase()}: ${message}`,
        context
      );
    } else {
      console.log(JSON.stringify(logEntry));
    }
  }

  private redactContext(context: LogContext): LogContext {
    const redacted: LogContext = {};

    for (const [key, value] of Object.entries(context)) {
      if (this.redactFields.has(key.toLowerCase())) {
        redacted[key] = "[REDACTED]";
      } else if (typeof value === "object" && value !== null && !Array.isArray(value)) {
        redacted[key] = this.redactContext(value as LogContext);
      } else {
        redacted[key] = value;
      }
    }

    return redacted;
  }
}

/**
 * Create a logger instance
 *
 * @param options - Logger options
 * @returns Logger instance
 *
 * @example
 * ```typescript
 * import { createLogger } from "whatsagent";
 *
 * const logger = createLogger({
 *   level: "info",
 *   prettyPrint: process.env.NODE_ENV !== "production",
 * });
 *
 * logger.info("Agent started", { agentId: "agent-123" });
 * logger.error("Failed to process message", error, { conversationId: "conv-456" });
 * ```
 */
export function createLogger(options: LoggerOptions = {}): Logger {
  return new ConsoleLogger(options);
}
