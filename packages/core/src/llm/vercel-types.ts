/**
 * Vercel AI SDK Integration Types
 * Proper typing for Vercel AI SDK responses to eliminate type casting
 */

import { z } from "zod";

// =============================================================================
// Vercel AI SDK Response Types
// =============================================================================

/**
 * Token usage information from Vercel AI SDK
 */
export interface VercelAIUsage {
	promptTokens: number;
	completionTokens: number;
	totalTokens: number;
}

/**
 * Text content part in Vercel AI SDK response
 */
export interface VercelAITextContent {
	type: "text";
	text: string;
}

/**
 * Tool call content part in Vercel AI SDK response
 */
export interface VercelAIToolCall {
	type: "tool-call";
	toolCall: {
		id: string;
		name: string;
		args: Record<string, unknown>;
	};
}

/**
 * Content part type union
 */
export type VercelAIContent = VercelAITextContent | VercelAIToolCall;

/**
 * Vercel AI SDK response structure
 */
export interface VercelAIResponse {
	content: VercelAIContent[];
	usage?: VercelAIUsage;
	finishReason?: "stop" | "length" | "content-filter" | "error";
}

/**
 * Vercel AI SDK generation parameters
 */
export interface VercelAIGenerateParams {
	prompt: string;
	messages?: Array<{
		role: "user" | "assistant" | "system";
		content: string;
	}>;
	temperature?: number;
	maxTokens?: number;
	tools?: Array<{
		name: string;
		description: string;
		parameters: z.ZodType;
	}>;
}

/**
 * Vercel AI SDK streaming response chunk
 */
export interface VercelAIStreamChunk {
	text: string;
	finished: boolean;
	usage?: VercelAIUsage;
}

// =============================================================================
// Type Guards and Utilities
// =============================================================================

/**
 * Check if content is text content
 */
export function isTextContent(
	content: VercelAIContent,
): content is VercelAITextContent {
	return content.type === "text";
}

/**
 * Check if content is tool call
 */
export function isToolCallContent(
	content: VercelAIContent,
): content is VercelAIToolCall {
	return content.type === "tool-call";
}

/**
 * Extract text from Vercel AI response content
 */
export function extractTextFromResponse(response: VercelAIResponse): string {
	return response.content
		.filter(isTextContent)
		.map((part) => part.text)
		.join("");
}

/**
 * Extract tool calls from Vercel AI response content
 */
export function extractToolCallsFromResponse(
	response: VercelAIResponse,
): VercelAIToolCall["toolCall"][] {
	return response.content
		.filter(isToolCallContent)
		.map((part) => part.toolCall);
}

/**
 * Create safe tool result mapping
 */
export function createToolResultMap<
	T extends Record<string, (params: unknown) => Promise<unknown>>,
>(
	tools: T,
): {
	[K in keyof T]: (params: Parameters<T[K]>[0]) => Promise<ReturnType<T[K]>>;
} {
	// Type-level identity: runtime value unchanged, types narrowed
	return tools as unknown as {
		[K in keyof T]: (params: Parameters<T[K]>[0]) => Promise<ReturnType<T[K]>>;
	};
}

// =============================================================================
// Zod Schemas
// =============================================================================

export const VercelAIUsageSchema = z.object({
	completionTokens: z.number().int().nonnegative(),
	promptTokens: z.number().int().nonnegative(),
	totalTokens: z.number().int().nonnegative(),
});

export const VercelAITextContentSchema = z.object({
	text: z.string(),
	type: z.literal("text"),
});

export const VercelAIToolCallSchema = z.object({
	toolCall: z.object({
		args: z.record(z.string(), z.unknown()),
		id: z.string(),
		name: z.string(),
	}),
	type: z.literal("tool-call"),
});

export const VercelAIContentSchema = z.discriminatedUnion("type", [
	VercelAITextContentSchema,
	VercelAIToolCallSchema,
]);

export const VercelAIResponseSchema = z.object({
	content: z.array(VercelAIContentSchema),
	finishReason: z
		.enum(["stop", "length", "content-filter", "error"])
		.optional(),
	usage: VercelAIUsageSchema.optional(),
});

// =============================================================================
// Type Inference
// =============================================================================

export type VercelAIUsageInfer = z.infer<typeof VercelAIUsageSchema>;
export type VercelAIResponseInfer = z.infer<typeof VercelAIResponseSchema>;
export type VercelAIContentInfer = z.infer<typeof VercelAIContentSchema>;
