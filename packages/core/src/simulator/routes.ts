/**
 * Simulator REST Routes
 * API endpoints for web simulator
 */

import { Hono } from "hono";
import { cors } from "hono/cors";

import type { Agent } from "../types/agent.js";
import type { MemoryProvider } from "../memory/interface.js";
import { handleMessage } from "../agent/handlers/simple.js";
import { createMemoryProvider } from "../memory/index.js";

export interface SendMessageRequest {
  text: string;
  userId?: string;
  conversationId?: string;
}

export interface SendMessageResponse {
  conversationId: string;
  response: string;
  timestamp: string;
}

/**
 * Create simulator routes
 *
 * @param agent - Agent instance
 * @param sharedMemory - Optional shared memory provider for persistence across requests
 * @returns Hono router
 */
export function createSimulatorRoutes(agent: Agent, sharedMemory?: MemoryProvider) {
  const app = new Hono();

  // Shared memory instance for the router
  let memory: MemoryProvider | null = sharedMemory ?? null;

  // Enable CORS
  app.use("/*", cors());

  // Send message
  app.post("/send", async (c) => {
    try {
      const body = await c.req.json<SendMessageRequest>();

      if (!body.text) {
        return c.json({ error: "Missing 'text' field" }, 400);
      }

      const userId = body.userId || "web-user";

      // Initialize shared memory lazily if not provided
      if (!memory) {
        memory = await createMemoryProvider(agent.config.memory);
      }

      const handleOptions: Parameters<typeof handleMessage>[1] = {
        userId,
        text: body.text,
        memory,
      };
      if (body.conversationId !== undefined) {
        handleOptions.conversationId = body.conversationId;
      }
      const result = await handleMessage(agent, handleOptions);

      return c.json<SendMessageResponse>({
        conversationId: result.conversationId,
        response: result.response,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error("Error handling message:", error);
      return c.json(
        {
          error: error instanceof Error ? error.message : "Internal server error",
        },
        500
      );
    }
  });

  // Get conversation history
  app.get("/conversations/:id/messages", async (c) => {
    try {
      const conversationId = c.req.param("id");

      // Initialize shared memory lazily if not provided
      if (!memory) {
        memory = await createMemoryProvider(agent.config.memory);
      }

      const messages = await memory.getMessages(conversationId);

      return c.json({
        conversationId,
        messages: messages.map((msg) => ({
          id: msg.id,
          role: msg.role,
          content: msg.content,
          timestamp: msg.timestamp.toISOString(),
        })),
      });
    } catch (error) {
      console.error("Error getting messages:", error);
      return c.json(
        {
          error: error instanceof Error ? error.message : "Internal server error",
        },
        500
      );
    }
  });

  // Reset conversation (delete all data)
  app.post("/reset", async (c) => {
    try {
      const body = await c.req.json<{ conversationId?: string }>();

      if (body.conversationId && memory) {
        await memory.deleteConversation(body.conversationId);
      }

      return c.json({ success: true });
    } catch (error) {
      console.error("Error resetting conversation:", error);
      return c.json(
        {
          error: error instanceof Error ? error.message : "Internal server error",
        },
        500
      );
    }
  });

  // Get agent info
  app.get("/agent", (c) => {
    return c.json({
      id: agent.id,
      tools: agent.config.tools?.map((t) => ({
        name: t.name,
        description: t.description,
      })) || [],
    });
  });

  return app;
}
