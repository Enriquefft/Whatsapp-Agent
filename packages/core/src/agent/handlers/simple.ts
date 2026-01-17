/**
 * Simple Message Handler
 * Handles message processing in both simple and graph modes
 */

import type { Agent } from "../../types/agent.js";
import type { GraphAgent } from "../graph-integration.js";
import { hasGraphCapabilities } from "../graph-integration.js";
import type { Message } from "../../types/message.js";
import { createUserMessage, createAssistantMessage, createToolMessage } from "../../types/message.js";
import { createConversation } from "../../types/conversation.js";
import type { ConversationState } from "../../types/state.js";
import type { MemoryProvider } from "../../memory/interface.js";
import { createMemoryProvider } from "../../memory/index.js";
import { createToolRegistry } from "../../tools/registry.js";
import { createToolExecutor } from "../../tools/executor.js";
import { buildToolContext } from "../../tools/context.js";
import { buildConversationContext } from "../context.js";
import { generateResponse, type ResponseMessage } from "../generate.js";
import { saveMessage, saveMessages } from "../persistence.js";

export interface HandleMessageOptions {
  userId: string;
  text?: string;
  tenantId?: string;
  channel?: "text" | "voice";
  conversationId?: string;
  /**
   * Optional shared memory provider
   * If provided, this memory instance will be used instead of creating a new one.
   * This enables conversation context to persist across multiple handleMessage calls.
   */
  memory?: MemoryProvider;
  // Streaming callbacks
  onChunk?: (chunk: string) => void;
  onToolCall?: (toolName: string, args: Record<string, unknown>) => void;
  onToolResult?: (toolName: string, result: unknown) => void;
}

export interface HandleMessageResult {
  conversationId: string;
  response: string;
  messages?: ResponseMessage[];
  toolCalls?: Array<{
    id: string;
    name: string;
    arguments: Record<string, unknown>;
  }>;
}

/**
 * Message handler
 * Processes a message and generates a response in either simple or graph mode
 *
 * @param agent - Agent instance (supports both simple and graph modes)
 * @param options - Message options
 * @returns Response result
 */
export async function handleMessage(
  agent: Agent | GraphAgent,
  options: HandleMessageOptions
): Promise<HandleMessageResult> {
  const { userId, text, tenantId, channel = "text", conversationId: existingConvId, memory: providedMemory } = options;

  // Use provided memory or create a new one
  const memory: MemoryProvider = providedMemory ?? await createMemoryProvider(agent.config.memory);

  // Get or create conversation
  let conversationId: string;
  let conversation = existingConvId ? await memory.getConversation(existingConvId, tenantId) : null;

  if (!conversation) {
    // Use the provided conversationId if available, otherwise generate a new one
    conversation = createConversation({ id: existingConvId, userId, tenantId, channel });
    conversationId = conversation.id;
    await memory.saveConversation(conversation);
  } else {
    conversationId = conversation.id;
  }

  // Create user message
  const userMessage = createUserMessage({
    conversationId,
    content: text || null,
    channel,
  });

  // Save user message
  await saveMessage(userMessage, memory);

  // Check for graph mode and route accordingly
  if (hasGraphCapabilities(agent)) {
    const graphAgent = agent as GraphAgent<ConversationState>;

    // Build initial state from user message
    const initialState: Partial<ConversationState> = {
      conversationId,
      messages: [{
        id: userMessage.id,
        role: 'user',
        content: userMessage.content ?? '',
        timestamp: userMessage.timestamp,
      }],
      data: { userId, tenantId, channel },
    };

    // Execute graph
    const result = await graphAgent.graph!.execute(conversationId, initialState);

    // Extract assistant response from final state
    const assistantMessages = result.finalState.messages.filter(m => m.role === 'assistant');
    const lastResponse = assistantMessages[assistantMessages.length - 1];

    if (!lastResponse) {
      throw new Error('Graph execution produced no response');
    }

    // Save assistant message to memory
    const assistantMessage = createAssistantMessage({
      conversationId,
      content: lastResponse.content,
      channel,
    });
    await saveMessage(assistantMessage, memory);

    return {
      conversationId,
      response: lastResponse.content,
    };
  }

  // Continue with simple mode for non-graph agents
  // Build conversation context
  const contextMessages = await buildConversationContext(conversationId, memory, {
    maxTokens: agent.config.memory?.contextWindow?.maxTokens,
    strategy: agent.config.memory?.contextWindow?.strategy,
  });

  // Initialize tool system
  const toolRegistry = createToolRegistry(agent.config.tools);
  const toolExecutor = createToolExecutor(toolRegistry);

  // Generate response
  const result = await generateResponse({
    model: agent.config.model,
    systemPrompt: agent.config.systemPrompt,
    messages: contextMessages,
    tools: agent.config.tools,
  });

  // Handle tool calls if present
  if (result.toolCalls && result.toolCalls.length > 0) {
    const toolMessages: Message[] = [];

    for (const toolCall of result.toolCalls) {
      // Execute tool
      const toolContext = buildToolContext({
        conversationId,
        userId,
        tenantId,
        channel,
      });

      const toolResult = await toolExecutor.execute(
        toolCall.name,
        toolCall.arguments,
        toolContext
      );

      // Create tool message
      const toolMessage = createToolMessage({
        conversationId,
        toolCallId: toolCall.id,
        toolName: toolCall.name,
        toolArguments: toolCall.arguments,
        toolResult: toolResult.result,
      });

      toolMessages.push(toolMessage);
    }

    // Save tool messages
    await saveMessages(toolMessages, memory);

    // Re-generate response with tool results
    const updatedContext = await buildConversationContext(conversationId, memory);
    const finalResult = await generateResponse({
      model: agent.config.model,
      systemPrompt: agent.config.systemPrompt,
      messages: updatedContext,
      tools: agent.config.tools,
    });

    // Create and save assistant message
    const assistantMessage = createAssistantMessage({
      conversationId,
      content: finalResult.text,
      channel,
    });
    await saveMessage(assistantMessage, memory);

    return {
      conversationId,
      response: finalResult.text,
      messages: finalResult.messages,
    };
  }

  // No tool calls - create and save assistant message
  const assistantMessage = createAssistantMessage({
    conversationId,
    content: result.text,
    channel,
  });
  await saveMessage(assistantMessage, memory);

  return {
    conversationId,
    response: result.text,
    messages: result.messages,
    toolCalls: result.toolCalls,
  };
}
