/**
 * Kapso Webhook Package
 * Complete webhook processing for WhatsApp Business Platform via Kapso
 */

// =============================================================================
// Types
// =============================================================================

export type {
	IncomingCall,
	// Raw webhook event types
	IncomingMessage,
	MessageStatus,
	ParsedCallEvent,
	ParsedInteractiveMessage,
	ParsedLocationMessage,
	ParsedMediaMessage,
	ParsedStatusUpdate,
	// Parsed event types
	ParsedTextMessage,
	ParsedWebhookEvent,
	ParseOptions,
	ValidationResult,
	// Configuration
	WebhookConfig,
	WebhookEvent,
	WebhookHandler as IWebhookHandler,
	// Interfaces
	WebhookVerification,
} from "./types.js";

export {
	AudioMessageSchema,
	ContactsMessageSchema,
	DocumentMessageSchema,
	ImageMessageSchema,
	IncomingCallSchema,
	IncomingMessageSchema,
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
	// Zod schemas
	WebhookMetadataSchema,
	WebhookValueSchema,
} from "./types.js";

// =============================================================================
// Validator
// =============================================================================

export {
	createWebhookValidator,
	handleVerificationChallenge,
	parseWebhookEvent,
	validateWebhook,
	verifySignature,
	WebhookValidator,
} from "./validator.js";

// =============================================================================
// Parser
// =============================================================================

export {
	createWebhookParser,
	extractCallEvents,
	extractEvents,
	extractMessageEvents,
	extractStatusUpdates,
	WebhookEventParser,
} from "./parser.js";

// =============================================================================
// Router
// =============================================================================

export type {
	CallEventHandler,
	EventHandlers,
	InteractiveMessageHandler,
	LocationMessageHandler,
	MediaMessageHandler,
	RouterConfig,
	StatusUpdateHandler,
	TextMessageHandler,
	UnknownEventHandler,
} from "./router.js";

export {
	createWebhookRouter,
	routeEvents,
	WebhookRouter,
} from "./router.js";

// =============================================================================
// Error Handling
// =============================================================================

export type { ErrorHandlerConfig } from "./errors.js";
export {
	createErrorHandler,
	safeJsonParse,
	WebhookError,
	WebhookErrorHandler,
	WebhookErrorType,
	withTimeout,
} from "./errors.js";

// =============================================================================
// Main Handler
// =============================================================================

export type {
	WebhookHandlerConfig,
	WebhookProcessingResult,
} from "./handler.js";

export {
	createWebhookHandler,
	WebhookHandler,
} from "./handler.js";
