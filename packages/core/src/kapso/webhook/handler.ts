/**
 * Kapso Webhook Handler
 * Main webhook processing orchestrator
 */

import type { WebhookConfig, ParsedWebhookEvent } from "./types.js";
import type { EventHandlers, RouterConfig } from "./router.js";
import type { ErrorHandlerConfig } from "./errors.js";

import { createWebhookValidator } from "./validator.js";
import { createWebhookParser } from "./parser.js";
import { createWebhookRouter } from "./router.js";
import { createErrorHandler, WebhookError, withTimeout } from "./errors.js";

/**
 * Webhook handler configuration
 */
export interface WebhookHandlerConfig extends WebhookConfig {
  /**
   * Event handlers
   */
  handlers: EventHandlers;

  /**
   * Router configuration
   */
  router?: RouterConfig;

  /**
   * Error handler configuration
   */
  errorHandler?: ErrorHandlerConfig;
}

/**
 * Webhook processing result
 */
export interface WebhookProcessingResult {
  /**
   * Processing success
   */
  success: boolean;

  /**
   * Number of events processed
   */
  eventsProcessed: number;

  /**
   * Events that were extracted
   */
  events?: ParsedWebhookEvent[];

  /**
   * Processing duration in milliseconds
   */
  durationMs: number;

  /**
   * Error if processing failed
   */
  error?: string;
}

/**
 * Main webhook handler
 */
export class WebhookHandler {
  private validator: ReturnType<typeof createWebhookValidator>;
  private parser: ReturnType<typeof createWebhookParser>;
  private router: ReturnType<typeof createWebhookRouter>;
  private errorHandler: ReturnType<typeof createErrorHandler>;
  private config: WebhookHandlerConfig;

  constructor(config: WebhookHandlerConfig) {
    this.config = config;
    this.validator = createWebhookValidator(config);
    this.parser = createWebhookParser();
    this.router = createWebhookRouter(config.router);
    this.errorHandler = createErrorHandler(config.errorHandler);

    // Register handlers
    if (config.handlers.onText) this.router.onText(config.handlers.onText);
    if (config.handlers.onMedia) this.router.onMedia(config.handlers.onMedia);
    if (config.handlers.onLocation) this.router.onLocation(config.handlers.onLocation);
    if (config.handlers.onInteractive) this.router.onInteractive(config.handlers.onInteractive);
    if (config.handlers.onCall) this.router.onCall(config.handlers.onCall);
    if (config.handlers.onStatus) this.router.onStatus(config.handlers.onStatus);
    if (config.handlers.onUnknown) this.router.onUnknown(config.handlers.onUnknown);
    if (config.handlers.onError) this.router.onError(config.handlers.onError);
  }

  /**
   * Handle verification challenge (GET request)
   */
  handleChallenge(request: Request): Response {
    const url = new URL(request.url);
    return this.validator.handleChallenge(url.searchParams);
  }

  /**
   * Process webhook event (POST request)
   */
  private async processWebhook(request: Request): Promise<WebhookProcessingResult> {
    const startTime = Date.now();

    // Get signature header
    const signature = request.headers.get("X-Hub-Signature-256");

    // Get raw body
    const body = await request.text();

    // Validate signature and payload
    const validation = this.validator.validate(signature, body);
    if (!validation.valid || !validation.event) {
      throw validation.error === "Invalid webhook signature"
        ? WebhookError.invalidSignature()
        : WebhookError.invalidPayload({ reason: validation.error });
    }

    // Extract events
    const events = this.parser.extractAll(validation.event);

    // Route events to handlers
    await this.router.route(events);

    const durationMs = Date.now() - startTime;

    if (this.config.debug) {
      console.log(`[Webhook] Processed ${events.length} events in ${durationMs}ms`);
    }

    return {
      success: true,
      eventsProcessed: events.length,
      events,
      durationMs,
    };
  }

  /**
   * Handle webhook HTTP request
   */
  async handle(request: Request): Promise<Response> {
    try {
      // Handle verification challenge (GET)
      if (request.method === "GET") {
        return this.handleChallenge(request);
      }

      // Handle webhook event (POST)
      if (request.method === "POST") {
        const timeout = this.config.timeout || 5000;

        // Process with timeout (Kapso requires response within 5s)
        const result = await withTimeout(
          this.processWebhook(request),
          timeout
        );

        // Return success response
        return new Response(
          JSON.stringify({
            success: true,
            processed: result.eventsProcessed,
          }),
          {
            status: 200,
            headers: { "Content-Type": "application/json" },
          }
        );
      }

      // Method not allowed
      return new Response("Method Not Allowed", { status: 405 });
    } catch (error) {
      return this.errorHandler.handle(error);
    }
  }

  /**
   * Get handler as standard Request => Response function
   */
  asRequestHandler(): (request: Request) => Promise<Response> {
    return this.handle.bind(this);
  }
}

/**
 * Create webhook handler instance
 *
 * @example
 * const handler = createWebhookHandler({
 *   secret: process.env.KAPSO_WEBHOOK_SECRET!,
 *   verifyToken: process.env.KAPSO_VERIFY_TOKEN!,
 *   handlers: {
 *     onText: async (event) => {
 *       await processMessage(event);
 *     },
 *     onStatus: async (event) => {
 *       await updateMessageStatus(event);
 *     },
 *   },
 * });
 *
 * // Use with any framework
 * app.post("/webhook", async (req) => {
 *   return await handler.handle(req);
 * });
 */
export function createWebhookHandler(config: WebhookHandlerConfig): WebhookHandler {
  return new WebhookHandler(config);
}
