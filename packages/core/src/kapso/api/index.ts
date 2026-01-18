/**
 * Kapso API Package
 * Client for sending messages via WhatsApp Business Platform API
 */

// =============================================================================
// Types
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
	// Helper types
	MediaUploadOptions,
	MediaUploadResponse,
	MessageBuilder,
	OutgoingMessage,
	SendMessageOptions,
	// API responses
	SendMessageResponse,
	TemplateMessage,
	// Message types
	TextMessage,
	VideoMessage,
} from "./types.js";

// =============================================================================
// Client
// =============================================================================

export {
	createKapsoClient,
	KapsoApiClient,
	KapsoApiError,
} from "./client.js";
