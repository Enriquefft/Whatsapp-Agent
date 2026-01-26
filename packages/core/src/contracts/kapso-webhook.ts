/**
 * Kapso Webhook Event Types
 * Contract for incoming WhatsApp webhook events via Kapso
 */

import { z } from "zod";

// =============================================================================
// Base Webhook Event
// =============================================================================

export const WebhookMetadataSchema = z.object({
	display_phone_number: z.string(),
	phone_number_id: z.string(),
});

export const WebhookContactSchema = z.object({
	profile: z.object({
		name: z.string(),
	}),
	wa_id: z.string(),
});

// =============================================================================
// Message Types
// =============================================================================

export const TextMessageSchema = z.object({
	text: z.object({
		body: z.string(),
	}),
	type: z.literal("text"),
});

export const ImageMessageSchema = z.object({
	image: z.object({
		caption: z.string().optional(),
		id: z.string(),
		mime_type: z.string(),
		sha256: z.string(),
	}),
	type: z.literal("image"),
});

export const VideoMessageSchema = z.object({
	type: z.literal("video"),
	video: z.object({
		caption: z.string().optional(),
		id: z.string(),
		mime_type: z.string(),
		sha256: z.string(),
	}),
});

export const AudioMessageSchema = z.object({
	audio: z.object({
		id: z.string(),
		mime_type: z.string(),
		sha256: z.string(),
		voice: z.boolean().optional(),
	}),
	type: z.literal("audio"),
});

export const DocumentMessageSchema = z.object({
	document: z.object({
		caption: z.string().optional(),
		filename: z.string().optional(),
		id: z.string(),
		mime_type: z.string(),
		sha256: z.string(),
	}),
	type: z.literal("document"),
});

export const StickerMessageSchema = z.object({
	sticker: z.object({
		animated: z.boolean().optional(),
		id: z.string(),
		mime_type: z.string(),
		sha256: z.string(),
	}),
	type: z.literal("sticker"),
});

export const LocationMessageSchema = z.object({
	location: z.object({
		address: z.string().optional(),
		latitude: z.number(),
		longitude: z.number(),
		name: z.string().optional(),
	}),
	type: z.literal("location"),
});

export const ContactsMessageSchema = z.object({
	contacts: z.array(
		z.object({
			emails: z
				.array(
					z.object({
						email: z.string(),
						type: z.string().optional(),
					}),
				)
				.optional(),
			name: z.object({
				first_name: z.string().optional(),
				formatted_name: z.string(),
				last_name: z.string().optional(),
			}),
			phones: z
				.array(
					z.object({
						phone: z.string(),
						type: z.string().optional(),
						wa_id: z.string().optional(),
					}),
				)
				.optional(),
		}),
	),
	type: z.literal("contacts"),
});

// =============================================================================
// Interactive Messages
// =============================================================================

export const InteractiveButtonReplySchema = z.object({
	interactive: z.object({
		button_reply: z.object({
			id: z.string(),
			title: z.string(),
		}),
		type: z.literal("button_reply"),
	}),
	type: z.literal("interactive"),
});

export const InteractiveListReplySchema = z.object({
	interactive: z.object({
		list_reply: z.object({
			description: z.string().optional(),
			id: z.string(),
			title: z.string(),
		}),
		type: z.literal("list_reply"),
	}),
	type: z.literal("interactive"),
});

export const InteractiveFlowReplySchema = z.object({
	interactive: z.object({
		nfm_reply: z.object({
			body: z.string().optional(),
			name: z.string().optional(),
			response_json: z.string(),
		}),
		type: z.literal("nfm_reply"),
	}),
	type: z.literal("interactive"),
});

export const InteractiveMessageSchema = z.union([
	InteractiveButtonReplySchema,
	InteractiveListReplySchema,
	InteractiveFlowReplySchema,
]);

// =============================================================================
// Combined Message Schema
// =============================================================================

export const MessageContentSchema = z.union([
	TextMessageSchema,
	ImageMessageSchema,
	VideoMessageSchema,
	AudioMessageSchema,
	DocumentMessageSchema,
	StickerMessageSchema,
	LocationMessageSchema,
	ContactsMessageSchema,
	InteractiveMessageSchema,
]);

export const IncomingMessageSchema = z
	.object({
		context: z
			.object({
				from: z.string(),
				id: z.string(),
			})
			.optional(), // Reply context
		from: z.string(), // wa_id
		id: z.string(),
		timestamp: z.string(),
	})
	.and(MessageContentSchema);

export type IncomingMessage = z.infer<typeof IncomingMessageSchema>;

// =============================================================================
// Status Updates
// =============================================================================

export const MessageStatusSchema = z.object({
	conversation: z
		.object({
			expiration_timestamp: z.string().optional(),
			id: z.string(),
			origin: z.object({
				type: z.enum([
					"user_initiated",
					"business_initiated",
					"referral_conversion",
				]),
			}),
		})
		.optional(),
	errors: z
		.array(
			z.object({
				code: z.number(),
				error_data: z
					.object({
						details: z.string(),
					})
					.optional(),
				message: z.string().optional(),
				title: z.string(),
			}),
		)
		.optional(),
	id: z.string(),
	pricing: z
		.object({
			billable: z.boolean(),
			category: z.string(),
			pricing_model: z.string(),
		})
		.optional(),
	recipient_id: z.string(),
	status: z.enum(["sent", "delivered", "read", "failed"]),
	timestamp: z.string(),
});

export type MessageStatus = z.infer<typeof MessageStatusSchema>;

// =============================================================================
// Kapso Status Update Schema (for outbound messages)
// =============================================================================

