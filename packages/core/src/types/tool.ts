/**
 * Tool Entity
 * Represents a tool that can be called by the agent
 */

import { z } from "zod";

// =============================================================================
// Tool Entity
// =============================================================================

export const ToolSchema = z.object({
	description: z.string().min(1).max(1024),
	execute: z.function(),
	metadata: z.record(z.string(), z.unknown()).optional(),
	name: z.string().min(1).max(64),
	parameters: z.any(), // Zod schema
});

/**
 * Tool type with precise generic parameters
 *
 * Uses method syntax for execute() which is bivariant in TypeScript,
 * allowing Tool<SpecificParams, SpecificReturn> to be assigned to Tool<unknown, unknown>
 * while preserving precise type information at the definition site.
 */
export interface Tool<TParams = unknown, TReturn = unknown> {
	name: string;
	description: string;
	parameters: z.ZodTypeAny;
	/**
	 * Execute the tool with validated parameters
	 * Method syntax enables bivariance for array storage compatibility
	 */
	execute(params: TParams, context: ToolContext): Promise<TReturn>;
	metadata?: Record<string, unknown> | import("./metadata.js").ToolMetadata;
}

/**
 * Type guard to check if a Zod schema is an object schema with shape
 */
export function isObjectSchema(
	schema: z.ZodType<unknown>,
): schema is z.ZodObject<z.ZodRawShape> {
	return (
		"_def" in schema &&
		typeof (schema as z.ZodObject<z.ZodRawShape>).shape === "object"
	);
}

/**
 * Get the shape of a tool's parameters schema
 * All tools use z.object() which has a shape property
 * Returns undefined if the schema doesn't have a shape (shouldn't happen for valid tools)
 *
 * Note: Returns Readonly<Record<string, unknown>> because Zod v4's internal types
 * are not directly compatible with the public ZodType interface.
 */
export function getToolParameterShape(
	tool: Tool,
): Readonly<Record<string, unknown>> | undefined {
	if (isObjectSchema(tool.parameters)) {
		return tool.parameters.shape;
	}
	return undefined;
}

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
	error: z
		.object({
			code: z.string().optional(),
			message: z.string(),
		})
		.optional(),
	executionTimeMs: z.number().nonnegative(),
	result: z.unknown(),
	toolCallId: z.string(),
	toolName: z.string(),
});

export type ToolResult = z.infer<typeof ToolResultSchema>;

// =============================================================================
// Tool Definition Builder
// =============================================================================

export interface ToolDefinition<TParams, TReturn> {
	name: string;
	description: string;
	parameters: z.ZodTypeAny;
	execute: (params: TParams, context: ToolContext) => Promise<TReturn>;
	metadata?: Record<string, unknown>;
}

/**
 * Define a tool for the agent
 *
 * @param definition - Tool definition with full type inference
 * @returns Tool instance with precise generic types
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
 * // lookupOrder has type: Tool<{ orderId: string }, { orderId: string; status: string; trackingNumber: string }>
 * ```
 */
export function defineTool<
	TSchema extends z.ZodTypeAny,
	TReturn,
>(
	definition: {
		name: string;
		description: string;
		parameters: TSchema;
		execute: (params: z.infer<TSchema>, context: ToolContext) => Promise<TReturn>;
		metadata?: Record<string, unknown>;
	},
): Tool<z.infer<TSchema>, TReturn> {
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
		throw new Error("Tool description is too long. Maximum 1024 characters.");
	}

	// Return with precise type - bivariant method syntax allows array storage
	return definition as Tool<z.infer<TSchema>, TReturn>;
}
