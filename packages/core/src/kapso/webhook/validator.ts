/**
 * Kapso Webhook Signature Validator
 * Verifies X-Hub-Signature-256 HMAC signatures from Kapso webhooks
 */

import { createHmac, timingSafeEqual } from "node:crypto";
import type { WebhookConfig, ValidationResult } from "./types.js";
import { WebhookEventSchema, type WebhookEvent } from "./types.js";

/**
 * Verify webhook signature using HMAC SHA-256
 * Implements Meta's webhook signature verification
 *
 * @param signature - X-Hub-Signature-256 header value (format: "sha256=<hash>")
 * @param body - Raw request body as string or Buffer
 * @param secret - Webhook secret from Kapso dashboard
 * @returns true if signature is valid
 *
 * @example
 * const signature = request.headers.get("X-Hub-Signature-256");
 * const body = await request.text();
 * const valid = verifySignature(signature, body, config.secret);
 */
export function verifySignature(
  signature: string | null | undefined,
  body: string | Buffer,
  secret: string
): boolean {
  if (!signature) {
    return false;
  }

  // Extract hash from "sha256=<hash>" format
  const parts = signature.split("=");
  if (parts.length !== 2 || parts[0] !== "sha256") {
    return false;
  }

  const expectedHash = parts[1];
  if (!expectedHash) {
    return false;
  }

  // Compute HMAC SHA-256
  const hmac = createHmac("sha256", secret);
  hmac.update(body);
  const computedHash = hmac.digest("hex");

  // Timing-safe comparison to prevent timing attacks
  try {
    const expectedBuffer = Buffer.from(expectedHash, "hex");
    const computedBuffer = Buffer.from(computedHash, "hex");

    if (expectedBuffer.length !== computedBuffer.length) {
      return false;
    }

    return timingSafeEqual(expectedBuffer, computedBuffer);
  } catch {
    return false;
  }
}

/**
 * Validate webhook event payload structure using Zod schema
 *
 * @param body - Raw request body as string
 * @returns Validated WebhookEvent or null if invalid
 */
export function parseWebhookEvent(body: string): WebhookEvent | null {
  try {
    const data = JSON.parse(body);
    return WebhookEventSchema.parse(data);
  } catch {
    return null;
  }
}

/**
 * Validate webhook request (signature + payload)
 *
 * @param signature - X-Hub-Signature-256 header value
 * @param body - Raw request body
 * @param config - Webhook configuration
 * @returns Validation result with event if valid
 *
 * @example
 * const result = validateWebhook(
 *   request.headers.get("X-Hub-Signature-256"),
 *   await request.text(),
 *   config
 * );
 *
 * if (!result.valid) {
 *   return new Response(result.error, { status: 401 });
 * }
 *
 * // Process result.event
 */
export function validateWebhook(
  signature: string | null | undefined,
  body: string,
  config: WebhookConfig
): ValidationResult {
  // Verify signature
  if (!verifySignature(signature, body, config.secret)) {
    return {
      valid: false,
      error: "Invalid webhook signature",
    };
  }

  // Parse and validate event structure
  const event = parseWebhookEvent(body);
  if (!event) {
    return {
      valid: false,
      error: "Invalid webhook payload structure",
    };
  }

  return {
    valid: true,
    event,
  };
}

/**
 * Handle webhook verification challenge (GET request)
 * Kapso sends this when you first configure the webhook URL
 *
 * @param queryParams - URL search params from request
 * @param verifyToken - Verification token from config
 * @returns Response with challenge or error
 *
 * @example
 * // GET /?hub.mode=subscribe&hub.verify_token=TOKEN&hub.challenge=CHALLENGE
 * const url = new URL(request.url);
 * const response = handleVerificationChallenge(url.searchParams, config.verifyToken);
 */
export function handleVerificationChallenge(
  queryParams: URLSearchParams,
  verifyToken: string
): Response {
  const mode = queryParams.get("hub.mode");
  const token = queryParams.get("hub.verify_token");
  const challenge = queryParams.get("hub.challenge");

  if (mode === "subscribe" && token === verifyToken && challenge) {
    // Return challenge to complete verification
    return new Response(challenge, {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  }

  // Invalid verification request
  return new Response("Forbidden", { status: 403 });
}

/**
 * Create webhook validator instance with configuration
 */
export class WebhookValidator {
  constructor(private config: WebhookConfig) {}

  /**
   * Verify webhook signature
   */
  verifySignature(signature: string | null | undefined, body: string | Buffer): boolean {
    return verifySignature(signature, body, this.config.secret);
  }

  /**
   * Parse webhook event
   */
  parseEvent(body: string): WebhookEvent | null {
    return parseWebhookEvent(body);
  }

  /**
   * Validate webhook (signature + payload)
   */
  validate(signature: string | null | undefined, body: string): ValidationResult {
    return validateWebhook(signature, body, this.config);
  }

  /**
   * Handle verification challenge
   */
  handleChallenge(queryParams: URLSearchParams): Response {
    return handleVerificationChallenge(queryParams, this.config.verifyToken);
  }
}

/**
 * Create webhook validator
 */
export function createWebhookValidator(config: WebhookConfig): WebhookValidator {
  return new WebhookValidator(config);
}