/**
 * Kapso status update for outbound messages
 * These don't have a 'from' field because they're going TO users
 */
export const KapsoStatusUpdateSchema = z.object({
	id: z.string(),
	timestamp: z.string(),
	type: z.literal("status"),
	kapso: z.object({
		direction: z.literal("outbound"),
		statuses: z.array(MessageStatusSchema),
	}),
});

export type KapsoStatusUpdate = z.infer<typeof KapsoStatusUpdateSchema>;

/**
 * Union of incoming messages and status updates
 */
export const IncomingMessageOrStatusSchema = z.union([
	IncomingMessageSchema,
	KapsoStatusUpdateSchema,
]);

export type IncomingMessageOrStatus = z.infer<
	typeof IncomingMessageOrStatusSchema
>;

// =============================================================================
// Call Events (Voice)
// =============================================================================

export const IncomingCallSchema = z.object({
	call: z.object({
		call_id: z.string(),
		direction: z.enum(["inbound", "outbound"]),
		duration: z.number().optional(),
		end_reason: z.string().optional(),
		status: z.enum(["ringing", "connected", "ended"]),
	}),
	from: z.string(),
	id: z.string(),
	timestamp: z.string(),
	type: z.literal("voice"),
});

export type IncomingCall = z.infer<typeof IncomingCallSchema>;

// =============================================================================
// Webhook Event Envelope
// =============================================================================

export const WebhookValueSchema = z.object({
	calls: z.array(IncomingCallSchema).optional(),
	contacts: z.array(WebhookContactSchema).optional(),
	messages: z.array(IncomingMessageSchema).optional(), // After transformation, only contains messages
	messaging_product: z.literal("whatsapp"),
	metadata: WebhookMetadataSchema,
	statuses: z.array(MessageStatusSchema).optional(), // Status updates go here after transformation
});

export const WebhookChangeSchema = z.object({
	field: z.literal("messages"),
	value: WebhookValueSchema,
});

export const WebhookEntrySchema = z.object({
	changes: z.array(WebhookChangeSchema),
	id: z.string(),
});

export const WebhookEventSchema = z.object({
	entry: z.array(WebhookEntrySchema),
	object: z.literal("whatsapp_business_account"),
});

export type WebhookEvent = z.infer<typeof WebhookEventSchema>;

// =============================================================================
// Webhook Signature Verification
// =============================================================================

export interface WebhookVerification {
	/**
	 * Verify webhook signature from Kapso
	 * @param signature - X-Hub-Signature-256 header value
	 * @param body - Raw request body as string
	 * @param secret - Webhook secret from Kapso dashboard
	 * @returns true if signature is valid
	 */
	verifySignature(signature: string, body: string, secret: string): boolean;

	/**
	 * Parse and validate webhook event
	 * @param body - Raw request body
	 * @returns Validated WebhookEvent or throws ZodError
	 */
	parseEvent(body: string): WebhookEvent;
}

// =============================================================================
// Webhook Handler Interface
// =============================================================================

export interface WebhookHandler {
	/**
	 * Handle incoming webhook request
	 * @param request - HTTP request
	 * @returns HTTP response (always 200 OK for valid signatures)
	 */
	handle(request: Request): Promise<Response>;

	/**
	 * Handle webhook verification challenge (GET request)
	 * @param request - HTTP request with hub.verify_token
	 * @returns hub.challenge value or 403
	 */
	verifyChallenge(request: Request): Response;
}

// =============================================================================
// Extracted Event Types (for agent processing)
// =============================================================================

export interface ParsedTextMessage {
	type: "text";
	id: string;
	from: string;
	timestamp: Date;
	phoneNumberId: string;
	text: string;
	replyTo?: string;
	contact: {
		waId: string;
		name: string;
	};
}

export interface ParsedMediaMessage {
	type: "image" | "video" | "audio" | "document" | "sticker";
	id: string;
	from: string;
	timestamp: Date;
	phoneNumberId: string;
	mediaId: string;
	mimeType: string;
	caption?: string;
	filename?: string;
	contact: {
		waId: string;
		name: string;
	};
}

export interface ParsedLocationMessage {
	type: "location";
	id: string;
	from: string;
	timestamp: Date;
	phoneNumberId: string;
	latitude: number;
	longitude: number;
	name?: string;
	address?: string;
	contact: {
		waId: string;
		name: string;
	};
}

export interface ParsedInteractiveMessage {
	type: "interactive";
	id: string;
	from: string;
	timestamp: Date;
	phoneNumberId: string;
	interactiveType: "button_reply" | "list_reply" | "flow_reply";
	selectedId: string;
	selectedTitle: string;
	flowData?: Record<string, unknown>;
	contact: {
		waId: string;
		name: string;
	};
}

export interface ParsedCallEvent {
	type: "call";
	id: string;
	callId: string;
	from: string;
	timestamp: Date;
	phoneNumberId: string;
	status: "ringing" | "connected" | "ended";
	direction: "inbound" | "outbound";
	duration?: number;
	endReason?: string;
	contact: {
		waId: string;
		name: string;
	};
}

export interface ParsedStatusUpdate {
	type: "status";
	messageId: string;
	status: "sent" | "delivered" | "read" | "failed";
	timestamp: Date;
	recipientId: string;
	conversationId?: string;
	conversationExpiry?: Date;
	error?: {
		code: number;
		title: string;
		message?: string;
	};
}

export type ParsedWebhookEvent =
	| ParsedTextMessage
	| ParsedMediaMessage
	| ParsedLocationMessage
	| ParsedInteractiveMessage
	| ParsedCallEvent
	| ParsedStatusUpdate;
