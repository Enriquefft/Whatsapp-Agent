/**
 * Example 2: Restaurant Reservation & Ordering Agent
 * 
 * A comprehensive restaurant assistant that:
 * - Handles table reservations with real-time availability
 * - Processes food orders for pickup/delivery
 * - Manages multiple restaurant locations
 * - Integrates with POS system and kitchen display
 * - Supports voice orders with natural conversation
 * - Sends order confirmations and updates via templates
 */

import { createWhatsAppAgent, defineTool, createFlow } from "whatsagent";
import { anthropic } from "@ai-sdk/anthropic";
import { ollama } from "ollama-ai-provider";
import { z } from "zod";

// =============================================================================
// Types
// =============================================================================

interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: "appetizer" | "main" | "dessert" | "drink" | "side";
  dietary: ("vegetarian" | "vegan" | "gluten-free" | "spicy")[];
  available: boolean;
  prepTime: number; // minutes
}

interface Location {
  id: string;
  name: string;
  address: string;
  phone: string;
  hours: { open: string; close: string; days: number[] }[];
  acceptsReservations: boolean;
  acceptsDelivery: boolean;
  deliveryRadius: number; // miles
  currentWaitTime: number; // minutes
}

interface Reservation {
  id: string;
  locationId: string;
  customerPhone: string;
  customerName: string;
  partySize: number;
  dateTime: Date;
  specialRequests?: string;
  status: "pending" | "confirmed" | "seated" | "completed" | "cancelled";
}

interface Order {
  id: string;
  locationId: string;
  customerPhone: string;
  type: "pickup" | "delivery" | "dine-in";
  items: Array<{
    menuItemId: string;
    name: string;
    quantity: number;
    modifications: string[];
    price: number;
  }>;
  subtotal: number;
  tax: number;
  tip?: number;
  total: number;
  status: "pending" | "confirmed" | "preparing" | "ready" | "delivered" | "completed";
  estimatedTime: Date;
  deliveryAddress?: string;
}

// =============================================================================
// Mock Database & External Services
// =============================================================================

const db = {
  locations: {
    list: async (): Promise<Location[]> => [],
    findById: async (id: string): Promise<Location | null> => null,
    findNearest: async (lat: number, lng: number): Promise<Location | null> => null,
  },
  menu: {
    list: async (locationId: string): Promise<MenuItem[]> => [],
    findById: async (id: string): Promise<MenuItem | null> => null,
    search: async (query: string, filters?: { dietary?: string[] }): Promise<MenuItem[]> => [],
  },
  reservations: {
    checkAvailability: async (
      locationId: string,
      date: Date,
      partySize: number
    ): Promise<string[]> => [], // Returns available time slots
    create: async (data: Omit<Reservation, "id" | "status">): Promise<Reservation> => ({} as Reservation),
    findByPhone: async (phone: string): Promise<Reservation[]> => [],
    cancel: async (id: string): Promise<boolean> => true,
  },
  orders: {
    create: async (data: Omit<Order, "id" | "status">): Promise<Order> => ({} as Order),
    findById: async (id: string): Promise<Order | null> => null,
    findByPhone: async (phone: string): Promise<Order[]> => [],
    update: async (id: string, data: Partial<Order>): Promise<Order> => ({} as Order),
  },
};

// POS Integration
const pos = {
  sendToKitchen: async (order: Order): Promise<void> => {},
  getEstimatedTime: async (items: string[]): Promise<number> => 25,
};

// Delivery Integration
const delivery = {
  validateAddress: async (address: string): Promise<{ valid: boolean; normalized: string }> => ({
    valid: true,
    normalized: address,
  }),
  calculateFee: async (locationId: string, address: string): Promise<number> => 4.99,
  estimateTime: async (locationId: string, address: string): Promise<number> => 35,
};

// =============================================================================
// Tools
// =============================================================================

