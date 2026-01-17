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
import { requireUserInput } from "whatsagent/tools/provenance.js";
import { z } from "zod";
import {
    createWhatsAppAgent,
    defineTool,
    startCLISimulator,
} from "../packages/core/src/index.js";

// Mock order database
const orderDatabase: Record<string, { status: string; eta: string }> = {
    "ORD-123": { eta: "Tomorrow", status: "Shipped" },
    "ORD-456": { eta: "3-5 business days", status: "Processing" },
    "ORD-789": { eta: "Already delivered", status: "Delivered" },
};

// Define a simple order lookup tool
// defineTool returns Tool<{ orderId: string }, { found: boolean; ... }> with precise types
const lookupOrder = defineTool({
    description: "Look up order status by order ID",
    execute: async ({ orderId }, _context) => {
        const order = orderDatabase[orderId];
        if (!order) {
            return { found: false, message: `Order ${orderId} not found` };
        }
        return { found: true, orderId, ...order };
    },
    name: "lookup_order",
    parameters: z.object({
        orderId: requireUserInput(z.string(), {
            clarificationPrompt: "What's your order ID?",
        }).describe("The order ID to look up"),
    }),
});

// Main function
console.log("🚀 Starting WhatsAgent CLI Simulator...");
console.log("📋 Make sure Ollama is running: ollama serve");
console.log("");

// Create agent with Ollama model
const agent = createWhatsAppAgent({
    model: ollama("llama3.2"),
    systemPrompt: `You are a helpful customer support assistant for an e-commerce store.
You can help customers track their orders, answer questions about products, and provide friendly support.`,
    tools: [lookupOrder],
});

// Start CLI simulator
await startCLISimulator(agent);
