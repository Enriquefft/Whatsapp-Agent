/**
 * Kapso Webhook Event Types
 * Re-exports from contract specifications
 */

// Import types for local use
import type { WebhookEvent } from "../../contracts/kapso-webhook.js";

// =============================================================================
// Zod Schemas (from contract)
// =============================================================================

export {
	AudioMessageSchema,
	ContactsMessageSchema,
	DocumentMessageSchema,
	ImageMessageSchema,
	IncomingCallSchema,
	IncomingMessageSchema,
	InteractiveButtonReplySchema,
	InteractiveFlowReplySchema,
	InteractiveListReplySchema,
	InteractiveMessageSchema,
	LocationMessageSchema,
	MessageContentSchema,
	MessageStatusSchema,
	StickerMessageSchema,
	TextMessageSchema,
	VideoMessageSchema,
	WebhookChangeSchema,
	WebhookContactSchema,
	WebhookEntrySchema,
	WebhookEventSchema,
	WebhookMetadataSchema,
	WebhookValueSchema,
} from "../../contracts/kapso-webhook.js";

// =============================================================================
// TypeScript Types (from contract)
// =============================================================================

export type {
	IncomingCall,
	IncomingMessage,
	MessageStatus,
	ParsedCallEvent,
	ParsedInteractiveMessage,
	ParsedLocationMessage,
	ParsedMediaMessage,
	ParsedStatusUpdate,
	ParsedTextMessage,
	ParsedWebhookEvent,
	WebhookEvent,
	WebhookHandler,
	WebhookVerification,
} from "../../contracts/kapso-webhook.js";

// =============================================================================
// Runtime Configuration
// =============================================================================

/**
 * Configuration for webhook validation
 */
export interface WebhookConfig {
	/**
	 * Webhook secret from Kapso dashboard
	 * Used for signature verification (X-Hub-Signature-256)
	 * Optional for development/demo (signature verification will be skipped)
	 */
	secret?: string;

	/**
	 * Verification token for webhook challenge (GET request)
	 * Set in Kapso dashboard when configuring webhook URL
	 */
	verifyToken: string;

	/**
	 * Timeout for webhook processing (milliseconds)
	 * Default: 5000ms (Kapso requires response within 5s)
	 */
	timeout?: number;

	/**
	 * Enable debug logging for webhook events
	 * Default: false
	 */
	debug?: boolean;
}

/**
 * Result of webhook validation
 */
export interface ValidationResult {
	valid: boolean;
	error?: string;
	event?: WebhookEvent;
}

/**
 * Options for event parsing
 */
export interface ParseOptions {
	/**
	 * Strict mode - fail on unknown fields
	 * Default: false
	 */
	strict?: boolean;

	/**
	 * Extract all events from webhook payload
	 * Default: true
	 */
	extractAll?: boolean;
}