const findNearestLocation = defineTool({
  name: "find_nearest_location",
  description: "Find the nearest restaurant location based on customer's location",
  parameters: z.object({
    latitude: z.number(),
    longitude: z.number(),
  }),
  execute: async ({ latitude, longitude }) => {
    const location = await db.locations.findNearest(latitude, longitude);
    if (!location) {
      return { found: false, message: "No locations found nearby" };
    }

    const isOpen = checkIfOpen(location);
    return {
      found: true,
      location: {
        id: location.id,
        name: location.name,
        address: location.address,
        isOpen,
        currentWaitTime: location.currentWaitTime,
        acceptsReservations: location.acceptsReservations,
        acceptsDelivery: location.acceptsDelivery,
      },
    };
  },
});

const listLocations = defineTool({
  name: "list_locations",
  description: "List all restaurant locations with current status",
  parameters: z.object({}),
  execute: async () => {
    const locations = await db.locations.list();
    return {
      locations: locations.map((loc) => ({
        id: loc.id,
        name: loc.name,
        address: loc.address,
        isOpen: checkIfOpen(loc),
        waitTime: `${loc.currentWaitTime} min`,
      })),
    };
  },
});

const browseMenu = defineTool({
  name: "browse_menu",
  description: "Get menu items, optionally filtered by category or dietary restrictions",
  parameters: z.object({
    locationId: z.string(),
    category: z.enum(["appetizer", "main", "dessert", "drink", "side", "all"]).default("all"),
    dietary: z.array(z.enum(["vegetarian", "vegan", "gluten-free"])).optional(),
  }),
  execute: async ({ locationId, category, dietary }) => {
    let items = await db.menu.list(locationId);

    if (category !== "all") {
      items = items.filter((item) => item.category === category);
    }

    if (dietary?.length) {
      items = items.filter((item) => dietary.every((d) => item.dietary.includes(d)));
    }

    return {
      items: items.filter((i) => i.available).map((item) => ({
        id: item.id,
        name: item.name,
        description: item.description,
        price: `$${item.price.toFixed(2)}`,
        dietary: item.dietary,
        prepTime: `${item.prepTime} min`,
      })),
    };
  },
});

const searchMenu = defineTool({
  name: "search_menu",
  description: "Search menu items by name or description",
  parameters: z.object({
    query: z.string().describe("Search term (e.g., 'spicy chicken', 'pasta')"),
    dietary: z.array(z.string()).optional(),
  }),
  execute: async ({ query, dietary }) => {
    const items = await db.menu.search(query, { dietary });
    return {
      results: items.map((item) => ({
        id: item.id,
        name: item.name,
        description: item.description,
        price: `$${item.price.toFixed(2)}`,
        available: item.available,
      })),
    };
  },
});

const checkReservationAvailability = defineTool({
  name: "check_reservation_availability",
  description: "Check available time slots for a reservation",
  parameters: z.object({
    locationId: z.string(),
    date: z.string().describe("Date in YYYY-MM-DD format"),
    partySize: z.number().min(1).max(20),
  }),
  execute: async ({ locationId, date, partySize }) => {
    const location = await db.locations.findById(locationId);
    if (!location?.acceptsReservations) {
      return { available: false, message: "This location doesn't accept reservations" };
    }

    const slots = await db.reservations.checkAvailability(
      locationId,
      new Date(date),
      partySize
    );

    if (slots.length === 0) {
      return {
        available: false,
        message: `No availability for ${partySize} guests on ${date}`,
        suggestion: "Would you like me to check nearby dates?",
      };
    }

    return {
      available: true,
      date,
      partySize,
      timeSlots: slots,
      location: location.name,
    };
  },
});

const makeReservation = defineTool({
  name: "make_reservation",
  description: "Create a table reservation. Only call after customer confirms details.",
  parameters: z.object({
    locationId: z.string(),
    dateTime: z.string().describe("ISO datetime string"),
    partySize: z.number(),
    customerName: z.string(),
    specialRequests: z.string().optional(),
  }),
  execute: async ({ locationId, dateTime, partySize, customerName, specialRequests }, context) => {
    const reservation = await db.reservations.create({
      locationId,
      dateTime: new Date(dateTime),
      partySize,
      customerName,
      customerPhone: context.contact.waId,
      specialRequests,
    });

    return {
      success: true,
      reservation: {
        id: reservation.id,
        dateTime: reservation.dateTime,
        partySize: reservation.partySize,
        location: (await db.locations.findById(locationId))?.name,
      },
      message: "Reservation confirmed! We'll send you a reminder 2 hours before.",
    };
  },
});

