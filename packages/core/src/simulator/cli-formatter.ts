/**
 * CLI Formatter
 * Colorized output and formatting for CLI simulator
 */

import type { Agent } from "../types/agent.js";
import type { Message } from "../types/message.js";
import type { Tool } from "../types/tool.js";

// ANSI color codes
const colors = {
  reset: "\x1b[0m",
  bright: "\x1b[1m",
  dim: "\x1b[2m",

  // Foreground colors
  black: "\x1b[30m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  magenta: "\x1b[35m",
  cyan: "\x1b[36m",
  white: "\x1b[37m",

  // Background colors
  bgBlack: "\x1b[40m",
  bgRed: "\x1b[41m",
  bgGreen: "\x1b[42m",
  bgYellow: "\x1b[43m",
  bgBlue: "\x1b[44m",
  bgMagenta: "\x1b[45m",
  bgCyan: "\x1b[46m",
  bgWhite: "\x1b[47m",
};

/**
 * Format a message with color
 */
export function formatMessage(role: "user" | "assistant" | "system" | "error", text: string): string {
  switch (role) {
    case "user":
      return `${colors.cyan}${colors.bright}You:${colors.reset} ${text}`;
    case "assistant":
      return `${colors.green}${colors.bright}Agent:${colors.reset} ${text}`;
    case "system":
      return `${colors.dim}${text}${colors.reset}`;
    case "error":
      return `${colors.red}${colors.bright}${text}${colors.reset}`;
    default:
      return text;
  }
}

/**
 * Format welcome message
 */
export function formatWelcome(agent: Agent): string {
  const lines = [
    "",
    `${colors.bright}${colors.cyan}╔════════════════════════════════════════════════════════════╗${colors.reset}`,
    `${colors.bright}${colors.cyan}║${colors.reset}           ${colors.bright}WhatsAgent CLI Simulator${colors.reset}                    ${colors.cyan}║${colors.reset}`,
    `${colors.bright}${colors.cyan}╚════════════════════════════════════════════════════════════╝${colors.reset}`,
    "",
    `${colors.dim}Agent ID: ${agent.id}${colors.reset}`,
    `${colors.dim}Mode: Local Development (Ollama)${colors.reset}`,
    "",
    `${colors.yellow}Type /help for commands or start chatting!${colors.reset}`,
    `${colors.dim}Press Ctrl+C or type /exit to quit${colors.reset}`,
    "",
  ];

  return lines.join("\n");
}

/**
 * Format help message
 */
export function formatHelp(): string {
  const commands = [
    { cmd: "/help, /h", desc: "Show this help message" },
    { cmd: "/reset, /r", desc: "Reset conversation and start fresh" },
    { cmd: "/history, /hist", desc: "Show conversation history" },
    { cmd: "/tools, /t", desc: "List available tools" },
    { cmd: "/state, /s", desc: "Display conversation state (graph mode)" },
    { cmd: "/clear, /cls", desc: "Clear the screen" },
    { cmd: "/exit, /quit, /q", desc: "Exit the simulator" },
  ];

  const lines = [
    "",
    `${colors.bright}${colors.cyan}Available Commands:${colors.reset}`,
    "",
  ];

  for (const { cmd, desc } of commands) {
    lines.push(`  ${colors.green}${cmd.padEnd(20)}${colors.reset}${colors.dim}${desc}${colors.reset}`);
  }

  lines.push("");
  return lines.join("\n");
}

/**
 * Format conversation history
 */
export function formatConversationHistory(messages: Message[]): string {
  const lines = [
    "",
    `${colors.bright}${colors.cyan}Conversation History (${messages.length} messages):${colors.reset}`,
    "",
  ];

  for (const msg of messages) {
    const timestamp = msg.timestamp.toLocaleTimeString();
    const role = msg.role.padEnd(10);
    const content = msg.content || "[no content]";

    let coloredRole = "";
    switch (msg.role) {
      case "user":
        coloredRole = `${colors.cyan}${role}${colors.reset}`;
        break;
      case "assistant":
        coloredRole = `${colors.green}${role}${colors.reset}`;
        break;
      case "system":
        coloredRole = `${colors.yellow}${role}${colors.reset}`;
        break;
      case "tool":
        coloredRole = `${colors.magenta}${role}${colors.reset}`;
        break;
    }

    lines.push(`${colors.dim}[${timestamp}]${colors.reset} ${coloredRole} ${content.slice(0, 100)}${content.length > 100 ? "..." : ""}`);
  }

  lines.push("");
  return lines.join("\n");
}

/**
 * Format tools list
 */
export function formatToolsList(tools: Tool[]): string {
  const lines = [
    "",
    `${colors.bright}${colors.cyan}Available Tools (${tools.length}):${colors.reset}`,
    "",
  ];

  for (const tool of tools) {
    lines.push(`  ${colors.green}${colors.bright}${tool.name}${colors.reset}`);
    lines.push(`    ${colors.dim}${tool.description}${colors.reset}`);
    lines.push("");
  }

  return lines.join("\n");
}

/**
 * Format state visualization (for debugging)
 */
export function formatStateVisualization(state: Record<string, unknown>): string {
  const lines = [
    "",
    `${colors.bright}${colors.cyan}Current State:${colors.reset}`,
    "",
  ];

  for (const [key, value] of Object.entries(state)) {
    const valueStr = JSON.stringify(value, null, 2);
    lines.push(`  ${colors.yellow}${key}:${colors.reset} ${colors.dim}${valueStr}${colors.reset}`);
  }

  lines.push("");
  return lines.join("\n");
}
