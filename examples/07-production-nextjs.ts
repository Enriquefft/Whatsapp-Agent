/**
 * Example 7: Production Deployment with Next.js App Router
 * Deploy your agent to Vercel with real WhatsApp integration via Kapso
 *
 * Setup Instructions:
 * 1. Create Next.js app: npx create-next-app@latest my-agent
 * 2. Install dependencies: npm install whatsagent @ai-sdk/anthropic zod
 * 3. Create this file as: app/api/webhook/route.ts
 * 4. Deploy to Vercel: vercel --prod
 * 5. Configure webhook in Kapso dashboard with your Vercel URL + /api/webhook
 *
 * NOTE: When copying to your Next.js project, change the import from
 * "../packages/core/src/index.js" to "whatsagent"
 */

import { anthropic } from "@ai-sdk/anthropic";
import { z } from "zod";
// For testing in this repo, use relative import
// In your Next.js project, use: import { createWhatsAppAgent, FrameworkHandlers, defineTool, requireUserInput } from "whatsagent";
import {
	createWhatsAppAgent,
	defineTool,
	FrameworkHandlers,
	requireUserInput,
} from "../packages/core/src/index.js";

// ===== PARAMETER SCHEMAS =====

const searchProductsParams = z.object({
	category: z.string().optional().describe("Product category filter"),
	maxResults: z.number().optional().describe("Maximum number of results"),
	query: requireUserInput(z.string(), {
		clarificationPrompt: "What product are you looking for?",
		extractionPatterns: [],
	}).describe("Search query"),
});

const createOrderParams = z.object({
	customerPhone: requireUserInput(z.string(), {
		clarificationPrompt: "What's your phone number for delivery?",
		extractionPatterns: [/\d{10,}/],
	}).describe("Customer phone number"),
	deliveryAddress: requireUserInput(z.string(), {
		clarificationPrompt: "What's your delivery address?",
		extractionPatterns: [],
	}).describe("Delivery address"),
	productIds: requireUserInput(z.array(z.string()), {
		clarificationPrompt:
			"Which products would you like to order? (e.g., prod-1, prod-2)",
		extractionPatterns: [/prod-\w+/g],
	}).describe("Array of product IDs"),
});

const trackOrderParams = z.object({
	orderId: requireUserInput(z.string(), {
		clarificationPrompt: "What's your order ID?",
		extractionPatterns: [/ORD-\w+/i],
	}).describe("Order ID to track"),
});

// ===== TOOLS =====

const searchProducts = defineTool({
	description: "Search for products in the catalog",
	execute: async (params: z.infer<typeof searchProductsParams>, _context) => {
		const maxResults = params.maxResults ?? 5;
		// Integrate with your product database here
		console.log("🔍 Searching products:", {
			category: params.category,
			maxResults,
			query: params.query,
		});

		// Simulated product search
		return {
			category: params.category,
			query: params.query,
			results: [
				{
					category: "Electronics",
					id: "prod-1",
					inStock: true,
					name: "Premium Wireless Headphones",
					price: 199.99,
				},
				{
					category: "Furniture",
					id: "prod-2",
					inStock: true,
					name: "Ergonomic Office Chair",
					price: 349.99,
				},
				{
					category: "Electronics",
					id: "prod-3",
					inStock: false,
					name: "Mechanical Keyboard",
					price: 149.99,
				},
			].slice(0, maxResults),
		};
	},
	name: "search_products",
	parameters: searchProductsParams,
});

const createOrder = defineTool({
	description: "Create a new order for customer",
	execute: async (params: z.infer<typeof createOrderParams>, _context) => {
		// Integrate with your order management system here
		console.log("📦 Creating order:", {
			customerPhone: params.customerPhone,
			deliveryAddress: params.deliveryAddress,
			productIds: params.productIds,
		});

		const orderId = `ORD-${Date.now().toString(36).toUpperCase()}`;
		return {
			customerPhone: params.customerPhone,
			deliveryAddress: params.deliveryAddress,
			estimatedDelivery: "3-5 business days",
			message: `Order ${orderId} created successfully! Estimated delivery: 3-5 business days.`,
			orderId,
			productIds: params.productIds,
			status: "pending",
			total: 549.98,
		};
	},
	name: "create_order",
	parameters: createOrderParams,
});

