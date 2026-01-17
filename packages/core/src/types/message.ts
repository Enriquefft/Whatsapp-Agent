/**
 * Message Entity
 * Represents a single message in a conversation
 */

import { z } from "zod";

// =============================================================================
// Media Types
// =============================================================================

export const MediaSchema = z.object({
	address: z.string().optional(),
	caption: z.string().optional(),
	filename: z.string().optional(),
	// Location-specific fields
	latitude: z.number().optional(),
	longitude: z.number().optional(),
	mimeType: z.string().optional(),
	type: z.enum(["image", "video", "audio", "document", "sticker", "location"]),
	url: z.string().url(),
});

export type Media = z.infer<typeof MediaSchema>;

// =============================================================================
// Message Entity
// =============================================================================

export const MessageSchema = z.object({
	channel: z.enum(["text", "voice", "whatsapp"]),
	content: z.string().nullable(),
	conversationId: z.string(),
	id: z.string(),
	media: MediaSchema.optional(),
	// Metadata
	metadata: z.record(z.string(), z.unknown()).optional(),
	role: z.enum(["user", "assistant", "system", "tool"]),
	status: z.enum(["pending", "sent", "delivered", "read", "failed"]),
	timestamp: z.date(),
	toolArguments: z.record(z.string(), z.unknown()).optional(),
	// Tool call fields
	toolCallId: z.string().optional(),
	toolName: z.string().optional(),
	toolResult: z.unknown().optional(),
});

/**
 * Base message type from Zod schema
 */
type BaseMessage = z.infer<typeof MessageSchema>;

/**
 * Message type with typed metadata
 * Note: With exactOptionalPropertyTypes, optional fields from Zod include | undefined
 */
export type Message = Omit<BaseMessage, "metadata"> & {
	metadata?: import("./metadata").MessageMetadata | undefined;
};

// =============================================================================
// Message Creation Helper
// =============================================================================

export function createUserMessage(params: {
	conversationId: string;
	content?: string | null;
	media?: Media;
	channel?: "text" | "voice" | "whatsapp";
	metadata?: Record<string, unknown>;
}): Message {
	return MessageSchema.parse({
		channel: params.channel ?? "text",
		content: params.content ?? null,
		conversationId: params.conversationId,
		id: crypto.randomUUID(),
		role: "user",
		status: "sent",
		timestamp: new Date(),
		...(params.media !== undefined && { media: params.media }),
		...(params.metadata !== undefined && { metadata: params.metadata }),
	});
}

export function createAssistantMessage(params: {
	conversationId: string;
	content: string;
	channel?: "text" | "voice" | "whatsapp";
	metadata?: Record<string, unknown>;
}): Message {
	return MessageSchema.parse({
		channel: params.channel ?? "text",
		content: params.content,
		conversationId: params.conversationId,
		id: crypto.randomUUID(),
		role: "assistant",
		status: "pending",
		timestamp: new Date(),
		...(params.metadata !== undefined && { metadata: params.metadata }),
	});
}

export function createToolMessage(params: {
	conversationId: string;
	toolCallId: string;
	toolName: string;
	toolArguments: Record<string, unknown>;
	toolResult: unknown;
}): Message {
	return MessageSchema.parse({
		channel: "text",
		content: null,
		conversationId: params.conversationId,
		id: crypto.randomUUID(),
		role: "tool",
		status: "sent",
		timestamp: new Date(),
		toolArguments: params.toolArguments,
		toolCallId: params.toolCallId,
		toolName: params.toolName,
		toolResult: params.toolResult,
	});
}
