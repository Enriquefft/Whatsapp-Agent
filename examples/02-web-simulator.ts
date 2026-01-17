/**
 * Example 2: Web Simulator
 * Test your agent in a web browser interface
 *
 * Prerequisites:
 * - Ollama running: ollama serve
 * - Model pulled: ollama pull llama3.2
 *
 * Run: npx tsx examples/02-web-simulator.ts
 * Then open: http://localhost:3000
 */

import { createWhatsAppAgent, startWebSimulator } from "../packages/core/src/index.js";
import { ollama } from "ollama-ai-provider-v2";
import { z } from "zod";

// Define a restaurant booking tool
// Note: Using inline type to avoid Zod v3/v4 compatibility issues
const bookTable = {
  name: "book_table",
  description: "Book a table at the restaurant",
  parameters: z.object({
    date: z.string().describe("Date in YYYY-MM-DD format"),
    time: z.string().describe("Time in HH:MM format"),
    guests: z.number().int().positive().describe("Number of guests"),
    name: z.string().describe("Customer name"),
  }) as any,
  execute: async ({ date, time, guests, name }) => {
    // Simulate booking
    const bookingId = `BK-${Date.now().toString(36).toUpperCase()}`;
    return {
      confirmed: true,
      bookingId,
      date,
      time,
      guests,
      name,
      message: `Table booked for ${guests} guests on ${date} at ${time}. Confirmation: ${bookingId}`,
    };
  },
};

// Check availability tool
const checkAvailability = {
  name: "check_availability",
  description: "Check table availability for a specific date and time",
  parameters: z.object({
    date: z.string().describe("Date in YYYY-MM-DD format"),
    time: z.string().describe("Time in HH:MM format"),
    guests: z.number().int().positive().describe("Number of guests"),
  }) as any,
  execute: async ({ date, time, guests }) => {
    // Simulate availability check
    const available = Math.random() > 0.3; // 70% chance available
    return {
      date,
      time,
      guests,
      available,
      message: available
        ? `Table available for ${guests} guests on ${date} at ${time}`
        : `Sorry, no tables available for ${guests} guests at that time. Try 30 minutes earlier or later.`,
    };
  },
};

// Main function
async function main() {
  console.log("🍽️  Starting WhatsAgent Web Simulator...");
  console.log("📋 Make sure Ollama is running: ollama serve");
  console.log("");

  // Create agent
  const agent = createWhatsAppAgent({
    model: ollama("llama3.2") as any,
    systemPrompt: `You are a friendly restaurant booking assistant for "La Bella Italia".

Your role is to:
- Help customers book tables using the book_table tool
- Check availability using the check_availability tool
- Answer questions about the restaurant
- Provide information about menu and hours

Restaurant Information:
- Name: La Bella Italia
- Cuisine: Authentic Italian
- Hours: Mon-Sun 11:00 AM - 10:00 PM
- Capacity: 2-10 guests per booking
- Address: 123 Main Street

Popular dishes:
- Margherita Pizza ($14)
- Pasta Carbonara ($18)
- Tiramisu ($8)

Always be warm, welcoming, and professional. If a customer wants to book, first check availability, then proceed with the booking.`,
    tools: [bookTable, checkAvailability],
  });

  // Start web simulator
  await startWebSimulator(agent, { port: 3000 });
}

// Run
main().catch(console.error);
