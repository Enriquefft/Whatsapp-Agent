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

import { createWhatsAppAgent, createKapsoIntegration } from "../packages/core/src/index.js";
import { anthropic } from "@ai-sdk/anthropic";
import { z } from "zod";
import { Hono } from "hono";
import { serve } from "@hono/node-server";

// Define your agent tools
// Note: Using inline type to avoid Zod v3/v4 compatibility issues
const bookAppointment = {
  name: "book_appointment",
  description: "Book an appointment for a customer",
  parameters: z.object({
    date: z.string().describe("Date in YYYY-MM-DD format"),
    time: z.string().describe("Time in HH:MM format"),
    service: z.string().describe("Type of service"),
    customerName: z.string().describe("Customer name"),
    customerPhone: z.string().describe("Customer phone number"),
  }) as any,
  execute: async ({ date, time, service, customerName, customerPhone }) => {
    // Integrate with your booking system here
    console.log(`📅 Booking appointment for ${customerName}:`, { date, time, service });

    const appointmentId = `APT-${Date.now().toString(36).toUpperCase()}`;
    return {
      confirmed: true,
      appointmentId,
      date,
      time,
      service,
      customerName,
      customerPhone,
      message: `Appointment confirmed! ID: ${appointmentId} for ${date} at ${time}`,
    };
  },
};

const checkAvailability = {
  name: "check_availability",
  description: "Check available appointment slots for a specific date and service",
  parameters: z.object({
    date: z.string().describe("Date in YYYY-MM-DD format"),
    service: z.string().describe("Type of service"),
  }) as any,
  execute: async ({ date, service }) => {
    // Query your booking system here
    // This is a simulation
    const slots = ["09:00", "10:30", "14:00", "15:30", "17:00"];
    const availableSlots = slots.filter(() => Math.random() > 0.3);

    return {
      date,
      service,
      availableSlots: availableSlots.length > 0 ? availableSlots : ["No slots available"],
      message:
        availableSlots.length > 0
          ? `Available slots for ${service} on ${date}: ${availableSlots.join(", ")}`
          : `No slots available for ${service} on ${date}. Please try another date.`,
    };
  },
};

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
    missing.forEach((key) => console.error(`   - ${key}`));
    console.error("\nPlease set these environment variables and try again.");
    process.exit(1);
  }
}

// Main function
async function main() {
  validateEnv();

  // Create your agent
  const agent = createWhatsAppAgent({
    model: anthropic("claude-sonnet-4-20250514") as any,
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
    accessToken: process.env.KAPSO_ACCESS_TOKEN!,
    phoneNumberId: process.env.KAPSO_PHONE_NUMBER_ID!,
    webhookSecret: process.env.KAPSO_WEBHOOK_SECRET!,
    verifyToken: process.env.KAPSO_VERIFY_TOKEN!,
    debug: process.env.NODE_ENV !== "production",
  });

  // Create Hono app
  const app = new Hono();

  // Health check
  app.get("/health", (c) => {
    return c.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || "development",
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

      return c.json({
        success: true,
        messageId: result.messages[0].id,
      });
    } catch (error) {
      console.error("Error sending message:", error);
      return c.json({ error: "Failed to send message" }, 500);
    }
  });

  // Start server
  const port = parseInt(process.env.PORT || "3000", 10);

  console.log(`
🚀 WhatsAgent Production Server

Environment: ${process.env.NODE_ENV || "development"}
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
