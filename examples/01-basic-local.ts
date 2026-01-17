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
    startCLISimulator,
    type Tool,
} from "../packages/core/src/index.js";

// Define a simple order lookup tool
// Note: Using inline type to avoid Zod v3/v4 compatibility issues
const lookupOrder: Tool = {
    description: "Look up order status by order ID",
    execute: async ({ orderId }) => {
        // Simulate database lookup
        const orders: Record<
            string,
            { status: string; trackingNumber: string; estimatedDelivery: string }
        > = {
            "ORD-123": {
                estimatedDelivery: "2026-01-18",
                status: "shipped",
                trackingNumber: "1Z999AA10123456784",
            },
            "ORD-456": {
                estimatedDelivery: "2026-01-20",
                status: "processing",
                trackingNumber: "",
            },
            "ORD-789": {
                estimatedDelivery: "2026-01-15",
                status: "delivered",
                trackingNumber: "1Z999AA10123456785",
            },
        };

        const order = orders[orderId];
        if (!order) {
            return { error: `Order ${orderId} not found` };
        }

        return {
            orderId,
            ...order,
        };
    },
    name: "lookup_order",
    parameters: z.object({
        orderId: z.string().describe("The order ID to look up"),
    }),
};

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
