/**
 * Example 4: Real Estate Property Search Agent
 * 
 * Features:
 * - Natural language property search
 * - MLS integration with complex filters
 * - Property photos and virtual tours via WhatsApp
 * - Viewing scheduling with agents
 * - Neighborhood insights and market data
 * - Voice property descriptions
 * - Buyer preference learning
 */

import { createWhatsAppAgent, defineTool, createFlow } from "whatsagent";
import { anthropic } from "@ai-sdk/anthropic";
import { ollama } from "ollama-ai-provider";
import { z } from "zod";

// =============================================================================
// Types & Mock Services
// =============================================================================

interface Property {
  id: string;
  mlsNumber: string;
  address: string;
  city: string;
  price: number;
  bedrooms: number;
  bathrooms: number;
  squareFeet: number;
  propertyType: "single_family" | "condo" | "townhouse";
  photos: string[];
  virtualTourUrl?: string;
  description: string;
  features: string[];
}

interface BuyerPreferences {
  phone: string;
  name: string;
  budget: { min: number; max: number };
  locations: string[];
  bedrooms: { min: number };
  mustHaves: string[];
  savedProperties: string[];
}

const mls = {
  search: async (filters: Record<string, unknown>): Promise<Property[]> => [],
  findById: async (id: string): Promise<Property | null> => null,
  getSimilar: async (id: string): Promise<Property[]> => [],
};

const db = {
  buyers: {
    findByPhone: async (phone: string): Promise<BuyerPreferences | null> => null,
    upsert: async (data: BuyerPreferences): Promise<BuyerPreferences> => data,
    saveProperty: async (phone: string, propertyId: string): Promise<void> => {},
  },
  viewings: {
    create: async (data: { propertyId: string; buyerPhone: string; dateTime: Date }) => ({ id: "V123" }),
    findByBuyer: async (phone: string) => [],
  },
};

// =============================================================================
// Tools
// =============================================================================

const searchProperties = defineTool({
  name: "search_properties",
  description: "Search for properties based on buyer criteria",
  parameters: z.object({
    cities: z.array(z.string()).optional(),
    priceMin: z.number().optional(),
    priceMax: z.number().optional(),
    bedroomsMin: z.number().optional(),
    bathroomsMin: z.number().optional(),
    propertyTypes: z.array(z.string()).optional(),
    features: z.array(z.string()).optional(),
    sortBy: z.enum(["price", "newest", "sqft"]).default("newest"),
  }),
  execute: async (filters, context) => {
    // Use saved preferences if available
    const buyer = await db.buyers.findByPhone(context.contact.waId);
    const mergedFilters = {
      cities: filters.cities || buyer?.locations,
      priceMax: filters.priceMax || buyer?.budget.max,
      priceMin: filters.priceMin || buyer?.budget.min,
      bedroomsMin: filters.bedroomsMin || buyer?.bedrooms.min,
      ...filters,
    };

    const properties = await mls.search(mergedFilters);

    return {
      count: properties.length,
      properties: properties.slice(0, 5).map((p) => ({
        id: p.id,
        address: p.address,
        city: p.city,
        price: `$${p.price.toLocaleString()}`,
        beds: p.bedrooms,
        baths: p.bathrooms,
        sqft: p.squareFeet.toLocaleString(),
        type: p.propertyType,
        thumbnail: p.photos[0],
      })),
      hasMore: properties.length > 5,
    };
  },
});

const getPropertyDetails = defineTool({
  name: "get_property_details",
  description: "Get full details and photos for a specific property",
  parameters: z.object({
    propertyId: z.string(),
  }),
  execute: async ({ propertyId }, context) => {
    const property = await mls.findById(propertyId);
    if (!property) return { found: false };

    // Track viewed properties
    const buyer = await db.buyers.findByPhone(context.contact.waId);
    if (buyer) {
      await db.buyers.upsert({
        ...buyer,
        savedProperties: [...new Set([...buyer.savedProperties, propertyId])],
      });
    }

    return {
      found: true,
      property: {
        id: property.id,
        mls: property.mlsNumber,
        address: property.address,
        city: property.city,
        price: `$${property.price.toLocaleString()}`,
        pricePerSqft: `$${Math.round(property.price / property.squareFeet)}`,
        beds: property.bedrooms,
        baths: property.bathrooms,
        sqft: property.squareFeet.toLocaleString(),
        type: property.propertyType,
        description: property.description,
        features: property.features,
        photos: property.photos,
        virtualTour: property.virtualTourUrl,
      },
    };
  },
});

const saveProperty = defineTool({
  name: "save_property",
  description: "Save a property to buyer's favorites",
  parameters: z.object({
    propertyId: z.string(),
  }),
  execute: async ({ propertyId }, context) => {
    await db.buyers.saveProperty(context.contact.waId, propertyId);
    return { saved: true, message: "Property saved to your favorites!" };
  },
});

const scheduleViewing = defineTool({
  name: "schedule_viewing",
  description: "Schedule a property viewing",
  parameters: z.object({
    propertyId: z.string(),
    preferredDate: z.string(),
    preferredTime: z.string(),
    notes: z.string().optional(),
  }),
  execute: async ({ propertyId, preferredDate, preferredTime, notes }, context) => {
    const property = await mls.findById(propertyId);
    if (!property) return { success: false, message: "Property not found" };

    const viewing = await db.viewings.create({
      propertyId,
      buyerPhone: context.contact.waId,
      dateTime: new Date(`${preferredDate} ${preferredTime}`),
    });

    return {
      success: true,
      viewing: {
        id: viewing.id,
        property: property.address,
        dateTime: `${preferredDate} at ${preferredTime}`,
      },
      message: "Viewing request submitted! An agent will confirm within 2 hours.",
    };
  },
});