const getMyReservations = defineTool({
  name: "get_my_reservations",
  description: "Get customer's upcoming reservations",
  parameters: z.object({}),
  execute: async (_, context) => {
    const reservations = await db.reservations.findByPhone(context.contact.waId);
    const upcoming = reservations.filter(
      (r) => r.status !== "cancelled" && new Date(r.dateTime) > new Date()
    );

    return {
      reservations: await Promise.all(
        upcoming.map(async (r) => ({
          id: r.id,
          location: (await db.locations.findById(r.locationId))?.name,
          dateTime: r.dateTime,
          partySize: r.partySize,
          status: r.status,
        }))
      ),
    };
  },
});

const cancelReservation = defineTool({
  name: "cancel_reservation",
  description: "Cancel a reservation",
  parameters: z.object({
    reservationId: z.string(),
  }),
  execute: async ({ reservationId }) => {
    const success = await db.reservations.cancel(reservationId);
    return {
      success,
      message: success
        ? "Reservation cancelled. We hope to see you soon!"
        : "Couldn't cancel. Please call us directly.",
    };
  },
});

const addToCart = defineTool({
  name: "add_to_cart",
  description: "Add items to the customer's order cart",
  parameters: z.object({
    items: z.array(
      z.object({
        menuItemId: z.string(),
        quantity: z.number().min(1).default(1),
        modifications: z.array(z.string()).default([]),
      })
    ),
  }),
  execute: async ({ items }, context) => {
    // Cart is stored in conversation state
    const cart = context.state.cart || [];
    
    for (const item of items) {
      const menuItem = await db.menu.findById(item.menuItemId);
      if (!menuItem || !menuItem.available) continue;

      cart.push({
        menuItemId: item.menuItemId,
        name: menuItem.name,
        quantity: item.quantity,
        modifications: item.modifications,
        price: menuItem.price * item.quantity,
      });
    }

    const subtotal = cart.reduce((sum: number, i: any) => sum + i.price, 0);

    return {
      cart,
      itemCount: cart.length,
      subtotal: `$${subtotal.toFixed(2)}`,
      message: `Added to cart. ${cart.length} item(s), subtotal: $${subtotal.toFixed(2)}`,
    };
  },
});

const viewCart = defineTool({
  name: "view_cart",
  description: "View current cart contents",
  parameters: z.object({}),
  execute: async (_, context) => {
    const cart = context.state.cart || [];
    if (cart.length === 0) {
      return { empty: true, message: "Your cart is empty" };
    }

    const subtotal = cart.reduce((sum: number, i: any) => sum + i.price, 0);
    const tax = subtotal * 0.0875;

    return {
      items: cart.map((item: any) => ({
        name: item.name,
        quantity: item.quantity,
        modifications: item.modifications.length > 0 ? item.modifications : undefined,
        price: `$${item.price.toFixed(2)}`,
      })),
      subtotal: `$${subtotal.toFixed(2)}`,
      tax: `$${tax.toFixed(2)}`,
      total: `$${(subtotal + tax).toFixed(2)}`,
    };
  },
});

