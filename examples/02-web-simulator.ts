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

import { ollama } from "ollama-ai-provider-v2";
import { z } from "zod";
import {
	createWhatsAppAgent,
	defineTool,
	startWebSimulator,
} from "../packages/core/src/index.js";

// Define parameters schemas for type inference
const bookTableParams = z.object({
	date: z.string().describe("Date in YYYY-MM-DD format"),
	guests: z.number().int().positive().describe("Number of guests"),
	name: z.string().describe("Customer name"),
	time: z.string().describe("Time in HH:MM format"),
});

const checkAvailabilityParams = z.object({
	date: z.string().describe("Date in YYYY-MM-DD format"),
	guests: z.number().int().positive().describe("Number of guests"),
	time: z.string().describe("Time in HH:MM format"),
});

// Define a restaurant booking tool
const bookTable = defineTool({
	description: "Book a table at the restaurant",
	execute: async (params: z.infer<typeof bookTableParams>, _context) => {
		// Simulate booking
		const bookingId = `BK-${Date.now().toString(36).toUpperCase()}`;
		return {
			bookingId,
			confirmed: true,
			date: params.date,
			guests: params.guests,
			message: `Table booked for ${params.guests} guests on ${params.date} at ${params.time}. Confirmation: ${bookingId}`,
			name: params.name,
			time: params.time,
		};
	},
	name: "book_table",
	parameters: bookTableParams,
});

// Check availability tool
const checkAvailability = defineTool({
	description: "Check table availability for a specific date and time",
	execute: async (
		params: z.infer<typeof checkAvailabilityParams>,
		_context,
	) => {
		// Simulate availability check
		const available = Math.random() > 0.3; // 70% chance available
		return {
			available,
			date: params.date,
			guests: params.guests,
			message: available
				? `Table available for ${params.guests} guests on ${params.date} at ${params.time}`
				: `Sorry, no tables available for ${params.guests} guests at that time. Try 30 minutes earlier or later.`,
			time: params.time,
		};
	},
	name: "check_availability",
	parameters: checkAvailabilityParams,
});

// Main function
async function main() {
	console.log("🍽️  Starting WhatsAgent Web Simulator...");
	console.log("📋 Make sure Ollama is running: ollama serve");
	console.log("");

	// Create agent
	const agent = createWhatsAppAgent({
		model: ollama("llama3.2"),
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
