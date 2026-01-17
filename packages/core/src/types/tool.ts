/**
 * Tool Entity
 * Represents a tool that can be called by the agent
 */

import { z } from "zod";

// =============================================================================
// Tool Entity
// =============================================================================

export const ToolSchema = z.object({
    name: z.string().min(1).max(64),
    description: z.string().min(1).max(1024),
    parameters: z.any(), // Zod schema
    execute: z.function(),
    metadata: z.record(z.string(), z.unknown()).optional(),
});

export type Tool<TParams = unknown, TReturn = unknown> = {
    name: string;
    description: string;
    parameters: z.ZodType<TParams>;
    execute: (params: TParams, context: ToolContext) => Promise<TReturn>;
    metadata?: Record<string, unknown>;
};

// =============================================================================
// Tool Context
// =============================================================================

export interface ToolContext {
    conversationId: string;
    userId: string;
    tenantId?: string;
    channel: "text" | "voice";
    metadata?: Record<string, unknown>;
}

// =============================================================================
// Tool Result
// =============================================================================

export const ToolResultSchema = z.object({
    toolCallId: z.string(),
    toolName: z.string(),
    result: z.unknown(),
    error: z
        .object({
            message: z.string(),
            code: z.string().optional(),
        })
        .optional(),
    executionTimeMs: z.number().nonnegative(),
});

export type ToolResult = z.infer<typeof ToolResultSchema>;

// =============================================================================
// Tool Definition Builder
// =============================================================================

export interface ToolDefinition<TParams, TReturn> {
    name: string;
    description: string;
    parameters: z.ZodType<TParams>;
    execute: (params: TParams, context: ToolContext) => Promise<TReturn>;
    metadata?: Record<string, unknown>;
}

/**
 * Define a tool for the agent
 *
 * @param definition - Tool definition
 * @returns Tool instance
 *
 * @example
 * ```typescript
 * import { defineTool } from "whatsagent";
 * import { z } from "zod";
 *
 * const lookupOrder = defineTool({
 *   name: "lookup_order",
 *   description: "Look up order status by order ID",
 *   parameters: z.object({
 *     orderId: z.string(),
 *   }),
 *   execute: async ({ orderId }, context) => {
 *     // Database query here
 *     return {
 *       orderId,
 *       status: "shipped",
 *       trackingNumber: "1Z999AA10123456784",
 *     };
 *   },
 * });
 * ```
 */
export function defineTool<TParams, TReturn>(
    definition: ToolDefinition<TParams, TReturn>,
): Tool<TParams, TReturn> {
    // Validate tool name
    if (!/^[a-zA-Z0-9_-]+$/.test(definition.name)) {
        throw new Error(
            `Tool name "${definition.name}" is invalid. Must contain only letters, numbers, hyphens, and underscores.`,
        );
    }

    if (definition.name.length > 64) {
        throw new Error(
            `Tool name "${definition.name}" is too long. Maximum 64 characters.`,
        );
    }

    if (definition.description.length > 1024) {
        throw new Error(`Tool description is too long. Maximum 1024 characters.`);
    }

    return definition as Tool<TParams, TReturn>;
}
