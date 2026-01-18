/**
 * Example 6: Production Deployment with Hono
 * Deploy your agent to production with real WhatsApp integration via Kapso
 *
 * Prerequisites:
 * - Kapso account with WhatsApp Business API access
 * - Environment variables configured (see below)
 *
 * Environment Variables:
 * - KAPSO_ACCESS_TOKEN: Your Kapso access token
 * - KAPSO_PHONE_NUMBER_ID: Your WhatsApp phone number ID
 * - KAPSO_WEBHOOK_SECRET: Webhook signature secret
 * - KAPSO_VERIFY_TOKEN: Webhook verification token
 * - ANTHROPIC_API_KEY: Anthropic API key
 *
 * Run: npx tsx examples/06-production-hono.ts
 */

import { anthropic } from "@ai-sdk/anthropic";
import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { z } from "zod";
import {
	createKapsoIntegration,
	createWhatsAppAgent,
	defineTool,
	requireUserInput,
} from "../packages/core/src/index.js";

// Define parameters schemas for type inference
const bookAppointmentParams = z.object({
	customerName: requireUserInput(z.string(), {
		clarificationPrompt: "What's your name?",
		extractionPatterns: [],
	}).describe("Customer name"),
	customerPhone: requireUserInput(z.string(), {
		clarificationPrompt: "What's your phone number?",
		extractionPatterns: [/\d{10,}/],
	}).describe("Customer phone number"),
	date: requireUserInput(z.string(), {
		clarificationPrompt:
			"What date would you like to book? (YYYY-MM-DD format)",
		extractionPatterns: [/\d{4}-\d{2}-\d{2}/],
	}).describe("Date in YYYY-MM-DD format"),
	service: requireUserInput(z.string(), {
		clarificationPrompt:
			"What service would you like? (General Consultation, Dental Checkup, Eye Examination, Physical Therapy, or Vaccination)",
		extractionPatterns: [
			/(?:General Consultation|Dental Checkup|Eye Examination|Physical Therapy|Vaccination)/i,
		],
	}).describe("Type of service"),
	time: requireUserInput(z.string(), {
		clarificationPrompt: "What time would you prefer? (HH:MM format)",
		extractionPatterns: [/\d{2}:\d{2}/],
	}).describe("Time in HH:MM format"),
});

const checkAvailabilityParams = z.object({
	date: requireUserInput(z.string(), {
		clarificationPrompt:
			"What date would you like to check? (YYYY-MM-DD format)",
		extractionPatterns: [/\d{4}-\d{2}-\d{2}/],
	}).describe("Date in YYYY-MM-DD format"),
	service: requireUserInput(z.string(), {
		clarificationPrompt:
			"What service would you like to check availability for?",
		extractionPatterns: [
			/(?:General Consultation|Dental Checkup|Eye Examination|Physical Therapy|Vaccination)/i,
		],
	}).describe("Type of service"),
});

// Define your agent tools
const bookAppointment = defineTool({
	description: "Book an appointment for a customer",
	execute: async (params: z.infer<typeof bookAppointmentParams>, _context) => {
		// Integrate with your booking system here
		console.log(`📅 Booking appointment for ${params.customerName}:`, {
			date: params.date,
			service: params.service,
			time: params.time,
		});

		const appointmentId = `APT-${Date.now().toString(36).toUpperCase()}`;
		return {
			appointmentId,
			confirmed: true,
			customerName: params.customerName,
			customerPhone: params.customerPhone,
			date: params.date,
			message: `Appointment confirmed! ID: ${appointmentId} for ${params.date} at ${params.time}`,
			service: params.service,
			time: params.time,
		};
	},
	name: "book_appointment",
	parameters: bookAppointmentParams,
});

const checkAvailability = defineTool({
	description:
		"Check available appointment slots for a specific date and service",
	execute: async (
		params: z.infer<typeof checkAvailabilityParams>,
		_context,
	) => {
		// Query your booking system here
		// This is a simulation
		const slots = ["09:00", "10:30", "14:00", "15:30", "17:00"];
		const availableSlots = slots.filter(() => Math.random() > 0.3);

		return {
			availableSlots:
				availableSlots.length > 0 ? availableSlots : ["No slots available"],
			date: params.date,
			message:
				availableSlots.length > 0
					? `Available slots for ${params.service} on ${params.date}: ${availableSlots.join(", ")}`
					: `No slots available for ${params.service} on ${params.date}. Please try another date.`,
			service: params.service,
		};
	},
	name: "check_availability",
	parameters: checkAvailabilityParams,
});

