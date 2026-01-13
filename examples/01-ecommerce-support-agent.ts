/**
 * Example 1: E-commerce Customer Support Agent
 *
 * A production-grade support agent for an online fashion retailer that:
 * - Handles order tracking, returns, and product questions
 * - Uses RAG to answer questions from product catalog and policies
 * - Escalates to human agents for VIP customers or complex issues
 * - Supports both text and voice channels
 * - Includes proactive order status notifications
 */

import { createWhatsAppAgent, defineTool, createFlow } from "whatsagent";
import { anthropic } from "@ai-sdk/anthropic";
import { ollama } from "ollama-ai-provider";
import { z } from "zod";

// =============================================================================
// Database Types (your existing schema)
// =============================================================================

interface Order {
    id: string;
    customerId: string;
    status: "processing" | "shipped" | "delivered" | "returned";
    items: Array<{ sku: string; name: string; quantity: number; price: number }>;
    trackingNumber?: string;
    carrier?: string;
    estimatedDelivery?: Date;
    total: number;
    createdAt: Date;
}

interface Customer {
    id: string;
    name: string;
    email: string;
    phone: string;
    tier: "standard" | "gold" | "vip";
    lifetimeValue: number;
    preferences: {
        language: "en" | "es";
        notifications: boolean;
    };
}

// Mock database functions (replace with your actual DB)
const db = {
    orders: {
        findByCustomerPhone: async (phone: string): Promise<Order[]> => [],
        findById: async (id: string): Promise<Order | null> => null,
        getRecent: async (
            customerId: string,
            limit: number,
        ): Promise<Order[]> => [],
    },
    customers: {
        findByPhone: async (phone: string): Promise<Customer | null> => null,
        updatePreferences: async (
            id: string,
            prefs: Partial<Customer["preferences"]>,
        ) => { },
    },
    returns: {
        create: async (data: {
            orderId: string;
            reason: string;
            items: string[];
        }) => ({ id: "RET-123" }),
        getByOrderId: async (orderId: string) => null,
    },
};

// =============================================================================
// Tool Definitions
// =============================================================================

const lookupCustomer = defineTool({
    name: "lookup_customer",
    description: "Get customer profile and tier status by their phone number",
    parameters: z.object({
        phone: z.string().describe("Customer phone number from the conversation"),
    }),
    execute: async ({ phone }, context) => {
        const customer = await db.customers.findByPhone(phone);
        if (!customer) {
            return { found: false, message: "Customer not found in our system" };
        }
        return {
            found: true,
            name: customer.name,
            tier: customer.tier,
            lifetimeValue: customer.lifetimeValue,
            language: customer.preferences.language,
        };
    },
});

const lookupOrder = defineTool({
    name: "lookup_order",
    description:
        "Look up order details by order ID or get recent orders for a customer",
    parameters: z.object({
        orderId: z.string().optional().describe("Specific order ID to look up"),
        phone: z
            .string()
            .optional()
            .describe("Customer phone to get their recent orders"),
        limit: z.number().default(3).describe("Number of recent orders to return"),
    }),
    execute: async ({ orderId, phone, limit }, context) => {
        if (orderId) {
            const order = await db.orders.findById(orderId);
            if (!order) {
                return { found: false, message: `Order ${orderId} not found` };
            }
            return {
                found: true,
                order: {
                    id: order.id,
                    status: order.status,
                    items: order.items.map((i) => `${i.quantity}x ${i.name}`).join(", "),
                    total: `$${order.total.toFixed(2)}`,
                    tracking: order.trackingNumber
                        ? {
                            number: order.trackingNumber,
                            carrier: order.carrier,
                            eta: order.estimatedDelivery,
                        }
                        : null,
                    createdAt: order.createdAt,
                },
            };
        }

        if (phone) {
            const orders = await db.orders.findByCustomerPhone(phone);
            return {
                found: true,
                recentOrders: orders.slice(0, limit).map((o) => ({
                    id: o.id,
                    status: o.status,
                    total: `$${o.total.toFixed(2)}`,
                    date: o.createdAt,
                })),
            };
        }

        return { found: false, message: "Please provide either orderId or phone" };
    },
});

