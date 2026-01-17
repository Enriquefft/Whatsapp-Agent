/**
 * Example 1: Basic Local Agent
 * Simple customer support agent running locally with Ollama
 *
 * Prerequisites:
 * - Ollama running: ollama serve
 * - Model pulled: ollama pull llama3.2
 *
 * Run: npx tsx examples/01-basic-local.ts
 */

import { ollama } from "ollama-ai-provider-v2";
import { z } from "zod";
import {
	createWhatsAppAgent,
	defineTool,
	startCLISimulator,
} from "../packages/core/src/index.js";

// Mock order database
const orderDatabase: Record<string, { status: string; eta: string }> = {
	"ORD-123": { status: "Shipped", eta: "Tomorrow" },
	"ORD-456": { status: "Processing", eta: "3-5 business days" },
	"ORD-789": { status: "Delivered", eta: "Already delivered" },
};

// Define a simple order lookup tool
// defineTool returns Tool<{ orderId: string }, { found: boolean; ... }> with precise types
const lookupOrder = defineTool({
	description: "Look up order status by order ID",
	name: "lookup_order",
	parameters: z.object({
		orderId: z.string().describe("The order ID to look up"),
	}),
	execute: async ({ orderId }, _context) => {
		const order = orderDatabase[orderId];
		if (!order) {
			return { found: false, message: `Order ${orderId} not found` };
		}
		return { found: true, orderId, ...order };
	},
});

// Main function
async function main() {
	console.log("🚀 Starting WhatsAgent CLI Simulator...");
	console.log("📋 Make sure Ollama is running: ollama serve");
	console.log("");

	// Create agent with Ollama model
	const agent = createWhatsAppAgent({
		model: ollama("llama3.2"),
		systemPrompt: `You are a helpful customer support assistant for an e-commerce store.

Your role is to:
- Help customers track their orders using the lookup_order tool
- Answer questions about products and shipping
- Provide friendly and professional support

When a customer asks about an order, use the lookup_order tool with their order ID.
Common order IDs for testing: ORD-123, ORD-456, ORD-789

Always be polite and helpful.`,
		tools: [lookupOrder],
	});

	// Start CLI simulator
	await startCLISimulator(agent);
}

// Run
main().catch(console.error);
