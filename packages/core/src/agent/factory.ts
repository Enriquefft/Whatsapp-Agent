/**
 * Agent Factory
 * Creates WhatsApp agent instances from configuration
 */

import type { Agent, AgentConfig } from "../types/agent.js";
import type { ConversationState } from "../types/state.js";
import { validateConfig } from "./validation.js";
import { startCLISimulator } from "../simulator/cli.js";
import { getWebUI } from "../simulator/ui/index.js";
import {
  type GraphAgentConfig,
  type GraphAgent,
  isGraphMode,
  withGraphOrchestration,
} from "./graph-integration.js";

/**
 * Create a WhatsApp agent
 *
 * @param config - Agent configuration (supports both simple and graph mode)
 * @returns Agent instance (GraphAgent if graph mode is enabled)
 *
 * @example
 * **Simple Mode (default):**
 * ```typescript
 * import { createWhatsAppAgent } from "whatsagent";
 * import { ollama } from "ollama-ai-provider";
 *
 * const agent = createWhatsAppAgent({
 *   model: ollama("llama3.2"),
 *   systemPrompt: "You are a helpful customer support assistant.",
 *   tools: [lookupOrderTool, cancelOrderTool],
 * });
 * ```
 *
 * **Graph Mode:**
 * ```typescript
 * import { createWhatsAppAgent, createGraphConfig, createFlow } from "whatsagent";
 * import { ollama } from "ollama-ai-provider";
 *
 * const flow = createFlow('support')
 *   .start('classify')
 *   .node('classify', classifyIntent)
 *   .node('respond', generateResponse)
 *   .edge('classify', 'respond')
 *   .end('respond')
 *   .build();
 *
 * const agent = createWhatsAppAgent(
 *   createGraphConfig(
 *     { model: ollama("llama3.2") },
 *     { graph: flow }
 *   )
 * );
 *
 * // Graph mode provides additional capabilities
 * const result = await agent.graph.execute(conversationId, initialState);
 * ```
 */
export function createWhatsAppAgent<S extends ConversationState = ConversationState>(
  config: AgentConfig | GraphAgentConfig<S>
): Agent | GraphAgent<S> {
  // Validate configuration
  const validatedConfig = validateConfig(config);

  // Generate agent ID
  const agentId = crypto.randomUUID();

  // Create agent instance
  const agent: Agent = {
    id: agentId,
    config: validatedConfig,

    // Simulator interface (for development)
    simulator: {
      async startCLI() {
        await startCLISimulator(agent);
      },
      webUI() {
        return new Response(getWebUI(), {
          headers: { "Content-Type": "text/html" },
        });
      },
    },
  };

  // Check for graph mode and wrap if needed
  if (isGraphMode(config as GraphAgentConfig<S>)) {
    return withGraphOrchestration<S>(agent, config as GraphAgentConfig<S>);
  }

  return agent;
}
