/**
 * Kapso Webhook Package
 * Complete webhook processing for WhatsApp Business Platform via Kapso
 */

// =============================================================================
// Types
// =============================================================================

export type {
  // Raw webhook event types
  IncomingMessage,
  MessageStatus,
  IncomingCall,
  WebhookEvent,

  // Parsed event types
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

  // Interfaces
  WebhookVerification,
  WebhookHandler as IWebhookHandler,
} from "./types.js";

export {
  // Zod schemas
  WebhookMetadataSchema,
  WebhookContactSchema,
  TextMessageSchema,
  ImageMessageSchema,
  VideoMessageSchema,
  AudioMessageSchema,
  DocumentMessageSchema,
  StickerMessageSchema,
  LocationMessageSchema,
  ContactsMessageSchema,
  InteractiveMessageSchema,
  MessageContentSchema,
  IncomingMessageSchema,
  MessageStatusSchema,
  IncomingCallSchema,
  WebhookValueSchema,
  WebhookChangeSchema,
  WebhookEntrySchema,
  WebhookEventSchema,
} from "./types.js";

// =============================================================================
// Validator
// =============================================================================

export {
  verifySignature,
  parseWebhookEvent,
  validateWebhook,
  handleVerificationChallenge,
  WebhookValidator,
  createWebhookValidator,
} from "./validator.js";

// =============================================================================
// Parser
// =============================================================================

export {
  extractEvents,
  extractMessageEvents,
  extractStatusUpdates,
  extractCallEvents,
  WebhookEventParser,
  createWebhookParser,
} from "./parser.js";

// =============================================================================
// Router
// =============================================================================

export type {
  TextMessageHandler,
  MediaMessageHandler,
  LocationMessageHandler,
  InteractiveMessageHandler,
  CallEventHandler,
  StatusUpdateHandler,
  UnknownEventHandler,
  EventHandlers,
  RouterConfig,
} from "./router.js";

export {
  routeEvents,
  WebhookRouter,
  createWebhookRouter,
} from "./router.js";

// =============================================================================
// Error Handling
// =============================================================================

export {
  WebhookErrorType,
  WebhookError,
  WebhookErrorHandler,
  createErrorHandler,
  withTimeout,
  safeJsonParse,
} from "./errors.js";

export type {
  ErrorHandlerConfig,
} from "./errors.js";

// =============================================================================
// Main Handler
// =============================================================================

export type {
  WebhookHandlerConfig,
  WebhookProcessingResult,
} from "./handler.js";

export {
  WebhookHandler,
  createWebhookHandler,
} from "./handler.js";
