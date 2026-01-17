/**
 * Kapso API Package
 * Client for sending messages via WhatsApp Business Platform API
 */

// =============================================================================
// Types
// =============================================================================

export type {
  // Configuration
  KapsoApiConfig,

  // Message types
  TextMessage,
  TemplateMessage,
  ImageMessage,
  VideoMessage,
  AudioMessage,
  DocumentMessage,
  LocationMessage,
  InteractiveButtonsMessage,
  InteractiveListMessage,
  OutgoingMessage,

  // API responses
  SendMessageResponse,
  MediaUploadResponse,
  MediaInfoResponse,
  ApiErrorResponse,

  // Helper types
  MediaUploadOptions,
  SendMessageOptions,
  MessageBuilder,
} from "./types.js";

// =============================================================================
// Client
// =============================================================================

export {
  KapsoApiClient,
  KapsoApiError,
  createKapsoClient,
} from "./client.js";
