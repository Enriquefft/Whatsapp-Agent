/**
 * Tool Execution Engine
 * Executes tools with parameter validation, timeout, and error handling
 */

import type { ToolContext, ToolResult } from "../types/tool.js";
import type { ToolRegistry } from "./registry.js";
import type { Message } from "../types/message.js";
import { ProvenanceValidator, ParameterClarificationRequiredError } from "./validation/provenance-validator.js";

/**
 * Tool execution options
 */
export interface ExecuteOptions {
  timeout?: number; // Timeout in milliseconds
  retries?: number; // Number of retries on failure
  conversationHistory?: Message[]; // Conversation history for parameter extraction
}

/**
 * Tool executor
 */
export class ToolExecutor {
  private provenanceValidator: ProvenanceValidator;

  constructor(private registry: ToolRegistry) {
    this.provenanceValidator = new ProvenanceValidator();
  }

  /**
   * Execute a tool
   *
   * @param toolName - Name of the tool to execute
   * @param parameters - Tool parameters
   * @param context - Execution context
   * @param options - Execution options
   * @returns Tool result
   */
  async execute(
    toolName: string,
    parameters: unknown,
    context: ToolContext,
    options: ExecuteOptions = {}
  ): Promise<ToolResult> {
    const startTime = Date.now();
    const toolCallId = crypto.randomUUID();

    try {
      // Get tool from registry
      const tool = this.registry.get(toolName);
      if (!tool) {
        throw new Error(`Tool "${toolName}" not found`);
      }

      // Validate parameter provenance if conversation history is provided
      let params = parameters;
      if (options.conversationHistory) {
        const validation = await this.provenanceValidator.validate(
          tool,
          parameters as Record<string, unknown>,
          options.conversationHistory
        );

        if (!validation.valid) {
          // Throw special error that handler can catch for clarification
          const errorDetails: {
            toolName: string;
            missingParams: typeof validation.missingParams;
            extractedParams?: Record<string, unknown>;
          } = {
            toolName,
            missingParams: validation.missingParams,
          };
          if (validation.extractedParams !== undefined) {
            errorDetails.extractedParams = validation.extractedParams;
          }
          throw new ParameterClarificationRequiredError(errorDetails);
        }

        // Merge extracted parameters with proposed parameters
        if (validation.extractedParams) {
          params = {
            ...(parameters as object),
            ...validation.extractedParams,
          };
        }
      }

      // Validate parameters
      const validatedParams = tool.parameters.parse(params);

      // Execute with timeout
      const timeout = options.timeout ?? 30000; // Default 30 seconds
      const result = await this.executeWithTimeout(
        () => tool.execute(validatedParams, context),
        timeout
      );

      const executionTimeMs = Date.now() - startTime;

      return {
        toolCallId,
        toolName,
        result,
        executionTimeMs,
      };
    } catch (error) {
      const executionTimeMs = Date.now() - startTime;

      // Handle retries
      if (options.retries && options.retries > 0) {
        return this.execute(
          toolName,
          parameters,
          context,
          { ...options, retries: options.retries - 1 }
        );
      }

      return {
        toolCallId,
        toolName,
        result: null,
        error: {
          message: error instanceof Error ? error.message : String(error),
          code: error instanceof Error ? error.name : "UNKNOWN_ERROR",
        },
        executionTimeMs,
      };
    }
  }

  /**
   * Execute multiple tools in parallel
   *
   * @param calls - Array of tool calls
   * @param context - Execution context
   * @param options - Execution options
   * @returns Array of tool results
   */
  async executeMany(
    calls: Array<{ name: string; parameters: unknown }>,
    context: ToolContext,
    options: ExecuteOptions = {}
  ): Promise<ToolResult[]> {
    return Promise.all(calls.map((call) => this.execute(call.name, call.parameters, context, options)));
  }

  /**
   * Execute with timeout
   */
  private async executeWithTimeout<T>(
    fn: () => Promise<T>,
    timeoutMs: number
  ): Promise<T> {
    return Promise.race([
      fn(),
      new Promise<T>((_, reject) =>
        setTimeout(() => reject(new Error(`Tool execution timeout after ${timeoutMs}ms`)), timeoutMs)
      ),
    ]);
  }
}

/**
 * Create a tool executor
 *
 * @param registry - Tool registry
 * @returns Tool executor instance
 *
 * @example
 * ```typescript
 * import { createToolExecutor, createToolRegistry } from "whatsagent";
 *
 * const registry = createToolRegistry([lookupOrderTool]);
 * const executor = createToolExecutor(registry);
 *
 * const result = await executor.execute(
 *   "lookup_order",
 *   { orderId: "ORD-123" },
 *   { conversationId: "conv-456", userId: "user-789", channel: "text" }
 * );
 * ```
 */
export function createToolExecutor(registry: ToolRegistry): ToolExecutor {
  return new ToolExecutor(registry);
}

// Re-export provenance error for handler usage
export { ParameterClarificationRequiredError } from "./validation/provenance-validator.js";