const trackShipment = defineTool({
    name: "track_shipment",
    description: "Get real-time tracking information for a shipped order",
    parameters: z.object({
        orderId: z.string().describe("The order ID to track"),
    }),
    execute: async ({ orderId }) => {
        const order = await db.orders.findById(orderId);
        if (!order || !order.trackingNumber) {
            return {
                tracked: false,
                message: "No tracking available for this order",
            };
        }

        // In production, call carrier API (FedEx, UPS, etc.)
        return {
            tracked: true,
            carrier: order.carrier,
            trackingNumber: order.trackingNumber,
            status: "In Transit",
            lastUpdate: "Package departed facility in Memphis, TN",
            estimatedDelivery: order.estimatedDelivery,
            trackingUrl: `https://track.${order.carrier?.toLowerCase()}.com/${order.trackingNumber}`,
        };
    },
});

const initiateReturn = defineTool({
    name: "initiate_return",
    description:
        "Start a return request for an order. Only call after customer confirms.",
    parameters: z.object({
        orderId: z.string(),
        reason: z.enum([
            "wrong_size",
            "defective",
            "not_as_described",
            "changed_mind",
            "other",
        ]),
        itemSkus: z.array(z.string()).describe("SKUs of items to return"),
        notes: z.string().optional(),
    }),
    execute: async ({ orderId, reason, itemSkus, notes }) => {
        const order = await db.orders.findById(orderId);
        if (!order) {
            return { success: false, message: "Order not found" };
        }

        // Check return eligibility (30-day policy)
        const daysSinceOrder = Math.floor(
            (Date.now() - order.createdAt.getTime()) / (1000 * 60 * 60 * 24),
        );
        if (daysSinceOrder > 30) {
            return {
                success: false,
                message: "This order is outside our 30-day return window",
                suggestion:
                    "I can connect you with a specialist who may be able to help",
            };
        }

        const returnRequest = await db.returns.create({
            orderId,
            reason,
            items: itemSkus,
        });

        return {
            success: true,
            returnId: returnRequest.id,
            message: "Return initiated successfully",
            nextSteps: [
                "You'll receive a prepaid shipping label via email within 1 hour",
                "Pack items in original packaging if possible",
                "Drop off at any UPS location",
                "Refund processed within 3-5 business days of receipt",
            ],
        };
    },
});

const checkProductAvailability = defineTool({
    name: "check_product_availability",
    description: "Check if a product is in stock in specific sizes/colors",
    parameters: z.object({
        query: z.string().describe("Product name or SKU"),
        size: z.string().optional(),
        color: z.string().optional(),
    }),
    execute: async ({ query, size, color }) => {
        // In production, query your inventory system
        return {
            found: true,
            product: {
                name: "Classic Fit Cotton Tee",
                sku: "TEE-CLF-001",
                price: "$29.99",
                available: true,
                sizes: ["S", "M", "L", "XL"],
                colors: ["White", "Black", "Navy"],
                lowStock: size === "M" ? true : false,
            },
        };
    },
});

// =============================================================================
// Conversation Flows
// =============================================================================

