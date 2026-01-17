/**
 * CLI Commands
 * Implements CLI simulator commands
 */

import type { Agent } from "../types/agent.js";
import type { GraphAgent } from "../agent/graph-integration.js";
import { createMemoryProvider } from "../memory/index.js";
import { formatHelp, formatConversationHistory, formatToolsList } from "./cli-formatter.js";
import { displayCompleteState } from "./cli-display.js";

export interface CommandContext {
  agent: Agent;
  conversationId?: string;
  userId: string;
  tenantId?: string;
}

export interface CommandResult {
  output?: string;
  exit?: boolean;
  reset?: boolean;
}

/**
 * Execute a CLI command
 *
 * @param command - Command string (e.g., "/help", "/reset")
 * @param context - Command context
 * @returns Command result
 */
export async function executeCommand(
  command: string,
  context: CommandContext
): Promise<CommandResult> {
  const parts = command.slice(1).split(" ");
  const cmd = parts[0]?.toLowerCase();

  switch (cmd) {
    case "help":
    case "h":
      return { output: formatHelp() };

    case "reset":
    case "r":
      return {
        output: "✓ Conversation reset. Starting fresh!",
        reset: true,
      };

    case "history":
    case "hist":
      return await handleHistory(context);

    case "tools":
    case "t":
      return handleTools(context);

    case "state":
    case "s":
      return await handleState(context);

    case "exit":
    case "quit":
    case "q":
      return { exit: true };

    case "clear":
    case "cls":
      console.clear();
      return {};

    default:
      return {
        output: `Unknown command: /${cmd}\nType /help for available commands.`,
      };
  }
}

/**
 * Handle /history command
 */
async function handleHistory(context: CommandContext): Promise<CommandResult> {
  if (!context.conversationId) {
    return { output: "No conversation history yet. Start chatting!" };
  }

  try {
    const memory = await createMemoryProvider(context.agent.config.memory);
    const messages = await memory.getMessages(context.conversationId);
    await memory.close();

    if (messages.length === 0) {
      return { output: "No messages in conversation yet." };
    }

    return { output: formatConversationHistory(messages) };
  } catch (error) {
    return {
      output: `Error loading history: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

/**
 * Handle /tools command
 */
function handleTools(context: CommandContext): CommandResult {
  const tools = context.agent.config.tools || [];

  if (tools.length === 0) {
    return { output: "No tools configured for this agent." };
  }

  return { output: formatToolsList(tools) };
}

/**
 * Handle /state command
 * Displays complete conversation state visualization
 */
async function handleState(context: CommandContext): Promise<CommandResult> {
  if (!context.conversationId) {
    return { output: "No active conversation. Start chatting to see state!" };
  }

  try {
    const memory = await createMemoryProvider(context.agent.config.memory);
    const conversation = await memory.getConversation(context.conversationId);
    const messages = await memory.getMessages(context.conversationId);
    const checkpoint = await memory.getCheckpoint(context.conversationId);
    await memory.close();

    // Get state from checkpoint if available
    const state = checkpoint?.state;

    displayCompleteState(
      context.agent as Agent | GraphAgent,
      conversation,
      state,
      messages
    );

    return {}; // Display function handles output
  } catch (error) {
    return {
      output: `Error loading state: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}