const trackOrder = defineTool({
	description: "Track order status by order ID",
	execute: async (params: z.infer<typeof trackOrderParams>, _context) => {
		// Query your order tracking system here
		console.log("📍 Tracking order:", params.orderId);

		return {
			estimatedDelivery: "2026-01-18",
			location: "Distribution Center - Main City",
			message: `Order ${params.orderId} is in transit. Expected delivery: 2026-01-18`,
			orderId: params.orderId,
			status: "in_transit",
			trackingNumber: "TRK123456789",
		};
	},
	name: "track_order",
	parameters: trackOrderParams,
});

// ===== AGENT =====

const agent = createWhatsAppAgent({
	model: anthropic("claude-sonnet-4-20250514"),
	systemPrompt: `You are a helpful e-commerce assistant for TechStore.

Your role is to:
- Help customers find and discover products using the search_products tool
- Answer questions about products, pricing, and availability
- Create orders using the create_order tool
- Track existing orders using the track_order tool
- Provide excellent customer service

Store information:
- Free shipping on orders over $200
- 30-day return policy
- Customer support: Mon-Sat 9am-6pm EST
- Payment methods: Credit card, PayPal, Apple Pay

Product categories:
- Electronics (headphones, keyboards, monitors)
- Furniture (chairs, desks, storage)
- Accessories (cables, stands, organizers)

Always be friendly, professional, and helpful. When a customer wants to make a purchase, collect their delivery address and create an order using the create_order tool.`,
	tools: [searchProducts, createOrder, trackOrder],
});

// ===== KAPSO INTEGRATION =====

// Get environment variables with bracket notation (required for noUncheckedIndexedAccess)
const accessToken = process.env["KAPSO_ACCESS_TOKEN"];
const phoneNumberId = process.env["KAPSO_PHONE_NUMBER_ID"];
const webhookSecret = process.env["KAPSO_WEBHOOK_SECRET"];
const verifyToken = process.env["KAPSO_VERIFY_TOKEN"];

// Validate at module load time for Next.js (will fail build if missing)
if (!accessToken || !phoneNumberId || !webhookSecret || !verifyToken) {
	throw new Error(
		"Missing required Kapso environment variables. Please configure KAPSO_ACCESS_TOKEN, KAPSO_PHONE_NUMBER_ID, KAPSO_WEBHOOK_SECRET, and KAPSO_VERIFY_TOKEN.",
	);
}

const { GET, POST } = FrameworkHandlers.nextjs(agent, {
	accessToken,
	debug: process.env["NODE_ENV"] !== "production",
	phoneNumberId,
	verifyToken,
	webhookSecret,
});

export { GET, POST };

// ===== ENVIRONMENT VARIABLES =====
/*
Add to .env.local:

KAPSO_ACCESS_TOKEN=your_access_token
KAPSO_PHONE_NUMBER_ID=your_phone_number_id
KAPSO_WEBHOOK_SECRET=your_webhook_secret
KAPSO_VERIFY_TOKEN=your_verify_token
ANTHROPIC_API_KEY=your_anthropic_key

# Optional: Production Redis (not yet implemented)
# REDIS_URL=redis://user:pass@host:port

Add to Vercel project settings:
- All above environment variables
- NODE_ENV=production is set automatically
*/

// ===== DEPLOYMENT CHECKLIST =====
/*
1. ✅ Create Next.js app
2. ✅ Install dependencies
3. ✅ Create webhook route (app/api/webhook/route.ts)
4. ✅ Configure environment variables locally (.env.local)
5. □ Test locally with ngrok:
   - npx ngrok http 3000
   - Update Kapso webhook URL with ngrok URL + /api/webhook
   - Send test messages via WhatsApp
6. □ Deploy to Vercel:
   - vercel --prod
   - Add environment variables in Vercel dashboard
7. □ Update Kapso webhook URL with Vercel URL:
   - https://your-app.vercel.app/api/webhook
8. □ Test production deployment
9. □ Monitor logs in Vercel dashboard
10. □ Set up error tracking (Sentry, etc.)

Resources:
- Kapso Dashboard: https://app.kapso.io
- Vercel Dashboard: https://vercel.com/dashboard
- ngrok: https://ngrok.com
*/
