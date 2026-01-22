/**
 * Kapso SDK Client
 * Official @kapso/whatsapp-cloud-api wrapper with WhatsAgent-compatible interface
 */

// Main client
export { KapsoClient, createKapsoClient } from "./wrapper.js";

// Configuration
export type { KapsoClientConfig } from "./config.js";
export { DEFAULT_CONFIG, toSDKConfig, validateConfig } from "./config.js";

// Error handling
export { KapsoApiError, isApiErrorResponse } from "./errors.js";

// Types
export type {
	// SDK re-exports
	WhatsAppClientConfig,
	SendMessageResponse,
	MediaUploadResponse,
	MediaMetadataResponse,
	MetaMessage,
	// WhatsAgent types
	MediaInput,
	SendOptions,
	SendTextOptions,
	MediaOptions,
	LocationCoords,
	Button,
	Section,
	PaginationOptions,
	ConversationResponse,
	MessageHistoryResponse,
	ContactResponse,
	ApiErrorResponse,
} from "./types.js";
