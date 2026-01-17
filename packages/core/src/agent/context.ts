/**
 * Conversation Context Builder
 * Loads conversation history and applies context window strategy
 */

import type { Message } from "../types/message.js";
import type { MemoryProvider } from "../memory/interface.js";

export interface ContextWindowOptions {
  maxTokens?: number;
  strategy?: "truncate" | "summarize" | "sliding";
  keepRecent?: number; // Number of recent messages to always keep
}

/**
 * Build conversation context from history
 *
 * @param conversationId - Conversation ID
 * @param memory - Memory provider
 * @param options - Context window options
 * @returns Array of messages for context
 */
export async function buildConversationContext(
  conversationId: string,
  memory: MemoryProvider,
  options: ContextWindowOptions = {}
): Promise<Message[]> {
  const {
    maxTokens = 8000,
    strategy = "truncate",
    keepRecent = 10,
  } = options;

  // Get all messages for conversation
  const allMessages = await memory.getMessages(conversationId);

  // Apply context window strategy
  switch (strategy) {
    case "truncate":
      return truncateMessages(allMessages, maxTokens, keepRecent);

    case "sliding":
      return slidingWindow(allMessages, keepRecent);

    case "summarize":
      // Summarization will be implemented when we have LLM access
      // For now, fall back to truncate
      return truncateMessages(allMessages, maxTokens, keepRecent);

    default:
      return allMessages;
  }
}

/**
 * Truncate messages to fit within token limit
 * Keep most recent messages and system messages
 */
function truncateMessages(
  messages: Message[],
  maxTokens: number,
  keepRecent: number
): Message[] {
  // Estimate tokens (rough approximation: 1 token ≈ 4 characters)
  const estimateTokens = (text: string): number => {
    return Math.ceil(text.length / 4);
  };

  // Always keep system messages
  const systemMessages = messages.filter((m) => m.role === "system");

  // Get recent non-system messages
  const nonSystemMessages = messages.filter((m) => m.role !== "system");
  const recentMessages = nonSystemMessages.slice(-keepRecent);

  // Calculate total tokens
  let totalTokens = 0;
  for (const msg of [...systemMessages, ...recentMessages]) {
    const content = msg.content || "";
    totalTokens += estimateTokens(content);
  }

  // If within limit, return all
  if (totalTokens <= maxTokens) {
    return [...systemMessages, ...recentMessages];
  }

  // Otherwise, remove oldest non-system messages until we fit
  const result = [...systemMessages];
  let currentTokens = systemMessages.reduce(
    (sum, m) => sum + estimateTokens(m.content || ""),
    0
  );

  for (let i = recentMessages.length - 1; i >= 0; i--) {
    const msg = recentMessages[i];
    if (!msg) continue;

    const msgTokens = estimateTokens(msg.content || "");

    if (currentTokens + msgTokens <= maxTokens) {
      result.push(msg);
      currentTokens += msgTokens;
    } else {
      break;
    }
  }

  // Sort by timestamp
  return result.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
}

/**
 * Sliding window - keep most recent N messages
 */
function slidingWindow(messages: Message[], windowSize: number): Message[] {
  // Keep system messages + recent N messages
  const systemMessages = messages.filter((m) => m.role === "system");
  const nonSystemMessages = messages.filter((m) => m.role !== "system");
  const recentMessages = nonSystemMessages.slice(-windowSize);

  return [...systemMessages, ...recentMessages].sort(
    (a, b) => a.timestamp.getTime() - b.timestamp.getTime()
  );
}
