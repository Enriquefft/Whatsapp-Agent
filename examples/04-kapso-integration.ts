/**
 * Example 4: Kapso WhatsApp Integration (Production Ready)
 *
 * Demonstrates production WhatsApp integration using Kapso:
 * - Webhook setup and validation
 * - Message handling (text, media, location, interactive)
 * - Framework integration (Express/Hono/Next.js)
 * - Message routing
 *
 * This is a complete webhook handler setup.
 * In production, use with actual Kapso credentials.
 *
 * Run: npx tsx examples/04-kapso-integration.ts
 */

import { anthropic } from "@ai-sdk/anthropic";
import { z } from "zod";
import {
	createKapsoIntegration,
	createWhatsAppAgent,
	defineTool,
} from "../packages/core/src/index.js";

// =============================================================================
// Agent Setup
// =============================================================================

// Define tools for the agent
const getWeather = defineTool({
	description: "Get current weather for a location",
	execute: async ({ location, unit }) => {
		// Mock weather service
		return {
			condition: "Partly Cloudy",
			humidity: 65,
			location,
			temperature: unit === "C" ? 22 : 72,
			windSpeed: 12,
		};
	},
	name: "get_weather",
	parameters: z.object({
		location: z.string().describe("City or location name"),
		unit: z.enum(["C", "F"]).default("F").describe("Temperature unit"),
	}),
});

const scheduleAppointment = defineTool({
	description: "Schedule an appointment at the clinic",
	execute: async ({ patientName, dateTime, reason, phone: _phone }) => {
		return {
			appointmentId: `APT-${Date.now()}`,
			confirmation: "We'll send you a reminder on WhatsApp",
			dateTime,
			patientName,
			reason,
			status: "Confirmed",
			success: true,
		};
	},
	name: "schedule_appointment",
	parameters: z.object({
		dateTime: z.string().describe("ISO 8601 format"),
		patientName: z.string(),
		phone: z.string(),
		reason: z.string(),
	}),
});

// Create agent
const agent = createWhatsAppAgent({
	model: anthropic("claude-3-5-sonnet-20241022"),
	systemPrompt: `You are a helpful WhatsApp assistant for a service provider.
You can help with:
- Answering questions about services
- Checking weather information
- Scheduling appointments
- Providing support

Be friendly, concise, and helpful. Keep responses suitable for WhatsApp (short messages).`,
	tools: [getWeather, scheduleAppointment],
});

// =============================================================================
// Kapso Integration Setup
// =============================================================================

// Create Kapso integration
// In production, configure with real credentials:
// - KAPSO_ACCESS_TOKEN: Your Kapso access token
// - KAPSO_PHONE_NUMBER_ID: Your WhatsApp Business phone number ID
// - KAPSO_WEBHOOK_SECRET: Webhook signature secret
// - KAPSO_VERIFY_TOKEN: Webhook verification token

const kapsoIntegration = createKapsoIntegration(agent, {
	accessToken: process.env["KAPSO_ACCESS_TOKEN"] ?? "demo-access-token",
	debug: true,
	phoneNumberId: process.env["KAPSO_PHONE_NUMBER_ID"] ?? "1234567890",
	verifyToken: process.env["KAPSO_VERIFY_TOKEN"] ?? "demo-verify-token",
	webhookSecret: process.env["KAPSO_WEBHOOK_SECRET"] ?? "demo-webhook-secret",
});

// =============================================================================
// Webhook Endpoint Example
// =============================================================================

/**
 * Express.js example:
 *
 * import express from "express";
 * const app = express();
 * app.use(express.json());
 *
 * // Webhook GET for verification (Kapso verification flow)
 * app.get("/webhook", async (req, res) => {
 *   const response = await kapsoIntegration.webhookHandler(req);
 *   res.status(response.status).send(await response.text());
 * });
 *
 * // Webhook POST for incoming events
 * app.post("/webhook", async (req, res) => {
 *   const response = await kapsoIntegration.webhookHandler(req);
 *   res.status(response.status).send(await response.text());
 * });
 *
 * app.listen(3000);
 */

// =============================================================================
// Hono.js example:
//
// import { Hono } from "hono";
// const app = new Hono();
//
// app.all("/webhook", async (c) => {
//   return await kapsoIntegration.webhookHandler(c.req.raw);
// });
//
// export default app;
// =============================================================================

// =============================================================================
// Next.js App Router example:
//
// // app/api/webhook/route.ts
// export async function GET(request: Request) {
//   return await kapsoIntegration.webhookHandler(request);
// }
//
// export async function POST(request: Request) {
//   return await kapsoIntegration.webhookHandler(request);
// }
// =============================================================================

// =============================================================================
// Demonstration
// =============================================================================

console.log("🚀 Kapso WhatsApp Integration Setup");
console.log("=".repeat(50));
console.log("");
console.log("✅ Integration initialized with:");
console.log(
	`   - Phone Number ID: ${process.env["KAPSO_PHONE_NUMBER_ID"] ?? "1234567890"}`,
);
console.log("   - Debug Mode: enabled");
console.log("");
console.log("📋 Integration Features:");
console.log("   - Text message handling");
console.log("   - Media message support (images, videos, documents)");
console.log("   - Location message handling");
console.log("   - Interactive message support (buttons, lists)");
console.log("   - Call event tracking");
console.log("   - Message status updates");
console.log("");
console.log("🔗 Webhook Configuration:");
console.log("   POST: /webhook");
console.log("   GET:  /webhook (for verification)");
console.log("");
console.log("📚 Framework Examples:");
console.log("   - Express.js setup (see code comments)");
console.log("   - Hono.js setup (see code comments)");
console.log("   - Next.js API routes (see code comments)");
console.log("");
console.log("To use in production:");
console.log("   1. Set environment variables:");
console.log("      - KAPSO_ACCESS_TOKEN");
console.log("      - KAPSO_PHONE_NUMBER_ID");
console.log("      - KAPSO_WEBHOOK_SECRET");
console.log("      - KAPSO_VERIFY_TOKEN");
console.log("   2. Deploy your webhook endpoint");
console.log("   3. Configure webhook URL in Kapso dashboard");

export { kapsoIntegration, agent };
