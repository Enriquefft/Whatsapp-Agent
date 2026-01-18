/**
 * Example 3: Advanced Custom Tools with Parameter Provenance
 *
 * Demonstrates how to create sophisticated tools with:
 * - Parameter validation using Zod
 * - Parameter provenance (user input extraction)
 * - Custom extraction patterns
 * - Multi-parameter tools
 *
 * Run: npx tsx examples/03-custom-tools.ts
 */

import { anthropic } from "@ai-sdk/anthropic";
import { requireUserInput } from "../packages/core/src/tools/provenance.js";
import { z } from "zod";
import {
  createWhatsAppAgent,
  defineTool,
  startCLISimulator,
} from "../packages/core/src/index.js";

// Mock data
const restaurants = {
  "REST-001": { name: "The Italian Place", cuisine: "Italian", rating: 4.8 },
  "REST-002": { name: "Sushi Haven", cuisine: "Japanese", rating: 4.7 },
  "REST-003": { name: "Burger Barn", cuisine: "American", rating: 4.5 },
};

const inventory = {
  margherita: { price: 12.99, available: true },
  pepperoni: { price: 14.99, available: true },
  sushi_roll: { price: 8.99, available: true },
};

// =============================================================================
// Tool 1: Advanced Restaurant Search
// =============================================================================

const searchRestaurants = defineTool({
  name: "search_restaurants",
  description:
    "Search for restaurants by cuisine or location with advanced filters",
  parameters: z.object({
    cuisine: requireUserInput(z.enum(["Italian", "Japanese", "American"]), {
      clarificationPrompt: "What cuisine are you interested in?",
      extractionPatterns: [/italian|italian\s+food/i, /sushi|japanese/i, /burger|american/i],
    }).describe("Type of cuisine to search for"),

    maxDistance: z
      .number()
      .optional()
      .describe("Maximum distance in miles (optional)"),

    minRating: z
      .number()
      .min(1)
      .max(5)
      .optional()
      .describe("Minimum rating filter (1-5)"),
  }),
  execute: async ({ cuisine, maxDistance, minRating }, _context) => {
    const results = Object.entries(restaurants)
      .filter(([_, r]) => r.cuisine === cuisine)
      .filter(([_, r]) => !minRating || r.rating >= minRating)
      .map(([id, r]) => ({
        id,
        name: r.name,
        cuisine: r.cuisine,
        rating: r.rating,
      }));

    if (results.length === 0) {
      return {
        success: false,
        message: `No ${cuisine} restaurants found matching your criteria`,
      };
    }

    return {
      success: true,
      count: results.length,
      restaurants: results,
    };
  },
});

// =============================================================================
// Tool 2: Complex Order Placement with Multiple Parameters
// =============================================================================

const placeOrder = defineTool({
  name: "place_order",
  description: "Place a food order at a restaurant",
  parameters: z.object({
    restaurantId: requireUserInput(
      z.string().startsWith("REST-"),
      {
        clarificationPrompt: "Which restaurant would you like to order from?",
        extractionPatterns: [/REST-\d{3}/],
      }
    ).describe("The restaurant ID"),

    items: requireUserInput(z.array(z.string()), {
      clarificationPrompt: "What items would you like to order?",
    }).describe("List of menu items to order"),

    quantity: z
      .record(z.string(), z.number().min(1).default(1))
      .optional()
      .describe("Quantity for each item (defaults to 1)"),

    specialInstructions: z
      .string()
      .optional()
      .describe("Any special requests or dietary restrictions"),

    deliveryAddress: requireUserInput(z.string().min(5), {
      clarificationPrompt: "What's your delivery address?",
    }).describe("Delivery address for the order"),
  }),
  execute: async (params, _context) => {
    const { restaurantId, items, quantity, specialInstructions, deliveryAddress } =
      params;

    const restaurant = restaurants[restaurantId as keyof typeof restaurants];
    if (!restaurant) {
      return { success: false, error: "Restaurant not found" };
    }

    let total = 0;
    const orderItems = items.map((item) => {
      const itemData = inventory[item as keyof typeof inventory];
      if (!itemData) {
        return { item, error: "Not available" };
      }
      const qty = quantity?.[item] ?? 1;
      const cost = itemData.price * qty;
      total += cost;
      return {
        item,
        quantity: qty,
        price: itemData.price,
        subtotal: cost,
      };
    });

    return {
      success: true,
      orderId: `ORD-${Date.now()}`,
      restaurant: restaurant.name,
      items: orderItems,
      total: total.toFixed(2),
      address: deliveryAddress,
      specialInstructions: specialInstructions || "None",
      estimatedDelivery: "30-45 minutes",
    };
  },
});

// =============================================================================
// Tool 3: Availability Check with Conditional Parameters
// =============================================================================

const checkAvailability = defineTool({
  name: "check_availability",
  description: "Check if items are available and get delivery estimates",
  parameters: z.object({
    items: z
      .array(z.string())
      .describe("Items to check availability for"),

    zipCode: requireUserInput(z.string().regex(/^\d{5}$/), {
      clarificationPrompt: "What's your ZIP code?",
      extractionPatterns: [/\d{5}/],
    }).describe("ZIP code for delivery area check"),
  }),
  execute: async ({ items, zipCode }, _context) => {
    const availability = items.map((item) => ({
      item,
      available: inventory[item as keyof typeof inventory]?.available ?? false,
      price: inventory[item as keyof typeof inventory]?.price,
    }));

    return {
      zipCode,
      items: availability,
      canDeliver: true,
      estimatedDeliveryTime: "30-60 minutes",
    };
  },
});

// =============================================================================
// Main Setup
// =============================================================================

console.log("🍽️  Restaurant Order Example with Advanced Tools");
console.log("=" .repeat(50));
console.log("");

const agent = createWhatsAppAgent({
  model: anthropic("claude-3-5-sonnet-20241022"),
  systemPrompt: `You are a friendly restaurant ordering assistant. Help customers:
- Search for restaurants by cuisine
- Place orders with correct specifications
- Provide delivery information
- Handle special requests

Always ask for clarification when needed for order details like delivery address and items.
Use the available tools to help customers find and order food.`,
  tools: [searchRestaurants, placeOrder, checkAvailability],
});

await startCLISimulator(agent);
