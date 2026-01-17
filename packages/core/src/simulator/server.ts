/**
 * Web Simulator Server
 * HTTP server for web-based agent testing
 */

import { Hono } from "hono";
import { serve } from "@hono/node-server";

import type { Agent } from "../types/agent.js";
import { createSimulatorRoutes } from "./routes.js";
import { getWebUI } from "./ui/index.js";

export interface WebSimulatorOptions {
  port?: number;
  host?: string;
}

/**
 * Create web simulator server
 *
 * @param agent - Agent instance
 * @returns Hono app instance
 */
export function createWebSimulator(agent: Agent) {
  const app = new Hono();

  // Serve web UI
  app.get("/", (c) => {
    return c.html(getWebUI());
  });

  // Add simulator routes
  const routes = createSimulatorRoutes(agent);
  app.route("/api", routes);

  return app;
}

/**
 * Start web simulator server
 *
 * @param agent - Agent instance
 * @param options - Server options
 * @returns Server instance
 *
 * @example
 * ```typescript
 * import { createWhatsAppAgent, startWebSimulator } from "whatsagent";
 * import { ollama } from "ollama-ai-provider";
 *
 * const agent = createWhatsAppAgent({
 *   model: ollama("llama3.2"),
 *   systemPrompt: "You are a helpful assistant.",
 * });
 *
 * const server = await startWebSimulator(agent, { port: 3000 });
 * console.log(`Simulator running at http://localhost:3000`);
 * ```
 */
export async function startWebSimulator(
  agent: Agent,
  options: WebSimulatorOptions = {}
): Promise<ReturnType<typeof serve>> {
  const { port = 3000, host = "localhost" } = options;

  const app = createWebSimulator(agent);

  const server = serve({
    fetch: app.fetch,
    port,
    hostname: host,
  });

  console.log(`\n🚀 Web Simulator running at http://${host}:${port}\n`);

  return server;
}
