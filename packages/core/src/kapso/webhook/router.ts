/**
 * Kapso Webhook Event Router
 * Routes parsed webhook events to appropriate handlers
 */

import type {
  ParsedWebhookEvent,
  ParsedTextMessage,
  ParsedMediaMessage,
  ParsedLocationMessage,
  ParsedInteractiveMessage,
  ParsedCallEvent,
  ParsedStatusUpdate,
} from "./types.js";

/**
 * Event handler function signatures
 */
export type TextMessageHandler = (event: ParsedTextMessage) => Promise<void> | void;
export type MediaMessageHandler = (event: ParsedMediaMessage) => Promise<void> | void;
export type LocationMessageHandler = (event: ParsedLocationMessage) => Promise<void> | void;
export type InteractiveMessageHandler = (event: ParsedInteractiveMessage) => Promise<void> | void;
export type CallEventHandler = (event: ParsedCallEvent) => Promise<void> | void;
export type StatusUpdateHandler = (event: ParsedStatusUpdate) => Promise<void> | void;
export type UnknownEventHandler = (event: ParsedWebhookEvent) => Promise<void> | void;

/**
 * Event handler registry
 */
export interface EventHandlers {
  /**
   * Handle incoming text messages
   */
  onText?: TextMessageHandler;

  /**
   * Handle incoming media messages (image, video, audio, document, sticker)
   */
  onMedia?: MediaMessageHandler;

  /**
   * Handle incoming location messages
   */
  onLocation?: LocationMessageHandler;

  /**
   * Handle interactive message replies (button, list, flow)
   */
  onInteractive?: InteractiveMessageHandler;

  /**
   * Handle incoming call events
   */
  onCall?: CallEventHandler;

  /**
   * Handle message status updates (sent, delivered, read, failed)
   */
  onStatus?: StatusUpdateHandler;

  /**
   * Handle unknown event types
   */
  onUnknown?: UnknownEventHandler;

  /**
   * Handle errors during event processing
   */
  onError?: (error: Error, event: ParsedWebhookEvent) => Promise<void> | void;
}

/**
 * Router configuration
 */
export interface RouterConfig {
  /**
   * Continue processing events even if a handler throws
   * Default: true
   */
  continueOnError?: boolean;

  /**
   * Log handler errors to console
   * Default: true
   */
  logErrors?: boolean;

  /**
   * Maximum concurrent event processing
   * Default: 10
   */
  maxConcurrent?: number;
}

/**
 * Route a single event to appropriate handler
 */
async function routeEvent(
  event: ParsedWebhookEvent,
  handlers: EventHandlers,
  config: RouterConfig
): Promise<void> {
  try {
    switch (event.type) {
      case "text":
        if (handlers.onText) {
          await handlers.onText(event);
        }
        break;

      case "image":
      case "video":
      case "audio":
      case "document":
      case "sticker":
        if (handlers.onMedia) {
          await handlers.onMedia(event);
        }
        break;

      case "location":
        if (handlers.onLocation) {
          await handlers.onLocation(event);
        }
        break;

      case "interactive":
        if (handlers.onInteractive) {
          await handlers.onInteractive(event);
        }
        break;

      case "call":
        if (handlers.onCall) {
          await handlers.onCall(event);
        }
        break;

      case "status":
        if (handlers.onStatus) {
          await handlers.onStatus(event);
        }
        break;

      default:
        if (handlers.onUnknown) {
          await handlers.onUnknown(event);
        }
        break;
    }
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));

    if (config.logErrors) {
      console.error(`Error handling ${event.type} event:`, err);
    }

    if (handlers.onError) {
      await handlers.onError(err, event);
    }

    if (!config.continueOnError) {
      throw err;
    }
  }
}

/**
 * Route multiple events with concurrency control
 *
 * @param events - Array of parsed webhook events
 * @param handlers - Event handler functions
 * @param config - Router configuration
 *
 * @example
 * await routeEvents(events, {
 *   onText: async (event) => {
 *     console.log("Text:", event.text);
 *   },
 *   onMedia: async (event) => {
 *     console.log("Media:", event.mediaId);
 *   },
 * });
 */
export async function routeEvents(
  events: ParsedWebhookEvent[],
  handlers: EventHandlers,
  config: RouterConfig = {}
): Promise<void> {
  const {
    continueOnError = true,
    logErrors = true,
    maxConcurrent = 10,
  } = config;

  const routerConfig = { continueOnError, logErrors, maxConcurrent };

  // Process events with concurrency control
  const chunks: ParsedWebhookEvent[][] = [];
  for (let i = 0; i < events.length; i += maxConcurrent) {
    chunks.push(events.slice(i, i + maxConcurrent));
  }

  for (const chunk of chunks) {
    await Promise.all(
      chunk.map((event) => routeEvent(event, handlers, routerConfig))
    );
  }
}

/**
 * Webhook event router
 */
export class WebhookRouter {
  private handlers: EventHandlers = {};
  private config: RouterConfig;

  constructor(config: RouterConfig = {}) {
    this.config = {
      continueOnError: config.continueOnError ?? true,
      logErrors: config.logErrors ?? true,
      maxConcurrent: config.maxConcurrent ?? 10,
    };
  }

  /**
   * Register text message handler
   */
  onText(handler: TextMessageHandler): this {
    this.handlers.onText = handler;
    return this;
  }

  /**
   * Register media message handler
   */
  onMedia(handler: MediaMessageHandler): this {
    this.handlers.onMedia = handler;
    return this;
  }

  /**
   * Register location message handler
   */
  onLocation(handler: LocationMessageHandler): this {
    this.handlers.onLocation = handler;
    return this;
  }

  /**
   * Register interactive message handler
   */
  onInteractive(handler: InteractiveMessageHandler): this {
    this.handlers.onInteractive = handler;
    return this;
  }

  /**
   * Register call event handler
   */
  onCall(handler: CallEventHandler): this {
    this.handlers.onCall = handler;
    return this;
  }

  /**
   * Register status update handler
   */
  onStatus(handler: StatusUpdateHandler): this {
    this.handlers.onStatus = handler;
    return this;
  }

  /**
   * Register unknown event handler
   */
  onUnknown(handler: UnknownEventHandler): this {
    this.handlers.onUnknown = handler;
    return this;
  }

  /**
   * Register error handler
   */
  onError(handler: (error: Error, event: ParsedWebhookEvent) => Promise<void> | void): this {
    this.handlers.onError = handler;
    return this;
  }

  /**
   * Route events to handlers
   */
  async route(events: ParsedWebhookEvent[]): Promise<void> {
    await routeEvents(events, this.handlers, this.config);
  }

  /**
   * Route single event
   */
  async routeOne(event: ParsedWebhookEvent): Promise<void> {
    await routeEvent(event, this.handlers, this.config);
  }
}

/**
 * Create webhook router instance
 *
 * @example
 * const router = createWebhookRouter()
 *   .onText(async (event) => {
 *     await processTextMessage(event);
 *   })
 *   .onMedia(async (event) => {
 *     await downloadMedia(event.mediaId);
 *   })
 *   .onError((error, event) => {
 *     logger.error("Handler error", { error, event });
 *   });
 *
 * await router.route(events);
 */
export function createWebhookRouter(config?: RouterConfig): WebhookRouter {
  return new WebhookRouter(config);
}