const returnFlow = createFlow({
    id: "return-request",
    trigger: {
        intents: ["return_item", "refund_request"],
        keywords: ["return", "refund", "send back"],
    },
})
    .step("select_order", {
        message: async (ctx) => {
            const orders = await db.orders.findByCustomerPhone(ctx.contact.waId);
            if (orders.length === 0) {
                return "I don't see any recent orders. Could you provide your order number?";
            }
            return "Which order would you like to return?";
        },
        inputType: "list",
        options: async (ctx) => {
            const orders = await db.orders.findByCustomerPhone(ctx.contact.waId);
            return orders.slice(0, 5).map((o) => ({
                id: o.id,
                title: `Order ${o.id}`,
                description: `${o.items.length} items - $${o.total.toFixed(2)}`,
            }));
        },
    })
    .step("select_items", {
        message: (ctx) =>
            `Which items from order ${ctx.data.select_order} would you like to return?`,
        inputType: "multi-select",
        options: async (ctx) => {
            const order = await db.orders.findById(ctx.data.select_order);
            return (
                order?.items.map((item) => ({
                    id: item.sku,
                    title: item.name,
                    description: `Qty: ${item.quantity} - $${item.price.toFixed(2)}`,
                })) || []
            );
        },
    })
    .step("select_reason", {
        message: "What's the reason for your return?",
        inputType: "list",
        options: [
            {
                id: "wrong_size",
                title: "Wrong size",
                description: "Item doesn't fit",
            },
            {
                id: "defective",
                title: "Defective",
                description: "Item is damaged or faulty",
            },
            {
                id: "not_as_described",
                title: "Not as described",
                description: "Different from listing",
            },
            {
                id: "changed_mind",
                title: "Changed my mind",
                description: "No longer want the item",
            },
        ],
    })
    .step("confirm", {
        message: (ctx) =>
            `Please confirm your return:\n\n` +
            `📦 Order: ${ctx.data.select_order}\n` +
            `📋 Items: ${ctx.data.select_items.length} item(s)\n` +
            `📝 Reason: ${ctx.data.select_reason}\n\n` +
            `Proceed with return?`,
        inputType: "buttons",
        buttons: [
            { id: "confirm", title: "✓ Confirm Return" },
            { id: "cancel", title: "✗ Cancel" },
        ],
        onInput: async (input, ctx) => {
            if (input === "confirm") {
                // Tool will be called by the agent with this data
                ctx.data.confirmed = true;
                return { complete: true };
            }
            return { abandon: true };
        },
    })
    .onComplete(async (ctx) => {
        return `Your return has been initiated! You'll receive the shipping label shortly. Return ID: ${ctx.data.returnId}`;
    })
    .onAbandon(() => "No problem! Let me know if you need anything else.");

// =============================================================================
// State Schema
// =============================================================================

const ConversationStateSchema = z.object({
    messages: z.array(z.any()),
    currentNode: z.string(),

    // Customer context
    customer: z
        .object({
            id: z.string(),
            name: z.string(),
            tier: z.enum(["standard", "gold", "vip"]),
            language: z.enum(["en", "es"]),
        })
        .nullable(),

    // Conversation tracking
    intent: z.string().nullable(),
    sentiment: z.number().default(0), // -1 to 1
    frustrationSignals: z.number().default(0),

    // Order context (for multi-turn)
    activeOrderId: z.string().nullable(),

    // Flow state
    activeFlow: z.string().nullable(),
    flowData: z.record(z.unknown()).default({}),

    // Metadata
    conversationId: z.string(),
    channel: z.enum(["text", "voice"]),
    startedAt: z.date(),
});

// =============================================================================
// Agent Configuration
// =============================================================================

