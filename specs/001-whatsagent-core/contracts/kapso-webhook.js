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
// =============================================================================
// Webhook Event Envelope
// =============================================================================
export const WebhookValueSchema = z.object({
	calls: z.array(IncomingCallSchema).optional(),
	contacts: z.array(WebhookContactSchema).optional(),
	messages: z.array(IncomingMessageSchema).optional(),
	messaging_product: z.literal("whatsapp"),
	metadata: WebhookMetadataSchema,
	statuses: z.array(MessageStatusSchema).optional(),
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
//# sourceMappingURL=kapso-webhook.js.map
