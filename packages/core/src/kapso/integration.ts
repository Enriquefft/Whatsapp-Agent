/**
 * Kapso Integration
 * High-level integration for Kapso webhooks + API client
 */

import type { Agent } from "../types/agent.js";
import type { WebhookHandlerConfig } from "./webhook/handler.js";

import { createWebhookHandler } from "./webhook/handler.js";
import { createKapsoClient } from "./api/client.js";
import { createProductionTextHandler } from "../agent/handlers/production.js";

/**
 * Kapso integration configuration
 */
export interface KapsoIntegrationConfig {
  /**
   * Access token from Kapso dashboard
   */
  accessToken: string;

  /**
   * Phone number ID from Kapso dashboard
   */
  phoneNumberId: string;

  /**
   * Webhook secret for signature verification
   */
  webhookSecret: string;

  /**
   * Webhook verification token
   */
  verifyToken: string;

  /**
   * Tenant ID (for multi-tenant deployments)
   */
  tenantId?: string;

  /**
   * API base URL
   * Default: https://graph.facebook.com/v21.0
   */
  apiBaseUrl?: string;

  /**
   * API request timeout (ms)
   * Default: 30000
   */
  apiTimeout?: number;

  /**
   * Webhook processing timeout (ms)
   * Default: 5000 (Kapso requirement)
   */
  webhookTimeout?: number;

  /**
   * Mark messages as read automatically
   * Default: true
   */
  markAsRead?: boolean;

  /**
   * Enable debug logging
   * Default: false
   */
  debug?: boolean;
}

/**
 * Kapso integration result
 */
export interface KapsoIntegration {
  /**
   * Webhook handler (Request => Response)
   */
  webhookHandler: (request: Request) => Promise<Response>;

  /**
   * API client for sending messages
   */
  apiClient: ReturnType<typeof createKapsoClient>;

  /**
   * Raw webhook handler instance
   */
  webhook: ReturnType<typeof createWebhookHandler>;
}

/**
 * Create Kapso integration for agent
 *
 * Sets up webhook handling and API client with production message handler
 *
 * @param agent - Agent instance
 * @param config - Kapso configuration
 * @returns Integration with webhook handler and API client
 *
 * @example
 * // Create agent
 * const agent = createWhatsAppAgent({
 *   model: anthropic("claude-3-5-sonnet-20241022"),
 *   systemPrompt: "You are a helpful assistant.",
 *   tools: [myTool],
 * });
 *
 * // Create Kapso integration
 * const kapso = createKapsoIntegration(agent, {
 *   accessToken: process.env.KAPSO_ACCESS_TOKEN!,
 *   phoneNumberId: process.env.KAPSO_PHONE_NUMBER_ID!,
 *   webhookSecret: process.env.KAPSO_WEBHOOK_SECRET!,
 *   verifyToken: process.env.KAPSO_VERIFY_TOKEN!,
 * });
 *
 * // Use with any framework
 * // Hono
 * app.post("/webhook", async (c) => {
 *   return await kapso.webhookHandler(c.req.raw);
 * });
 *
 * // Next.js
 * export async function POST(req: Request) {
 *   return await kapso.webhookHandler(req);
 * }
 *
 * // Express
 * app.post("/webhook", async (req, res) => {
 *   const response = await kapso.webhookHandler(req);
 *   res.status(response.status).send(await response.text());
 * });
 */
