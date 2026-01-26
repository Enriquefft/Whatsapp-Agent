/**
 * Pausiva Kapso Webhook Handler
 * Handles incoming WhatsApp messages via Kapso
 */

import { FrameworkHandlers, InMemoryStatusTracker } from "whatsagent";
import { pausivaAgent } from "../../../pausiva-agent";

// =============================================================================
// Status Tracker
// =============================================================================

// Initialize status tracker to monitor message delivery
const statusTracker = new InMemoryStatusTracker();

// =============================================================================
// Environment Configuration
// =============================================================================

// Get Kapso credentials from environment
const accessTokenEnv = process.env.KAPSO_ACCESS_TOKEN;
const phoneNumberIdEnv = process.env.KAPSO_PHONE_NUMBER_ID;
const verifyTokenEnv = process.env.KAPSO_VERIFY_TOKEN;
const webhookSecret = process.env.KAPSO_WEBHOOK_SECRET;

// Validate credentials
if (!accessTokenEnv) {
	throw new Error(
		"KAPSO_ACCESS_TOKEN is required. Get this from your Kapso dashboard (api_key field)."
	);
}

if (!phoneNumberIdEnv) {
	throw new Error(
		"KAPSO_PHONE_NUMBER_ID is required. Get this from your Kapso dashboard (phone_number field)."
	);
}

if (!verifyTokenEnv) {
	throw new Error(
		"KAPSO_VERIFY_TOKEN is required. Set this to any random string you create."
	);
}

// TypeScript-safe values after validation
const accessToken: string = accessTokenEnv;
const phoneNumberId: string = phoneNumberIdEnv;
const verifyToken: string = verifyTokenEnv;

// Webhook secret is optional for demo
const isProduction = process.env.NODE_ENV === "production";

// =============================================================================
// Create Handlers
// =============================================================================

const { GET, POST } = FrameworkHandlers.nextjs(pausivaAgent, {
	accessToken,
	phoneNumberId,
	verifyToken,
	...(webhookSecret ? { webhookSecret } : {}),
	debug: !isProduction,
	webhookTimeout: 30000, // Increase timeout to 30s to allow for LLM calls
	apiTimeout: 60000, // Increase API timeout to 60s

	// Handle status updates for outbound messages
	onStatusUpdate: async (status) => {
		await statusTracker.updateStatus(status);

		// Log when messages are read
		if (status.status === "read") {
			console.log(
				`[Pausiva] Message read by ${status.recipientId} at ${status.timestamp.toISOString()}`
			);
		}
	},
});

export { GET, POST };
