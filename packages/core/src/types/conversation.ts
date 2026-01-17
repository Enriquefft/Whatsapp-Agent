/**
 * Conversation Entity
 * Represents a conversation between a user and the agent
 */

import { z } from "zod";

// =============================================================================
// Conversation Entity
// =============================================================================

export const ConversationSchema = z.object({
  id: z.string(),
  userId: z.string(),
  tenantId: z.string().optional(),
  channel: z.enum(["text", "voice", "whatsapp"]),
  startedAt: z.date(),
  lastMessageAt: z.date(),
  status: z.enum(["active", "waiting", "handed_off", "completed", "abandoned"]),
  context: z.record(z.string(), z.unknown()).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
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
    id: params.id ?? crypto.randomUUID(),
    userId: params.userId,
    tenantId: params.tenantId,
    channel: params.channel ?? "text",
    startedAt: now,
    lastMessageAt: now,
    status: "active",
    metadata: params.metadata,
  });
}
