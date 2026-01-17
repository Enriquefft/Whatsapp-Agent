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
    wa_id: z.string(),
    profile: z.object({
        name: z.string(),
    }),
});
// =============================================================================
// Message Types
// =============================================================================
export const TextMessageSchema = z.object({
    type: z.literal("text"),
    text: z.object({
        body: z.string(),
    }),
});
export const ImageMessageSchema = z.object({
    type: z.literal("image"),
    image: z.object({
        id: z.string(),
        mime_type: z.string(),
        sha256: z.string(),
        caption: z.string().optional(),
    }),
});
export const VideoMessageSchema = z.object({
    type: z.literal("video"),
    video: z.object({
        id: z.string(),
        mime_type: z.string(),
        sha256: z.string(),
        caption: z.string().optional(),
    }),
});
export const AudioMessageSchema = z.object({
    type: z.literal("audio"),
    audio: z.object({
        id: z.string(),
        mime_type: z.string(),
        sha256: z.string(),
        voice: z.boolean().optional(),
    }),
});
export const DocumentMessageSchema = z.object({
    type: z.literal("document"),
    document: z.object({
        id: z.string(),
        mime_type: z.string(),
        sha256: z.string(),
        filename: z.string().optional(),
        caption: z.string().optional(),
    }),
});
export const StickerMessageSchema = z.object({
    type: z.literal("sticker"),
    sticker: z.object({
        id: z.string(),
        mime_type: z.string(),
        sha256: z.string(),
        animated: z.boolean().optional(),
    }),
});
export const LocationMessageSchema = z.object({
    type: z.literal("location"),
    location: z.object({
        latitude: z.number(),
        longitude: z.number(),
        name: z.string().optional(),
        address: z.string().optional(),
    }),
});
export const ContactsMessageSchema = z.object({
    type: z.literal("contacts"),
    contacts: z.array(z.object({
        name: z.object({
            formatted_name: z.string(),
            first_name: z.string().optional(),
            last_name: z.string().optional(),
        }),
        phones: z.array(z.object({
            phone: z.string(),
            type: z.string().optional(),
            wa_id: z.string().optional(),
        })).optional(),
        emails: z.array(z.object({
            email: z.string(),
            type: z.string().optional(),
        })).optional(),
    })),
});
// =============================================================================
// Interactive Messages
// =============================================================================
export const InteractiveButtonReplySchema = z.object({
    type: z.literal("interactive"),
    interactive: z.object({
        type: z.literal("button_reply"),
        button_reply: z.object({
            id: z.string(),
            title: z.string(),
        }),
    }),
});
export const InteractiveListReplySchema = z.object({
    type: z.literal("interactive"),
    interactive: z.object({
        type: z.literal("list_reply"),
        list_reply: z.object({
            id: z.string(),
            title: z.string(),
            description: z.string().optional(),
        }),
    }),
});
export const InteractiveFlowReplySchema = z.object({
    type: z.literal("interactive"),
    interactive: z.object({
        type: z.literal("nfm_reply"),
        nfm_reply: z.object({
            response_json: z.string(),
            body: z.string().optional(),
            name: z.string().optional(),
        }),
    }),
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
export const IncomingMessageSchema = z.object({
    id: z.string(),
    from: z.string(), // wa_id
    timestamp: z.string(),
    context: z.object({
        from: z.string(),
        id: z.string(),
    }).optional(), // Reply context
}).and(MessageContentSchema);
// =============================================================================
// Status Updates
// =============================================================================
export const MessageStatusSchema = z.object({
    id: z.string(),
    status: z.enum(["sent", "delivered", "read", "failed"]),
    timestamp: z.string(),
    recipient_id: z.string(),
    conversation: z.object({
        id: z.string(),
        origin: z.object({
            type: z.enum(["user_initiated", "business_initiated", "referral_conversion"]),
        }),
        expiration_timestamp: z.string().optional(),
    }).optional(),
    pricing: z.object({
        billable: z.boolean(),
        pricing_model: z.string(),
        category: z.string(),
    }).optional(),
    errors: z.array(z.object({
        code: z.number(),
        title: z.string(),
        message: z.string().optional(),
        error_data: z.object({
            details: z.string(),
        }).optional(),
    })).optional(),
});
// =============================================================================
// Call Events (Voice)
// =============================================================================
export const IncomingCallSchema = z.object({
    id: z.string(),
    from: z.string(),
    timestamp: z.string(),
    type: z.literal("voice"),
    call: z.object({
        call_id: z.string(),
        status: z.enum(["ringing", "connected", "ended"]),
        direction: z.enum(["inbound", "outbound"]),
        duration: z.number().optional(),
        end_reason: z.string().optional(),
    }),
});
// =============================================================================
// Webhook Event Envelope
// =============================================================================
export const WebhookValueSchema = z.object({
    messaging_product: z.literal("whatsapp"),
    metadata: WebhookMetadataSchema,
    contacts: z.array(WebhookContactSchema).optional(),
    messages: z.array(IncomingMessageSchema).optional(),
    statuses: z.array(MessageStatusSchema).optional(),
    calls: z.array(IncomingCallSchema).optional(),
});
export const WebhookChangeSchema = z.object({
    value: WebhookValueSchema,
    field: z.literal("messages"),
});
export const WebhookEntrySchema = z.object({
    id: z.string(),
    changes: z.array(WebhookChangeSchema),
});
export const WebhookEventSchema = z.object({
    object: z.literal("whatsapp_business_account"),
    entry: z.array(WebhookEntrySchema),
});
//# sourceMappingURL=kapso-webhook.js.map