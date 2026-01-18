/**
 * Conversation Entity
 * Represents a conversation between a user and the agent
 */

import { z } from "zod";

// =============================================================================
// Conversation Entity
// =============================================================================

export const ConversationSchema = z.object({
	channel: z.enum(["text", "voice", "whatsapp"]),
	context: z.record(z.string(), z.unknown()).optional(),
	id: z.string(),
	lastMessageAt: z.date(),
	metadata: z.record(z.string(), z.unknown()).optional(),
	startedAt: z.date(),
	status: z.enum(["active", "waiting", "handed_off", "completed", "abandoned"]),
	tenantId: z.string().optional(),
	userId: z.string(),
});

export type Conversation = z.infer<typeof ConversationSchema>;

// =============================================================================
// Conversation Creation Helper
// =============================================================================

export function createConversation(params: {
	id?: string;
	userId: string;
	tenantId?: string;
	channel?: "text" | "voice" | "whatsapp";
	metadata?: Record<string, unknown>;
}): Conversation {
	const now = new Date();

	return ConversationSchema.parse({
		channel: params.channel ?? "text",
		id: params.id ?? crypto.randomUUID(),
		lastMessageAt: now,
		metadata: params.metadata,
		startedAt: now,
		status: "active",
		tenantId: params.tenantId,
		userId: params.userId,
	});
}
