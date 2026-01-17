/**
 * Kapso Package
 * Complete integration for WhatsApp Business Platform via Kapso
 */

// =============================================================================
// Webhook
// =============================================================================

export type {
  // Webhook event types
  IncomingMessage,
  MessageStatus,
  IncomingCall,
  WebhookEvent,
  ParsedTextMessage,
  ParsedMediaMessage,
  ParsedLocationMessage,
  ParsedInteractiveMessage,
  ParsedCallEvent,
  ParsedStatusUpdate,
  ParsedWebhookEvent,

  // Configuration
  WebhookConfig,
  ValidationResult,
  ParseOptions,

  // Handler types
  TextMessageHandler,
  MediaMessageHandler,
  LocationMessageHandler,
  InteractiveMessageHandler,
  CallEventHandler,
  StatusUpdateHandler,
  UnknownEventHandler,
  EventHandlers,
  RouterConfig,
  ErrorHandlerConfig,
  WebhookHandlerConfig,
  WebhookProcessingResult,
} from "./webhook/index.js";

export {
  // Schemas
  WebhookEventSchema,
  IncomingMessageSchema,
  MessageStatusSchema,
  IncomingCallSchema,

  // Validator
  verifySignature,
  parseWebhookEvent,
  validateWebhook,
  handleVerificationChallenge,
  createWebhookValidator,

  // Parser
  extractEvents,
  extractMessageEvents,
  extractStatusUpdates,
  extractCallEvents,
  createWebhookParser,

  // Router
  createWebhookRouter,

  // Error handling
  WebhookError,
  WebhookErrorType,
  createErrorHandler,

  // Main handler
  createWebhookHandler,
} from "./webhook/index.js";

// =============================================================================
// API Client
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

  // Options
  MediaUploadOptions,
  SendMessageOptions,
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
  handleProductionMessage,
  createProductionTextHandler,
} from "../agent/handlers/production.js";

// =============================================================================
// Integration
// =============================================================================

export type {
  KapsoIntegrationConfig,
  KapsoIntegration,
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
  WindowTrackerConfig,
  WindowTracker,
} from "./window-tracker.js";

export {
  InMemoryWindowStorage,
  createWindowTracker,
  getDefaultWindowTracker,
} from "./window-tracker.js";