// Validate environment variables
function validateEnv() {
	const required = [
		"KAPSO_ACCESS_TOKEN",
		"KAPSO_PHONE_NUMBER_ID",
		"KAPSO_WEBHOOK_SECRET",
		"KAPSO_VERIFY_TOKEN",
	];

	const missing = required.filter((key) => !process.env[key]);

	if (missing.length > 0) {
		console.error("❌ Missing required environment variables:");
		for (const key of missing) {
			console.error(`   - ${key}`);
		}
		console.error("\nPlease set these environment variables and try again.");
		process.exit(1);
	}
}

// Main function
async function main() {
	validateEnv();

	// Get environment variables with bracket notation (required for noUncheckedIndexedAccess)
	const accessToken = process.env["KAPSO_ACCESS_TOKEN"];
	const phoneNumberId = process.env["KAPSO_PHONE_NUMBER_ID"];
	const webhookSecret = process.env["KAPSO_WEBHOOK_SECRET"];
	const verifyToken = process.env["KAPSO_VERIFY_TOKEN"];

	// These are validated above, so we can assert they exist
	if (!accessToken || !phoneNumberId || !webhookSecret || !verifyToken) {
		throw new Error("Environment variables not set");
	}

	// Create your agent
	const agent = createWhatsAppAgent({
		model: anthropic("claude-sonnet-4-20250514"),
		systemPrompt: `You are a professional appointment booking assistant for a healthcare clinic.

Your role is to:
- Help customers book appointments using the book_appointment tool
- Check availability using the check_availability tool
- Answer questions about services and scheduling
- Provide friendly and professional support

Services available:
- General Consultation ($50)
- Dental Checkup ($75)
- Eye Examination ($60)
- Physical Therapy ($80)
- Vaccination ($25)

Working hours: Monday-Friday 9:00 AM - 6:00 PM
Location: 456 Health Street, Medical Center

Always be polite, efficient, and helpful. When booking, always confirm the details with the customer.`,
		tools: [bookAppointment, checkAvailability],
	});

	// Create Kapso integration
	const kapso = createKapsoIntegration(agent, {
		accessToken,
		debug: process.env["NODE_ENV"] !== "production",
		phoneNumberId,
		verifyToken,
		webhookSecret,
	});

	// Create Hono app
	const app = new Hono();

	// Health check
	app.get("/health", (c) => {
		return c.json({
			environment: process.env["NODE_ENV"] ?? "development",
			status: "ok",
			timestamp: new Date().toISOString(),
		});
	});

	// Webhook endpoint
	// GET: Verification challenge from Kapso
	// POST: Incoming WhatsApp messages
	app.all("/webhook", async (c) => {
		return await kapso.webhookHandler(c.req.raw);
	});

	// Optional: Send message endpoint (for testing)
	app.post("/send", async (c) => {
		try {
			const body = await c.req.json<{ to: string; text: string }>();

			if (!body.to || !body.text) {
				return c.json({ error: "Missing 'to' or 'text' field" }, 400);
			}

			const result = await kapso.apiClient.sendText(body.to, body.text);
			const firstMessage = result.messages[0];

			if (!firstMessage) {
				return c.json({ error: "No message ID returned" }, 500);
			}

			return c.json({
				messageId: firstMessage.id,
				success: true,
			});
		} catch (error) {
			console.error("Error sending message:", error);
			return c.json({ error: "Failed to send message" }, 500);
		}
	});

	// Start server
	const port = Number.parseInt(process.env["PORT"] ?? "3000", 10);

	console.log(`
🚀 WhatsAgent Production Server

Environment: ${process.env["NODE_ENV"] ?? "development"}
Port: ${port}
Webhook URL: http://localhost:${port}/webhook

⚠️  Configuration Steps:
   1. Use ngrok for local testing: ngrok http ${port}
   2. Configure webhook URL in Kapso dashboard:
      https://app.kapso.io/settings/webhooks
   3. Set webhook URL to: https://your-ngrok-url.ngrok.io/webhook

📱 Your agent is now ready to receive WhatsApp messages!
`);

	serve({
		fetch: app.fetch,
		port,
	});
}

// Run
main().catch(console.error);