const agent = createWhatsAppAgent({
    // Model selection based on environment
    model:
        process.env.NODE_ENV === "production"
            ? anthropic("claude-sonnet-4-20250514")
            : ollama("llama3.2"),

    // Kapso configuration
    kapso: {
        apiKey: process.env.KAPSO_API_KEY!,
        enrichment: {
            includeConversationHistory: true,
            includeContactMetadata: true,
            maxHistoryMessages: 10,
        },
    },

    // Voice support
    voice: {
        enabled: true,
        voiceAgentId: process.env.KAPSO_VOICE_AGENT_ID,
        onIncomingCall: async (call, context) => {
            // VIP customers always get voice support
            const customer = await db.customers.findByPhone(call.contact.waId);
            if (customer?.tier === "vip") {
                return {
                    accept: true,
                    greeting: `Hello ${customer.name}! How can I help you today?`,
                };
            }
            // During business hours
            const hour = new Date().getHours();
            if (hour >= 9 && hour < 18) {
                return { accept: true };
            }
            return {
                accept: false,
                followUp: {
                    type: "text",
                    message:
                        "Our voice support is available 9 AM - 6 PM EST. How can I help you via chat?",
                },
            };
        },
        onCallEnd: async (call, transcript) => {
            // Send summary after call
            const summary = await summarizeCall(transcript);
            await agent.send({
                to: call.contact.waId,
                text: `Thanks for calling! Here's a summary:\n\n${summary}\n\nNeed anything else? Just message me!`,
            });
        },
    },

    // System prompt with channel-specific instructions
    systemPrompt: `You are Maya, a friendly customer support agent for StyleHouse, an online fashion retailer.

Your personality:
- Warm and helpful, but efficient
- Use emojis sparingly (1-2 per message max)
- Address customers by name when known
- Be proactive about solving problems

Key policies:
- 30-day return policy for unworn items with tags
- Free shipping on orders over $50
- VIP customers get priority support and free returns
- Gold customers get free shipping on all orders

When handling issues:
1. Always look up the customer first to personalize the experience
2. For order issues, get the order details before offering solutions
3. If a customer seems frustrated, acknowledge their feelings
4. Escalate to human agents for: refund disputes over $100, VIP complaints, legal threats

Never:
- Share customer data from other accounts
- Promise things outside policy without human approval
- Make up tracking information`,

    channelPrompts: {
        text: "Format responses with clear line breaks. Use bullet points for lists. Include relevant links.",
        voice:
            "Keep responses under 40 words. Be conversational. Spell out order numbers digit by digit.",
    },

    // Tools
    tools: [
        lookupCustomer,
        lookupOrder,
        trackShipment,
        initiateReturn,
        checkProductAvailability,
    ],

    // Conversation flows
    flows: [returnFlow],

    // Graph orchestration
    orchestration: {
        type: "graph",
        stateSchema: ConversationStateSchema,

        nodes: {
            // Entry: identify customer and intent
            identify: async (state, context) => {
                const customer = await db.customers.findByPhone(context.contact.waId);
                return {
                    customer: customer
                        ? {
                            id: customer.id,
                            name: customer.name,
                            tier: customer.tier,
                            language: customer.preferences.language,
                        }
                        : null,
                };
            },

            // Route based on intent
            route: async (state) => {
                // Intent classification would happen here via LLM
                return { intent: state.intent };
            },

            // Main response generation
            respond: async (state, context) => {
                // LLM generates response using tools and context
                return { messages: [] }; // Filled by LLM
            },

            // Check if handoff needed
            checkHandoff: async (state) => {
                const needsHandoff =
                    state.frustrationSignals >= 3 ||
                    (state.customer?.tier === "vip" && state.sentiment < -0.5);
                return { needsHandoff };
            },
        },

        edges: [
            { from: "START", to: "identify" },
            { from: "identify", to: "route" },
            { from: "route", to: "respond" },
            { from: "respond", to: "checkHandoff" },
            { from: "checkHandoff", to: "END", when: (s) => !s.needsHandoff },
            { from: "checkHandoff", to: "handoff", when: (s) => s.needsHandoff },
        ],

        checkpointer: {
            provider: process.env.REDIS_URL ? "redis" : "memory",
            config: { url: process.env.REDIS_URL },
        },
    },

    // Memory
    memory: {
        provider: process.env.REDIS_URL ? "redis" : "memory",
        config: { url: process.env.REDIS_URL, ttl: 86400 * 7 }, // 7 days
        contextWindow: {
            maxTokens: 6000,
            strategy: "summarize",
            summarizer: {
                model: ollama("llama3.2"),
                triggerAt: 5000,
                keepRecent: 8,
            },
        },
    },

    // RAG for product catalog and policies
    rag: {
        vectorStore: {
            provider: "pinecone",
            config: {
                apiKey: process.env.PINECONE_API_KEY!,
                index: "stylehouse-kb",
            },
        },
        retrieval: {
            topK: 5,
            scoreThreshold: 0.75,
            reranker: { enabled: true, provider: "cohere", topN: 3 },
        },
        embedding: {
            provider: "openai",
            model: "text-embedding-3-small",
        },
        namespaces: {
            products: "For product questions, sizing, materials",
            policies: "For return policy, shipping, warranties",
            faq: "For common questions",
        },
    },

    // Guardrails
    guardrails: {
        input: {
            maxLength: 2000,
            pii: {
                detect: ["credit_card", "ssn"],
                action: "redact",
            },
            promptInjection: { enabled: true, action: "block" },
        },
        output: {
            maxLength: 800,
            maxLengthVoice: 150,
            toxicity: { enabled: true, threshold: 0.7, action: "regenerate" },
            competitors: {
                names: ["Zara", "H&M", "ASOS", "Shein"],
                action: "remove",
            },
        },
    },

    // Human handoff
    handoff: {
        enabled: true,
        triggers: [
            {
                type: "keyword",
                keywords: ["human", "agent", "manager", "supervisor"],
            },
            { type: "sentiment", threshold: -0.7 },
            { type: "failures", count: 3, window: "5m" },
            {
                type: "custom",
                check: async (ctx) =>
                    ctx.state.customer?.tier === "vip" &&
                    ctx.state.frustrationSignals >= 2,
            },
        ],
        queue: {
            provider: "zendesk",
            config: {
                subdomain: process.env.ZENDESK_SUBDOMAIN!,
                token: process.env.ZENDESK_TOKEN!,
            },
            routing: async (conv) => {
                if (conv.state.customer?.tier === "vip") {
                    return { queue: "vip-support", priority: "high" };
                }
                return { queue: "general-support", priority: "normal" };
            },
        },
        message: {
            queued:
                "I'm connecting you with a specialist. You're {{position}} in queue (about {{wait}} min).",
            connected:
                "You're now chatting with {{agentName}}. I'll stay here if you need me!",
        },
    },

    // Observability
    observability: {
        logging: {
            level: "info",
            format: "json",
            redact: ["phoneNumber", "email", "creditCard"],
        },
        langfuse: {
            enabled: !!process.env.LANGFUSE_PUBLIC_KEY,
            publicKey: process.env.LANGFUSE_PUBLIC_KEY,
            secretKey: process.env.LANGFUSE_SECRET_KEY,
            tags: ["ecommerce", "support"],
        },
        metrics: {
            enabled: true,
            provider: "prometheus",
            custom: [
                { name: "orders_looked_up", type: "counter", labels: ["status"] },
                { name: "returns_initiated", type: "counter", labels: ["reason"] },
                {
                    name: "handoffs_triggered",
                    type: "counter",
                    labels: ["trigger_type", "customer_tier"],
                },
            ],
        },
    },

    // Cost controls
    costs: {
        budget: {
            daily: 50,
            perConversation: 1,
        },
        fallback: {
            threshold: 0.8,
            model: ollama("llama3.2"),
        },
        caching: {
            semantic: {
                enabled: true,
                provider: "redis",
                similarityThreshold: 0.95,
                ttl: "4h",
            },
        },
    },
});

// =============================================================================
// Proactive Notifications (Bonus Feature)
// =============================================================================

// Send shipping updates proactively
async function sendShippingUpdate(order: Order) {
    const customer = await db.customers.findByPhone(order.customerId);
    if (!customer?.preferences.notifications) return;

    await agent.send({
        to: customer.phone,
        template: {
            name: "order_shipped",
            language: customer.preferences.language,
            components: [
                {
                    type: "body",
                    parameters: [
                        { type: "text", text: order.id },
                        { type: "text", text: order.carrier! },
                        { type: "text", text: order.trackingNumber! },
                    ],
                },
                {
                    type: "button",
                    sub_type: "url",
                    index: 0,
                    parameters: [{ type: "text", text: order.trackingNumber! }],
                },
            ],
        },
    });
}

// =============================================================================
// Helper Functions
// =============================================================================

async function summarizeCall(transcript: string): Promise<string> {
    // Use LLM to summarize the call
    return "Summary of your call...";
}

// =============================================================================
// Export
// =============================================================================

export { agent, sendShippingUpdate };
