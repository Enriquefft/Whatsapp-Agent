/**
 * Kapso Webhook Signature Validator
 * Verifies X-Hub-Signature-256 HMAC signatures from Kapso webhooks
 * Supports both Kapso custom format and Meta/Facebook Cloud API format
 */

import { createHmac, timingSafeEqual } from "node:crypto";
import type { ValidationResult, WebhookConfig } from "./types.js";
import { type WebhookEvent, WebhookEventSchema } from "./types.js";

/**
 * Kapso's custom webhook payload format
 */
interface KapsoWebhookPayload {
	message: {
		context?: { from: string; id: string } | null;
		from: string;
		id: string;
		kapso?: unknown;
		text?: { body: string };
		image?: { id: string; mime_type: string; sha256: string; caption?: string };
		video?: { id: string; mime_type: string; sha256: string; caption?: string };
		audio?: { id: string; mime_type: string; sha256: string; voice?: boolean };
		document?: {
			id: string;
			mime_type: string;
			sha256: string;
			filename?: string;
			caption?: string;
		};
		sticker?: {
			id: string;
			mime_type: string;
			sha256: string;
			animated?: boolean;
		};
		location?: {
			latitude: number;
			longitude: number;
			name?: string;
			address?: string;
		};
		interactive?: {
			type: "button_reply" | "list_reply" | "nfm_reply";
			button_reply?: { id: string; title: string };
			list_reply?: { id: string; title: string; description?: string };
			nfm_reply?: { name?: string; body?: string; response_json: string };
		};
		timestamp: string;
		type: string;
	};
	conversation: {
		id: string;
		contact_name?: string;
		phone_number: string;
		phone_number_id: string;
		kapso?: unknown;
	};
	is_new_conversation?: boolean;
	phone_number_id: string;
}

/**
 * Check if payload is Kapso format
 */
function isKapsoFormat(payload: unknown): payload is KapsoWebhookPayload {
	if (typeof payload !== "object" || payload === null) {
		return false;
	}

	const obj = payload as Record<string, unknown>;
	return (
		"message" in obj &&
		"conversation" in obj &&
		"phone_number_id" in obj &&
		typeof obj["message"] === "object" &&
		obj["message"] !== null &&
		typeof obj["conversation"] === "object" &&
		obj["conversation"] !== null
	);
}

/**
 * Transform Kapso webhook payload to Meta format
 */
