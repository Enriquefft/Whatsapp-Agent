/**
 * CLI Simulator Core
 * REPL interface for local agent testing
 */

import * as readline from "node:readline";
import { stdin as input, stdout as output } from "node:process";

import type { Agent } from "../types/agent.js";
import type { GraphAgent } from "../agent/graph-integration.js";
import { hasGraphCapabilities } from "../agent/graph-integration.js";
import { handleMessage } from "../agent/handlers/simple.js";
import { formatMessage, formatWelcome } from "./cli-formatter.js";
import { executeCommand } from "./cli-commands.js";

export interface CLISimulatorOptions {
  userId?: string;
  tenantId?: string;
}

/**
 * CLI Simulator
 * Provides an interactive REPL for testing agents locally
 */
export class CLISimulator {
  private rl: readline.Interface;
  private conversationId: string | undefined;
  private readonly userId: string;
  private readonly tenantId: string | undefined;

  constructor(
    private agent: Agent | GraphAgent,
    options: CLISimulatorOptions = {}
  ) {
    this.userId = options.userId || "cli-user";
    this.tenantId = options.tenantId;

    this.rl = readline.createInterface({
      input,
      output,
      prompt: "You: ",
    });
  }

  /**
   * Start the CLI simulator
   */
  async start(): Promise<void> {
    // Display welcome message
    console.log(formatWelcome(this.agent));

    // Show mode indicator
    if (hasGraphCapabilities(this.agent)) {
      console.log('\n🔄 Graph Mode: Multi-step workflow orchestration enabled');
      const graphAgent = this.agent as GraphAgent;
      if (graphAgent.config.orchestration?.graph) {
        console.log(`   Entry: ${graphAgent.config.orchestration.graph.entryNode}`);
        console.log(`   Nodes: ${graphAgent.config.orchestration.graph.nodes.size}`);
        console.log(`   Edges: ${graphAgent.config.orchestration.graph.edges.length}`);
      }
    } else {
      console.log('\n💬 Simple Mode: Direct LLM conversation');
    }
    console.log(''); // Empty line for spacing

    // Set up event handlers
    this.rl.on("line", async (line) => {
      const trimmed = line.trim();

      // Skip empty lines
      if (!trimmed) {
        this.rl.prompt();
        return;
      }

      // Handle commands
      if (trimmed.startsWith("/")) {
        const commandContext: Parameters<typeof executeCommand>[1] = {
          agent: this.agent,
          userId: this.userId,
        };
        if (this.conversationId !== undefined) {
          commandContext.conversationId = this.conversationId;
        }
        if (this.tenantId !== undefined) {
          commandContext.tenantId = this.tenantId;
        }
        const commandResult = await executeCommand(trimmed, commandContext);

        if (commandResult.exit) {
          this.stop();
          return;
        }

        if (commandResult.reset) {
          this.conversationId = undefined;
        }

        if (commandResult.output) {
          console.log(commandResult.output);
        }

        this.rl.prompt();
        return;
      }

      // Process user message
      try {
        const handleOptions: Parameters<typeof handleMessage>[1] = {
          userId: this.userId,
          text: trimmed,
        };
        if (this.tenantId !== undefined) {
          handleOptions.tenantId = this.tenantId;
        }
        if (this.conversationId !== undefined) {
          handleOptions.conversationId = this.conversationId;
        }
        const result = await handleMessage(this.agent, handleOptions);

        this.conversationId = result.conversationId;

        // Display assistant response
        console.log(formatMessage("assistant", result.response));

        // Display tool calls if any
        if (result.toolCalls && result.toolCalls.length > 0) {
          console.log(
            formatMessage(
              "system",
              `[Tool calls: ${result.toolCalls.map((t) => t.name).join(", ")}]`
            )
          );
        }
      } catch (error) {
        console.error(
          formatMessage(
            "error",
            `Error: ${error instanceof Error ? error.message : String(error)}`
          )
        );
      }

      this.rl.prompt();
    });

    this.rl.on("close", () => {
      console.log("\nGoodbye!");
      process.exit(0);
    });

    // Show initial prompt
    this.rl.prompt();
  }

  /**
   * Stop the CLI simulator
   */
  stop(): void {
    this.rl.close();
  }
}

/**
 * Create and start a CLI simulator
 * Supports both simple and graph modes
 *
 * @param agent - Agent instance (supports both simple and graph modes)
 * @param options - Simulator options
 *
 * @example
 * **Simple Mode:**
 * ```typescript
 * import { createWhatsAppAgent, startCLISimulator } from "whatsagent";
 * import { ollama } from "ollama-ai-provider";
 *
 * const agent = createWhatsAppAgent({
 *   model: ollama("llama3.2"),
 *   systemPrompt: "You are a helpful assistant.",
 * });
 *
 * await startCLISimulator(agent);
 * ```
 *
 * **Graph Mode:**
 * ```typescript
 * import { createWhatsAppAgent, createGraphConfig, createFlow } from "whatsagent";
 * import { ollama } from "ollama-ai-provider";
 *
 * const flow = createFlow('support')
 *   .start('respond')
 *   .node('respond', generateNode)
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
 * await startCLISimulator(agent); // Shows "Graph Mode" indicator
 * ```
 */
export async function startCLISimulator(
  agent: Agent | GraphAgent,
  options?: CLISimulatorOptions
): Promise<void> {
  const simulator = new CLISimulator(agent, options);
  await simulator.start();
}
