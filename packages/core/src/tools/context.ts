/**
 * Tool Context Builder
 * Creates execution context for tools
 */

import type { ToolContext } from "../types/tool.js";

/**
 * Build tool context from conversation and message information
 *
 * @param params - Context parameters
 * @returns Tool context
 *
 * @example
 * ```typescript
 * import { buildToolContext } from "whatsagent";
 *
 * const context = buildToolContext({
 *   conversationId: "conv-123",
 *   userId: "user-456",
 *   tenantId: "tenant-789",
 *   channel: "text",
 * });
 * ```
 */
export function buildToolContext(params: {
  conversationId: string;
  userId: string;
  tenantId?: string;
  channel: "text" | "voice";
  metadata?: Record<string, unknown>;
}): ToolContext {
  const result: ToolContext = {
    conversationId: params.conversationId,
    userId: params.userId,
    channel: params.channel,
  };
  if (params.tenantId !== undefined) {
    result.tenantId = params.tenantId;
  }
  if (params.metadata !== undefined) {
    result.metadata = params.metadata;
  }
  return result;
}

/**
 * Merge additional metadata into existing context
 *
 * @param context - Existing context
 * @param metadata - Additional metadata
 * @returns New context with merged metadata
 */
export function mergeToolContext(
  context: ToolContext,
  metadata: Record<string, unknown>
): ToolContext {
  return {
    ...context,
    metadata: {
      ...context.metadata,
      ...metadata,
    },
  };
}