const placeOrder = defineTool({
  name: "place_order",
  description: "Place the order for pickup or delivery. Only call after customer confirms.",
  parameters: z.object({
    locationId: z.string(),
    orderType: z.enum(["pickup", "delivery"]),
    deliveryAddress: z.string().optional(),
    tip: z.number().optional(),
    specialInstructions: z.string().optional(),
  }),
  execute: async ({ locationId, orderType, deliveryAddress, tip, specialInstructions }, context) => {
    const cart = context.state.cart || [];
    if (cart.length === 0) {
      return { success: false, message: "Cart is empty" };
    }

    // Validate delivery address
    let deliveryFee = 0;
    let deliveryTime = 0;
    if (orderType === "delivery") {
      if (!deliveryAddress) {
        return { success: false, message: "Delivery address required" };
      }
      const validation = await delivery.validateAddress(deliveryAddress);
      if (!validation.valid) {
        return { success: false, message: "Invalid delivery address" };
      }
      deliveryFee = await delivery.calculateFee(locationId, deliveryAddress);
      deliveryTime = await delivery.estimateTime(locationId, deliveryAddress);
    }

    // Calculate totals
    const subtotal = cart.reduce((sum: number, i: any) => sum + i.price, 0);
    const tax = subtotal * 0.0875;
    const total = subtotal + tax + deliveryFee + (tip || 0);

    // Get prep time
    const prepTime = await pos.getEstimatedTime(cart.map((i: any) => i.menuItemId));
    const estimatedTime = new Date(Date.now() + (prepTime + deliveryTime) * 60 * 1000);

    // Create order
    const order = await db.orders.create({
      locationId,
      customerPhone: context.contact.waId,
      type: orderType,
      items: cart,
      subtotal,
      tax,
      tip,
      total,
      estimatedTime,
      deliveryAddress,
    });

    // Send to kitchen
    await pos.sendToKitchen(order);

    // Clear cart
    context.state.cart = [];

    return {
      success: true,
      order: {
        id: order.id,
        type: orderType,
        total: `$${total.toFixed(2)}`,
        estimatedTime: estimatedTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        location: orderType === "pickup" ? (await db.locations.findById(locationId))?.address : undefined,
      },
      message:
        orderType === "pickup"
          ? `Order confirmed! Ready for pickup at ${estimatedTime.toLocaleTimeString()}`
          : `Order confirmed! Estimated delivery by ${estimatedTime.toLocaleTimeString()}`,
    };
  },
});

const checkOrderStatus = defineTool({
  name: "check_order_status",
  description: "Check the status of an existing order",
  parameters: z.object({
    orderId: z.string().optional(),
  }),
  execute: async ({ orderId }, context) => {
    let order: Order | null;

    if (orderId) {
      order = await db.orders.findById(orderId);
    } else {
      // Get most recent order
      const orders = await db.orders.findByPhone(context.contact.waId);
      order = orders.sort((a, b) => 
        new Date(b.estimatedTime).getTime() - new Date(a.estimatedTime).getTime()
      )[0] || null;
    }

    if (!order) {
      return { found: false, message: "No active orders found" };
    }

    const statusMessages: Record<string, string> = {
      pending: "Your order is being processed",
      confirmed: "Your order has been confirmed",
      preparing: "Your food is being prepared by our chefs 👨‍🍳",
      ready: "Your order is ready for pickup! 🎉",
      delivered: "Your order has been delivered",
      completed: "Order completed. Hope you enjoyed!",
    };

    return {
      found: true,
      order: {
        id: order.id,
        status: order.status,
        statusMessage: statusMessages[order.status],
        type: order.type,
        estimatedTime: order.estimatedTime,
        items: order.items.map((i) => `${i.quantity}x ${i.name}`),
      },
    };
  },
});

// =============================================================================
// Flows
// =============================================================================

const orderFlow = createFlow({
  id: "food-order",
  trigger: { intents: ["order_food", "hungry"], keywords: ["order", "hungry", "food", "eat"] },
})
  .step("location", {
    message: "Which location would you like to order from?",
    inputType: "list",
    options: async () => {
      const locations = await db.locations.list();
      return locations.map((loc) => ({
        id: loc.id,
        title: loc.name,
        description: `${checkIfOpen(loc) ? "Open" : "Closed"} • ${loc.currentWaitTime} min wait`,
      }));
    },
  })
  .step("order_type", {
    message: "Pickup or delivery?",
    inputType: "buttons",
    buttons: [
      { id: "pickup", title: "🚗 Pickup" },
      { id: "delivery", title: "🚚 Delivery" },
    ],
  })
  .step("delivery_address", {
    condition: (ctx) => ctx.data.order_type === "delivery",
    message: "What's your delivery address?",
    validate: async (input) => {
      const result = await delivery.validateAddress(input);
      return result.valid;
    },
    retryMessage: "I couldn't verify that address. Please provide a complete street address.",
  })
  .step("browse", {
    message: (ctx) =>
      `Great! Here's our menu. What would you like to order?\n\n` +
      `You can say things like:\n` +
      `• "2 chicken tacos and a margarita"\n` +
      `• "What's vegetarian?"\n` +
      `• "Show me appetizers"`,
    freeform: true, // Allow natural language ordering
  });