export function createKapsoIntegration(
  agent: Agent,
  config: KapsoIntegrationConfig
): KapsoIntegration {
  // Create API client config with conditional optional properties
  const apiClientConfig: Parameters<typeof createKapsoClient>[0] = {
    accessToken: config.accessToken,
    phoneNumberId: config.phoneNumberId,
  };
  if (config.apiBaseUrl !== undefined) {
    apiClientConfig.baseUrl = config.apiBaseUrl;
  }
  if (config.apiTimeout !== undefined) {
    apiClientConfig.timeout = config.apiTimeout;
  }
  if (config.debug !== undefined) {
    apiClientConfig.debug = config.debug;
  }
  const apiClient = createKapsoClient(apiClientConfig);

  // Create production message handler with conditional options
  const textHandlerOptions: Parameters<typeof createProductionTextHandler>[2] = {
    markAsRead: config.markAsRead ?? true,
  };
  if (config.tenantId !== undefined) {
    textHandlerOptions.tenantId = config.tenantId;
  }
  const textHandler = createProductionTextHandler(agent, apiClient, textHandlerOptions);

  // Build handlers object with conditional optional properties
  const handlers: WebhookHandlerConfig["handlers"] = {
    // Handle text messages
    onText: textHandler,

    // Handle media messages (with captions)
    onMedia: textHandler,

    // Error handling
    onError: async (error, event) => {
      console.error(`[Kapso] Handler error for ${event.type}:`, error);
    },
  };

  // Conditionally add debug handlers
  if (config.debug) {
    handlers.onStatus = async (event) => {
      console.log(`[Kapso] Status update: ${event.messageId} -> ${event.status}`);
    };
    handlers.onCall = async (event) => {
      console.log(`[Kapso] Call event: ${event.callId} (${event.status})`);
    };
  }

  // Build error handler config with conditional optional properties
  const errorHandler: WebhookHandlerConfig["errorHandler"] = {
    logErrors: true,
  };
  if (config.debug !== undefined) {
    errorHandler.includeDetails = config.debug;
  }

  // Create webhook handler config
  const webhookHandlerConfig: WebhookHandlerConfig = {
    secret: config.webhookSecret,
    verifyToken: config.verifyToken,
    timeout: config.webhookTimeout ?? 5000,
    handlers,
    errorHandler,
  };
  if (config.debug !== undefined) {
    webhookHandlerConfig.debug = config.debug;
  }

  const webhook = createWebhookHandler(webhookHandlerConfig);

  return {
    webhookHandler: webhook.asRequestHandler(),
    apiClient,
    webhook,
  };
}

/**
 * Framework-specific handlers for production deployment
 *
 * Provides ready-to-use handlers for popular web frameworks.
 * Each handler wraps the Kapso integration for the specific framework's conventions.
 */
export const FrameworkHandlers = {
  /**
   * Setup for Hono
   */
  hono: (agent: Agent, config: KapsoIntegrationConfig) => {
    const integration = createKapsoIntegration(agent, config);

    return {
      // GET /webhook - verification challenge
      // POST /webhook - incoming messages
      handler: async (c: { req: { raw: Request } }) => {
        return await integration.webhookHandler(c.req.raw);
      },
      integration,
    };
  },

  /**
   * Setup for Next.js App Router
   */
  nextjs: (agent: Agent, config: KapsoIntegrationConfig) => {
    const integration = createKapsoIntegration(agent, config);

    return {
      // route.ts
      GET: async (request: Request) => {
        return await integration.webhookHandler(request);
      },
      POST: async (request: Request) => {
        return await integration.webhookHandler(request);
      },
      integration,
    };
  },

  /**
   * Setup for Express
   */
  express: (agent: Agent, config: KapsoIntegrationConfig) => {
    const integration = createKapsoIntegration(agent, config);

    return {
      handler: async (req: Request, res: Response) => {
        const response = await integration.webhookHandler(req);
        const text = await response.text();

        // @ts-expect-error - Express response type
        res.status(response.status).send(text);
      },
      integration,
    };
  },

  /**
   * Setup for Fastify
   *
   * @example
   * const { handler, integration } = KapsoSetup.fastify(agent, config);
   *
   * fastify.get('/webhook', handler);
   * fastify.post('/webhook', handler);
   */
  fastify: (agent: Agent, config: KapsoIntegrationConfig) => {
    const integration = createKapsoIntegration(agent, config);

    return {
      handler: async (
        request: { method: string; url: string; headers: Record<string, string>; body?: unknown },
        reply: { status: (code: number) => { send: (body: string) => void } }
      ) => {
        // Build full URL from Fastify request
        const protocol = request.headers["x-forwarded-proto"] ?? "http";
        const host = request.headers["host"] ?? "localhost";
        const fullUrl = `${protocol}://${host}${request.url}`;

        // Convert Fastify request to Web Request
        const webRequest = new Request(fullUrl, {
          method: request.method,
          headers: request.headers as Record<string, string>,
          body: request.method !== "GET" && request.body ? JSON.stringify(request.body) : undefined,
        });

        const response = await integration.webhookHandler(webRequest);
        reply.status(response.status).send(await response.text());
      },
      integration,
    };
  },

  /**
   * Setup for Elysia (Bun)
   *
   * @example
   * const { handler, integration } = KapsoSetup.elysia(agent, config);
   *
   * const app = new Elysia()
   *   .get('/webhook', handler)
   *   .post('/webhook', handler);
   */
  elysia: (agent: Agent, config: KapsoIntegrationConfig) => {
    const integration = createKapsoIntegration(agent, config);

    return {
      // Elysia handler receives context with request property
      handler: async (context: { request: Request }) => {
        return await integration.webhookHandler(context.request);
      },
      integration,
    };
  },
};