function transformKapsoToMeta(payload: KapsoWebhookPayload): WebhookEvent {
	const { message, conversation, phone_number_id } = payload;

	// Detect status update (outbound message)
	const isStatusUpdate =
		message.kapso &&
		typeof message.kapso === "object" &&
		"direction" in message.kapso &&
		message.kapso.direction === "outbound" &&
		"statuses" in message.kapso &&
		Array.isArray((message.kapso as { statuses: unknown }).statuses);

	// Handle status updates separately
	if (isStatusUpdate) {
		const kapsoData = message.kapso as {
			direction: string;
			statuses: Array<{
				id: string;
				status: string;
				timestamp: string;
				recipient_id: string;
				pricing?: unknown;
			}>;
		};

		console.log(
			"[Webhook Validator] Detected status update for outbound message"
		);

		return {
			object: "whatsapp_business_account",
			entry: [
				{
					id: "BUSINESS_ACCOUNT_ID",
					changes: [
						{
							field: "messages",
							value: {
								messaging_product: "whatsapp",
								metadata: {
									display_phone_number: conversation.phone_number,
									phone_number_id: phone_number_id,
								},
								statuses: kapsoData.statuses as never[], // Status updates go in statuses array
							},
						},
					],
				},
			],
		};
	}

	// Detect outbound message echo (Kapso echoing our sent message)
	const isOutboundEcho =
		message.kapso &&
		typeof message.kapso === "object" &&
		"direction" in message.kapso &&
		message.kapso.direction === "outbound";

	// Skip outbound message echoes - these are confirmations of messages we sent
	if (isOutboundEcho) {
		console.log(
			"[Webhook Validator] Skipping outbound message echo (confirmation of sent message)"
		);

		// Return empty webhook event (will be filtered out by parser)
		return {
			object: "whatsapp_business_account",
			entry: [
				{
					id: "BUSINESS_ACCOUNT_ID",
					changes: [
						{
							field: "messages",
							value: {
								messaging_product: "whatsapp",
								metadata: {
									display_phone_number: conversation.phone_number,
									phone_number_id: phone_number_id,
								},
								messages: [], // Empty messages array
							},
						},
					],
				},
			],
		};
	}

	// Build the base message object for regular inbound messages
	const metaMessage: {
		from: string;
		id: string;
		timestamp: string;
		type: string;
		context?: { from: string; id: string };
		[key: string]: unknown;
	} = {
		from: message.from,
		id: message.id,
		timestamp: message.timestamp,
		type: message.type,
	};

	// Add context if it exists
	if (message.context) {
		metaMessage.context = {
			from: message.context.from,
			id: message.context.id,
		};
	}

	// Add type-specific content
	if (message["text"]) metaMessage["text"] = message["text"];
	if (message["image"]) metaMessage["image"] = message["image"];
	if (message["video"]) metaMessage["video"] = message["video"];
	if (message["audio"]) metaMessage["audio"] = message["audio"];
	if (message["document"]) metaMessage["document"] = message["document"];
	if (message["sticker"]) metaMessage["sticker"] = message["sticker"];
	if (message["location"]) metaMessage["location"] = message["location"];
	if (message["interactive"]) metaMessage["interactive"] = message["interactive"];

	// Build Meta format webhook event
	const metaEvent: WebhookEvent = {
		object: "whatsapp_business_account",
		entry: [
			{
				id: "BUSINESS_ACCOUNT_ID", // Kapso doesn't provide this
				changes: [
					{
						field: "messages",
						value: {
							messaging_product: "whatsapp",
							metadata: {
								display_phone_number: conversation.phone_number,
								phone_number_id: phone_number_id,
							},
							contacts: [
								{
									profile: {
										name: conversation.contact_name || conversation.phone_number,
									},
									wa_id: conversation.phone_number,
								},
							],
							messages: [metaMessage as never],
						},
					},
				],
			},
		],
	};

	return metaEvent;
}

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
	secret?: string,
): boolean {
	// Skip verification if secret is not provided (development/demo mode)
	if (!secret) {
		return true;
	}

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
		console.log("[Webhook Validator] Received payload type:", data.object ? "Meta format" : "Kapso format");

		// Check if it's Kapso format and transform to Meta format
		let eventData = data;
		if (isKapsoFormat(data)) {
			console.log("[Webhook Validator] Transforming Kapso format to Meta format");
			eventData = transformKapsoToMeta(data);
		}

		const result = WebhookEventSchema.parse(eventData);
		console.log("[Webhook Validator] ✅ Payload validated successfully");
		return result;
	} catch (error) {
		console.error("[Webhook Validator] ❌ Payload validation failed:");
		console.error("Payload:", body.slice(0, 500));
		console.error("Error:", error);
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
	config: WebhookConfig,
): ValidationResult {
	console.log("[Webhook Validator] Starting validation");
	console.log("[Webhook Validator] Has signature:", !!signature);
	console.log("[Webhook Validator] Has secret:", !!config.secret);
	console.log("[Webhook Validator] Body length:", body.length);

	// Verify signature
	if (!verifySignature(signature, body, config.secret)) {
		console.error("[Webhook Validator] ❌ Signature verification failed");
		return {
			error: "Invalid webhook signature",
			valid: false,
		};
	}
	console.log("[Webhook Validator] ✅ Signature verified");

	// Parse and validate event structure
	const event = parseWebhookEvent(body);
	if (!event) {
		console.error("[Webhook Validator] ❌ Payload parsing failed");
		return {
			error: "Invalid webhook payload structure",
			valid: false,
		};
	}

	console.log("[Webhook Validator] ✅ Validation complete");
	return {
		event,
		valid: true,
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
	verifyToken: string,
): Response {
	const mode = queryParams.get("hub.mode");
	const token = queryParams.get("hub.verify_token");
	const challenge = queryParams.get("hub.challenge");

	if (mode === "subscribe" && token === verifyToken && challenge) {
		// Return challenge to complete verification
		return new Response(challenge, {
			headers: { "Content-Type": "text/plain" },
			status: 200,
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
	verifySignature(
		signature: string | null | undefined,
		body: string | Buffer,
	): boolean {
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
	validate(
		signature: string | null | undefined,
		body: string,
	): ValidationResult {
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
export function createWebhookValidator(
	config: WebhookConfig,
): WebhookValidator {
	return new WebhookValidator(config);
}
