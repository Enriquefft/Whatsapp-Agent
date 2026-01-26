/**
 * Kapso Package
 * Complete integration for WhatsApp Business Platform via Kapso
 */

// =============================================================================
// Webhook
// =============================================================================

export type {
	CallEventHandler,
	ErrorHandlerConfig,
	EventHandlers,
	IncomingCall,
	// Webhook event types
	IncomingMessage,
	InteractiveMessageHandler,
	LocationMessageHandler,
	MediaMessageHandler,
	MessageStatus,
	ParsedCallEvent,
	ParsedInteractiveMessage,
	ParsedLocationMessage,
	ParsedMediaMessage,
	ParsedStatusUpdate,
	ParsedTextMessage,
	ParsedWebhookEvent,
	ParseOptions,
	RouterConfig,
	StatusUpdateHandler,
	// Handler types
	TextMessageHandler,
	UnknownEventHandler,
	ValidationResult,
	// Configuration
	WebhookConfig,
	WebhookEvent,
	WebhookHandlerConfig,
	WebhookProcessingResult,
} from "./webhook/index.js";

export {
	createErrorHandler,
	// Main handler
	createWebhookHandler,
	createWebhookParser,
	// Router
	createWebhookRouter,
	createWebhookValidator,
	extractCallEvents,
	// Parser
	extractEvents,
	extractMessageEvents,
	extractStatusUpdates,
	handleVerificationChallenge,
	IncomingCallSchema,
	IncomingMessageSchema,
	MessageStatusSchema,
	parseWebhookEvent,
	validateWebhook,
	// Validator
	verifySignature,
	// Error handling
	WebhookError,
	WebhookErrorType,
	// Schemas
	WebhookEventSchema,
} from "./webhook/index.js";

// =============================================================================
// API Client
// =============================================================================

export type {
	ApiErrorResponse,
	AudioMessage,
	DocumentMessage,
	ImageMessage,
	InteractiveButtonsMessage,
	InteractiveListMessage,
	// Configuration
	KapsoApiConfig,
	LocationMessage,
	MediaInfoResponse,
	// Options
	MediaUploadOptions,
	MediaUploadResponse,
	OutgoingMessage,
	SendMessageOptions,
	// API responses
	SendMessageResponse,
	TemplateMessage,
	// Message types
	TextMessage,
	VideoMessage,
} from "./api/index.js";

export {
	// Client
	createKapsoClient,
	KapsoApiClient,
	KapsoApiError,
} from "./api/index.js";

// =============================================================================
// Production Handler
// =============================================================================

export type {
	ProductionHandleOptions,
	ProductionHandleResult,
} from "../agent/handlers/production.js";

export {
	createProductionTextHandler,
	handleProductionMessage,
} from "../agent/handlers/production.js";

// =============================================================================
// Integration
// =============================================================================

export type {
	KapsoIntegration,
	KapsoIntegrationConfig,
} from "./integration.js";

export {
	createKapsoIntegration,
	FrameworkHandlers,
} from "./integration.js";

// =============================================================================
// Window Tracker
// =============================================================================

export type {
	WindowEntry,
	WindowStatus,
	WindowStorage,
	WindowTracker,
	WindowTrackerConfig,
} from "./window-tracker.js";

export {
	createWindowTracker,
	getDefaultWindowTracker,
	InMemoryWindowStorage,
} from "./window-tracker.js";

// =============================================================================
// Status Tracker
// =============================================================================

export type {
	MessageStatusInfo,
	MessageStatusTracker,
} from "./status-tracker.js";

export { InMemoryStatusTracker } from "./status-tracker.js";