const reservationFlow = createFlow({
  id: "reservation",
  trigger: { intents: ["make_reservation"], keywords: ["reservation", "book", "table"] },
})
  .step("location", {
    message: "Which location would you like to reserve at?",
    inputType: "list",
    options: async () => {
      const locations = await db.locations.list();
      return locations
        .filter((loc) => loc.acceptsReservations)
        .map((loc) => ({
          id: loc.id,
          title: loc.name,
          description: loc.address,
        }));
    },
  })
  .step("party_size", {
    message: "How many guests?",
    inputType: "buttons",
    buttons: [
      { id: "2", title: "2" },
      { id: "3", title: "3" },
      { id: "4", title: "4" },
      { id: "5+", title: "5+" },
    ],
    onInput: async (input, ctx) => {
      if (input === "5+") {
        ctx.data.needsCustomSize = true;
        return { next: "custom_size" };
      }
      ctx.data.party_size = parseInt(input);
    },
  })
  .step("custom_size", {
    condition: (ctx) => ctx.data.needsCustomSize,
    message: "How many guests will be joining? (5-20)",
    validate: (input) => {
      const num = parseInt(input);
      return num >= 5 && num <= 20;
    },
    onInput: (input, ctx) => {
      ctx.data.party_size = parseInt(input);
    },
  })
  .step("date", {
    message: "What date? (e.g., 'tomorrow', 'Saturday', 'Jan 15')",
    validate: (input) => {
      // Parse natural language date
      return true;
    },
  })
  .step("time", {
    message: async (ctx) => {
      const slots = await db.reservations.checkAvailability(
        ctx.data.location,
        parseDate(ctx.data.date),
        ctx.data.party_size
      );
      if (slots.length === 0) {
        return "Sorry, no availability. Would you like to try a different date?";
      }
      return `Available times for ${ctx.data.party_size} guests:`;
    },
    inputType: "list",
    options: async (ctx) => {
      const slots = await db.reservations.checkAvailability(
        ctx.data.location,
        parseDate(ctx.data.date),
        ctx.data.party_size
      );
      return slots.map((slot) => ({ id: slot, title: slot }));
    },
  })
  .step("name", {
    message: "What name should I put the reservation under?",
  })
  .step("confirm", {
    message: (ctx) =>
      `Please confirm:\n\n` +
      `📍 ${ctx.data.locationName}\n` +
      `👥 ${ctx.data.party_size} guests\n` +
      `📅 ${ctx.data.date} at ${ctx.data.time}\n` +
      `👤 Name: ${ctx.data.name}`,
    inputType: "buttons",
    buttons: [
      { id: "confirm", title: "✓ Confirm" },
      { id: "cancel", title: "✗ Cancel" },
    ],
  })
  .onComplete(async (ctx) => {
    return `🎉 Reservation confirmed!\n\nConfirmation #${ctx.data.reservationId}\n\nWe'll text you a reminder 2 hours before. See you soon!`;
  });

// =============================================================================
// State Schema
// =============================================================================

