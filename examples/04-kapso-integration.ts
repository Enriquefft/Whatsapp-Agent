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
  createWhatsAppAgent,
  defineTool,
  createKapsoIntegration,
  createWebhookHandler,
  createWebhookValidator,
} from "../packages/core/src/index.js";

// =============================================================================
// Agent Setup
// =============================================================================

// Define tools for the agent
const getWeather = defineTool({
  name: "get_weather",
  description: "Get current weather for a location",
  parameters: z.object({
    location: z.string().describe("City or location name"),
    unit: z.enum(["C", "F"]).default("F").describe("Temperature unit"),
  }),
  execute: async ({ location, unit }) => {
    // Mock weather service
    return {
      location,
      temperature: unit === "C" ? 22 : 72,
      condition: "Partly Cloudy",
      humidity: 65,
      windSpeed: 12,
    };
  },
});

const scheduleAppointment = defineTool({
  name: "schedule_appointment",
  description: "Schedule an appointment at the clinic",
  parameters: z.object({
    patientName: z.string(),
    dateTime: z.string().describe("ISO 8601 format"),
    reason: z.string(),
    phone: z.string(),
  }),
  execute: async ({ patientName, dateTime, reason, phone }) => {
    return {
      success: true,
      appointmentId: `APT-${Date.now()}`,
      patientName,
      dateTime,
      reason,
      status: "Confirmed",
      confirmation: "We'll send you a reminder on WhatsApp",
    };
  },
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
// - KAPSO_API_KEY: Your Kapso API key
// - KAPSO_API_URL: Kapso API endpoint
// - KAPSO_PHONE_NUMBER_ID: Your WhatsApp Business phone number ID
const kapsoConfig = {
  apiKey: process.env.KAPSO_API_KEY || "demo-key",
  apiUrl: process.env.KAPSO_API_URL || "https://api.kapso.io",
  phoneNumberId: process.env.KAPSO_PHONE_NUMBER_ID || "1234567890",
  webhookToken: process.env.KAPSO_WEBHOOK_TOKEN || "demo-webhook-token",
};

const kapsoIntegration = createKapsoIntegration({
  agent,
  kapsoConfig,
  handlers: {
    // Handle incoming text messages
    onTextMessage: async (message) => {
      console.log(`📱 Received from ${message.from}: ${message.content}`);
      return true;
    },

    // Handle media messages (images, videos, documents)
    onMediaMessage: async (message) => {
      console.log(
        `📷 Received media (${message.mediaType}) from ${message.from}`
      );
      return true;
    },

    // Handle location messages
    onLocationMessage: async (message) => {
      console.log(
        `📍 Received location from ${message.from}: ${message.latitude}, ${message.longitude}`
      );
      return true;
    },

    // Handle interactive messages (buttons, lists)
    onInteractiveMessage: async (message) => {
      console.log(`🔘 Interactive message from ${message.from}: ${message.selectedValue}`);
      return true;
    },

    // Handle call events
    onCallEvent: async (callEvent) => {
      console.log(`☎️  Call event from ${callEvent.from}: ${callEvent.callStatus}`);
      return true;
    },

    // Handle status updates
    onStatusUpdate: async (status) => {
      console.log(`📤 Message ${status.messageId} status: ${status.status}`);
      return true;
    },

    // Handle errors
    onError: async (error) => {
      console.error(`❌ Error: ${error.message}`);
    },
  },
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
 * app.get("/webhook", (req, res) => {
 *   const mode = req.query["hub.mode"];
 *   const token = req.query["hub.verify_token"];
 *   const challenge = req.query["hub.challenge"];
 *
 *   if (mode === "subscribe" && token === kapsoConfig.webhookToken) {
 *     res.status(200).send(challenge);
 *   } else {
 *     res.status(403).send("Forbidden");
 *   }
 * });
 *
 * // Webhook POST for incoming events
 * app.post("/webhook", async (req, res) => {
 *   try {
 *     await kapsoIntegration.handleWebhookEvent(req.body);
 *     res.status(200).send("OK");
 *   } catch (error) {
 *     console.error("Webhook error:", error);
 *     res.status(500).send("Internal Server Error");
 *   }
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
// app.get("/webhook", (c) => {
//   const mode = c.req.query("hub.mode");
//   const token = c.req.query("hub.verify_token");
//   const challenge = c.req.query("hub.challenge");
//
//   if (mode === "subscribe" && token === kapsoConfig.webhookToken) {
//     return c.text(challenge);
//   }
//   return c.text("Forbidden", 403);
// });
//
// app.post("/webhook", async (c) => {
//   try {
//     const body = await c.req.json();
//     await kapsoIntegration.handleWebhookEvent(body);
//     return c.text("OK");
//   } catch (error) {
//     return c.text("Internal Server Error", 500);
//   }
// });
//
// export default app;
// =============================================================================

// =============================================================================
// Next.js API Route example:
//
// // pages/api/webhook.ts
// import type { NextApiRequest, NextApiResponse } from "next";
//
// export default async function handler(
//   req: NextApiRequest,
//   res: NextApiResponse
// ) {
//   if (req.method === "GET") {
//     const mode = req.query["hub.mode"];
//     const token = req.query["hub.verify_token"];
//     const challenge = req.query["hub.challenge"];
//
//     if (mode === "subscribe" && token === kapsoConfig.webhookToken) {
//       res.status(200).send(challenge);
//     } else {
//       res.status(403).send("Forbidden");
//     }
//   } else if (req.method === "POST") {
//     try {
//       await kapsoIntegration.handleWebhookEvent(req.body);
//       res.status(200).json({ success: true });
//     } catch (error) {
//       res.status(500).json({ error: "Internal Server Error" });
//     }
//   }
// }
// =============================================================================

// =============================================================================
// Demonstration
// =============================================================================

console.log("🚀 Kapso WhatsApp Integration Setup");
console.log("=" .repeat(50));
console.log("");
console.log("✅ Integration initialized with:");
console.log(`   - Phone Number ID: ${kapsoConfig.phoneNumberId}`);
console.log(`   - API URL: ${kapsoConfig.apiUrl}`);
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
console.log("      - KAPSO_API_KEY");
console.log("      - KAPSO_PHONE_NUMBER_ID");
console.log("      - KAPSO_WEBHOOK_TOKEN");
console.log("   2. Deploy your webhook endpoint");
console.log("   3. Configure webhook URL in Kapso dashboard");

export { kapsoIntegration, agent };