const getNeighborhoodInfo = defineTool({
  name: "get_neighborhood_info",
  description: "Get neighborhood insights including schools, safety, and walkability",
  parameters: z.object({
    neighborhood: z.string(),
    city: z.string(),
  }),
  execute: async ({ neighborhood, city }) => {
    // Mock neighborhood data
    return {
      name: neighborhood,
      city,
      medianPrice: "$650,000",
      priceChange: "+5.2% YoY",
      walkScore: 78,
      transitScore: 65,
      topSchools: [
        { name: "Lincoln Elementary", rating: 9, type: "Public" },
        { name: "Washington High", rating: 8, type: "Public" },
      ],
      nearbyAmenities: ["Whole Foods (0.3 mi)", "Central Park (0.5 mi)", "Metro Station (0.2 mi)"],
    };
  },
});

const updatePreferences = defineTool({
  name: "update_preferences",
  description: "Update buyer's property search preferences",
  parameters: z.object({
    budgetMin: z.number().optional(),
    budgetMax: z.number().optional(),
    locations: z.array(z.string()).optional(),
    bedroomsMin: z.number().optional(),
    mustHaves: z.array(z.string()).optional(),
  }),
  execute: async (updates, context) => {
    const buyer = await db.buyers.findByPhone(context.contact.waId);
    const updated = await db.buyers.upsert({
      phone: context.contact.waId,
      name: buyer?.name || "",
      budget: {
        min: updates.budgetMin || buyer?.budget.min || 0,
        max: updates.budgetMax || buyer?.budget.max || 0,
      },
      locations: updates.locations || buyer?.locations || [],
      bedrooms: { min: updates.bedroomsMin || buyer?.bedrooms.min || 1 },
      mustHaves: updates.mustHaves || buyer?.mustHaves || [],
      savedProperties: buyer?.savedProperties || [],
    });

    return {
      success: true,
      preferences: updated,
      message: "Preferences updated! I'll use these for future searches.",
    };
  },
});

// =============================================================================
// Agent Configuration
// =============================================================================

const agent = createWhatsAppAgent({
  model: process.env.NODE_ENV === "production"
    ? anthropic("claude-sonnet-4-20250514")
    : ollama("llama3.2"),

  kapso: { apiKey: process.env.KAPSO_API_KEY! },

  voice: {
    enabled: true,
    voiceAgentId: process.env.KAPSO_VOICE_AGENT_ID,
    onIncomingCall: async () => ({
      accept: true,
      greeting: "Hi! I'm your real estate assistant. Looking for your dream home? Tell me what you're searching for!",
    }),
  },

  systemPrompt: `You are a friendly real estate assistant for Premier Realty.

Your expertise:
- Help buyers find their perfect home
- Explain property features and neighborhood details
- Schedule viewings with our agents
- Provide market insights and pricing guidance

Communication style:
- Enthusiastic but not pushy
- Ask clarifying questions to understand needs
- Highlight features that match stated preferences
- Use property photos liberally

When presenting properties:
1. Lead with the most relevant features for this buyer
2. Mention price, beds, baths, and key highlights
3. Offer to show photos or schedule a viewing
4. Suggest similar properties if this one isn't quite right

Remember buyer preferences across conversations and proactively alert them to new listings that match.`,

  channelPrompts: {
    text: "Send property photos using the image capability. Format prices clearly. Use bullet points for features.",
    voice: "Describe properties vividly but concisely. Focus on 3-4 key features. Offer to send photos via text.",
  },

  tools: [
    searchProperties,
    getPropertyDetails,
    saveProperty,
    scheduleViewing,
    getNeighborhoodInfo,
    updatePreferences,
  ],

  memory: {
    provider: process.env.REDIS_URL ? "redis" : "memory",
    contextWindow: { maxTokens: 6000, strategy: "summarize" },
  },

  rag: {
    vectorStore: {
      provider: "pinecone",
      config: { apiKey: process.env.PINECONE_API_KEY!, index: "real-estate-kb" },
    },
    retrieval: { topK: 5, scoreThreshold: 0.7 },
    embedding: { provider: "openai", model: "text-embedding-3-small" },
    namespaces: {
      neighborhoods: "Neighborhood guides and insights",
      mortgage: "Mortgage and financing information",
      process: "Home buying process and tips",
    },
  },

  observability: {
    langfuse: {
      enabled: !!process.env.LANGFUSE_PUBLIC_KEY,
      publicKey: process.env.LANGFUSE_PUBLIC_KEY,
    },
    metrics: {
      enabled: true,
      provider: "prometheus",
      custom: [
        { name: "properties_searched", type: "counter", labels: ["city"] },
        { name: "viewings_scheduled", type: "counter", labels: ["property_type"] },
        { name: "properties_saved", type: "counter" },
      ],
    },
  },
});

// =============================================================================
// Proactive Notifications
// =============================================================================

async function notifyNewListings() {
  // Run daily to notify buyers of new listings matching their preferences
  const buyers = []; // Get all active buyers
  
  for (const buyer of buyers) {
    const newListings = await mls.search({
      cities: buyer.locations,
      priceMax: buyer.budget.max,
      priceMin: buyer.budget.min,
      bedroomsMin: buyer.bedrooms.min,
    });

    if (newListings.length > 0) {
      const top = newListings[0];
      await agent.send({
        to: buyer.phone,
        text: `🏠 New listing alert!\n\n${top.address}\n${top.bedrooms} bed, ${top.bathrooms} bath\n$${top.price.toLocaleString()}\n\nWant to see photos or schedule a viewing?`,
      });

      // Send first photo
      if (top.photos[0]) {
        await agent.send({
          to: buyer.phone,
          image: { url: top.photos[0] },
        });
      }
    }
  }
}

export { agent, notifyNewListings };
