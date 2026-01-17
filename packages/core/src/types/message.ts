/**
 * Message Entity
 * Represents a single message in a conversation
 */

import { z } from "zod";

// =============================================================================
// Media Types
// =============================================================================

export const MediaSchema = z.object({
  type: z.enum(["image", "video", "audio", "document", "sticker", "location"]),
  url: z.string().url(),
  mimeType: z.string().optional(),
  filename: z.string().optional(),
  caption: z.string().optional(),
  // Location-specific fields
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  address: z.string().optional(),
});

export type Media = z.infer<typeof MediaSchema>;

// =============================================================================
// Message Entity
// =============================================================================

export const MessageSchema = z.object({
  id: z.string(),
  conversationId: z.string(),
  role: z.enum(["user", "assistant", "system", "tool"]),
  content: z.string().nullable(),
  media: MediaSchema.optional(),
  channel: z.enum(["text", "voice", "whatsapp"]),
  timestamp: z.date(),
  status: z.enum(["pending", "sent", "delivered", "read", "failed"]),
  // Tool call fields
  toolCallId: z.string().optional(),
  toolName: z.string().optional(),
  toolArguments: z.record(z.string(), z.unknown()).optional(),
  toolResult: z.unknown().optional(),
  // Metadata
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export type Message = z.infer<typeof MessageSchema>;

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
    id: crypto.randomUUID(),
    conversationId: params.conversationId,
    role: "user",
    content: params.content ?? null,
    media: params.media,
    channel: params.channel ?? "text",
    timestamp: new Date(),
    status: "sent",
    metadata: params.metadata,
  });
}

export function createAssistantMessage(params: {
  conversationId: string;
  content: string;
  channel?: "text" | "voice" | "whatsapp";
  metadata?: Record<string, unknown>;
}): Message {
  return MessageSchema.parse({
    id: crypto.randomUUID(),
    conversationId: params.conversationId,
    role: "assistant",
    content: params.content,
    channel: params.channel ?? "text",
    timestamp: new Date(),
    status: "pending",
    metadata: params.metadata,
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
    id: crypto.randomUUID(),
    conversationId: params.conversationId,
    role: "tool",
    content: null,
    channel: "text",
    timestamp: new Date(),
    status: "sent",
    toolCallId: params.toolCallId,
    toolName: params.toolName,
    toolArguments: params.toolArguments,
    toolResult: params.toolResult,
  });
}