const ConversationStateSchema = z.object({
  messages: z.array(z.any()),
  currentNode: z.string(),
  
  // Customer
  customerName: z.string().nullable(),
  
  // Location context
  preferredLocationId: z.string().nullable(),
  
  // Cart
  cart: z.array(
    z.object({
      menuItemId: z.string(),
      name: z.string(),
      quantity: z.number(),
      modifications: z.array(z.string()),
      price: z.number(),
    })
  ).default([]),
  
  // Active order/reservation
  activeOrderId: z.string().nullable(),
  activeReservationId: z.string().nullable(),
  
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
  model:
    process.env.NODE_ENV === "production"
      ? anthropic("claude-sonnet-4-20250514")
      : ollama("llama3.2"),

  kapso: {
    apiKey: process.env.KAPSO_API_KEY!,
  },

  voice: {
    enabled: true,
    voiceAgentId: process.env.KAPSO_VOICE_AGENT_ID,
    onIncomingCall: async (call) => {
      return {
        accept: true,
        greeting: "Thanks for calling Taqueria Sol! Would you like to place an order or make a reservation?",
      };
    },
  },

  systemPrompt: `You are the virtual assistant for Taqueria Sol, a popular Mexican restaurant chain.

Your role:
- Help customers browse our menu and place orders
- Make and manage table reservations
- Answer questions about ingredients, allergens, and dietary options
- Provide order status updates

Personality:
- Warm and welcoming, like a friendly host
- Knowledgeable about Mexican cuisine
- Efficient but never rushed

Important:
- Always confirm dietary restrictions before suggesting items
- For parties over 6, suggest calling ahead
- Mention daily specials when relevant
- Be helpful with modifications (no onions, extra spicy, etc.)

Menu highlights to mention:
- Famous street tacos (corn tortillas, cilantro, onion)
- House-made guacamole
- Margaritas (classic, spicy mango, hibiscus)
- Weekend special: Birria tacos`,

  channelPrompts: {
    text: "Use emojis for food items (🌮🥑🍹). Format menu items clearly with prices.",
    voice: "Speak naturally like a restaurant host. Repeat order items back to confirm. Spell out prices.",
  },

  tools: [
    findNearestLocation,
    listLocations,
    browseMenu,
    searchMenu,
    checkReservationAvailability,
    makeReservation,
    getMyReservations,
    cancelReservation,
    addToCart,
    viewCart,
    placeOrder,
    checkOrderStatus,
  ],

  flows: [orderFlow, reservationFlow],

  orchestration: {
    type: "graph",
    stateSchema: ConversationStateSchema,
    checkpointer: { provider: process.env.REDIS_URL ? "redis" : "memory" },
  },

  memory: {
    provider: process.env.REDIS_URL ? "redis" : "memory",
    contextWindow: {
      maxTokens: 4000,
      strategy: "sliding",
    },
  },

  guardrails: {
    input: { maxLength: 1000 },
    output: {
      maxLength: 600,
      maxLengthVoice: 120,
    },
  },

  observability: {
    langfuse: {
      enabled: !!process.env.LANGFUSE_PUBLIC_KEY,
      publicKey: process.env.LANGFUSE_PUBLIC_KEY,
      secretKey: process.env.LANGFUSE_SECRET_KEY,
    },
    metrics: {
      enabled: true,
      provider: "prometheus",
      custom: [
        { name: "orders_placed", type: "counter", labels: ["type", "location"] },
        { name: "reservations_made", type: "counter", labels: ["location", "party_size"] },
        { name: "cart_abandonment", type: "counter", labels: ["stage"] },
      ],
    },
  },
});

// =============================================================================
// Proactive Notifications
// =============================================================================

// Order ready notification
async function notifyOrderReady(order: Order) {
  const location = await db.locations.findById(order.locationId);
  
  if (order.type === "pickup") {
    await agent.send({
      to: order.customerPhone,
      text: `🌮 Your order #${order.id} is ready for pickup!\n\n📍 ${location?.address}\n\nShow this message at the counter. ¡Buen provecho!`,
    });
  }
}

// Reservation reminder
async function sendReservationReminder(reservation: Reservation) {
  const location = await db.locations.findById(reservation.locationId);

  await agent.send({
    to: reservation.customerPhone,
    template: {
      name: "reservation_reminder",
      language: "en",
      components: [
        {
          type: "body",
          parameters: [
            { type: "text", text: reservation.customerName },
            { type: "text", text: location?.name || "" },
            { type: "text", text: formatDateTime(reservation.dateTime) },
            { type: "text", text: reservation.partySize.toString() },
          ],
        },
      ],
    },
  });
}

// =============================================================================
// Helpers
// =============================================================================

function checkIfOpen(location: Location): boolean {
  const now = new Date();
  const day = now.getDay();
  const time = now.toTimeString().slice(0, 5);

  return location.hours.some(
    (h) => h.days.includes(day) && time >= h.open && time <= h.close
  );
}

function parseDate(input: string): Date {
  // In production, use a proper date parsing library
  return new Date();
}

function formatDateTime(date: Date): string {
  return date.toLocaleString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

// =============================================================================
// Export
// =============================================================================

export { agent, notifyOrderReady, sendReservationReminder };
