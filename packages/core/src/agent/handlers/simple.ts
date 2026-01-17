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
import { createToolExecutor, ParameterClarificationRequiredError } from "../../tools/executor.js";
import { buildToolContext } from "../../tools/context.js";
import { buildConversationContext } from "../context.js";
import { generateResponse, type ResponseMessage } from "../generate.js";
import { saveMessage, saveMessages } from "../persistence.js";
import { shouldSkipTools } from "../../intent/index.js";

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
    conversation = createConversation({
      userId,
      channel,
      ...(existingConvId !== undefined && { id: existingConvId }),
      ...(tenantId !== undefined && { tenantId }),
    });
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

    // Build initial state from user message - use the full userMessage since it's already properly formed
    const initialState: Partial<ConversationState> = {
      conversationId,
      messages: [userMessage],
      data: {
        userId,
        channel,
        ...(tenantId !== undefined && { tenantId }),
      },
    };

    // Execute graph
    const result = await graphAgent.graph!.execute(conversationId, initialState);

    // Extract assistant response from final state
    const assistantMessages = result.finalState.messages.filter(m => m.role === 'assistant');
    const lastResponse = assistantMessages[assistantMessages.length - 1];

    if (!lastResponse) {
      throw new Error('Graph execution produced no response');
    }

    // Ensure we have content
    const responseContent = lastResponse.content ?? '';

    // Save assistant message to memory
    const assistantMessage = createAssistantMessage({
      conversationId,
      content: responseContent,
      channel,
    });
    await saveMessage(assistantMessage, memory);

    return {
      conversationId,
      response: responseContent,
    };
  }

  // Continue with simple mode for non-graph agents
  // Build conversation context
  const contextWindowOptions: Parameters<typeof buildConversationContext>[2] = {};
  const maxTokens = agent.config.contextWindow ?? agent.config.memory?.contextWindow?.maxTokens;
  const strategy = agent.config.memory?.contextWindow?.strategy;
  if (maxTokens !== undefined) {
    contextWindowOptions.maxTokens = maxTokens;
  }
  if (strategy !== undefined) {
    contextWindowOptions.strategy = strategy;
  }
  const contextMessages = await buildConversationContext(
    conversationId,
    memory,
    Object.keys(contextWindowOptions).length > 0 ? contextWindowOptions : undefined
  );

  // Initialize tool system
  const toolRegistry = createToolRegistry(agent.config.tools);
  const toolExecutor = createToolExecutor(toolRegistry);

  // Detect if this is a greeting/simple message that doesn't need tools
  // This prevents the LLM from being "tool-eager" on casual messages
  const skipToolsForMessage = shouldSkipTools(text);

  // Generate response
  const generateOptions: Parameters<typeof generateResponse>[0] = {
    model: agent.config.model,
    systemPrompt: agent.config.systemPrompt,
    messages: contextMessages,
  };
  // Only provide tools if this message warrants them
  if (agent.config.tools !== undefined && !skipToolsForMessage) {
    generateOptions.tools = agent.config.tools;
  }
  if (agent.config.maxTokens !== undefined) {
    generateOptions.maxTokens = agent.config.maxTokens;
  }
  if (agent.config.temperature !== undefined) {
    generateOptions.temperature = agent.config.temperature;
  }
  const result = await generateResponse(generateOptions);

  // Handle tool calls if present
  if (result.toolCalls && result.toolCalls.length > 0) {
    const toolMessages: Message[] = [];

    for (const toolCall of result.toolCalls) {
      try {
        // Execute tool
        const toolContextOptions: Parameters<typeof buildToolContext>[0] = {
          conversationId,
          userId,
          channel,
        };
        if (tenantId !== undefined) {
          toolContextOptions.tenantId = tenantId;
        }
        const toolContext = buildToolContext(toolContextOptions);

        const toolResult = await toolExecutor.execute(
          toolCall.name,
          toolCall.arguments,
          toolContext,
          {
            conversationHistory: contextMessages, // Enable provenance validation
          }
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
      } catch (error) {
        // Handle parameter clarification errors
        if (error instanceof ParameterClarificationRequiredError) {
          // Build clarification message from missing parameters
          const clarificationText = error.details.missingParams
            .map((p) => p.clarificationPrompt)
            .join('\n');

          // Create and save assistant message asking for clarification
          const clarificationMessage = createAssistantMessage({
            conversationId,
            content: clarificationText,
            channel,
          });

          await saveMessage(clarificationMessage, memory);

          // Return clarification response to user
          return {
            conversationId,
            response: clarificationText,
          };
        }

        // Re-throw other errors
        throw error;
      }
    }

    // Save tool messages
    await saveMessages(toolMessages, memory);

    // Re-generate response with tool results
    const updatedContextOptions: Parameters<typeof buildConversationContext>[2] = {};
    if (maxTokens !== undefined) {
      updatedContextOptions.maxTokens = maxTokens;
    }
    if (strategy !== undefined) {
      updatedContextOptions.strategy = strategy;
    }
    const updatedContext = await buildConversationContext(
      conversationId,
      memory,
      Object.keys(updatedContextOptions).length > 0 ? updatedContextOptions : undefined
    );
    const updatedGenerateOptions: Parameters<typeof generateResponse>[0] = {
      model: agent.config.model,
      systemPrompt: agent.config.systemPrompt,
      messages: updatedContext,
    };
    if (agent.config.tools !== undefined) {
      updatedGenerateOptions.tools = agent.config.tools;
    }
    if (agent.config.maxTokens !== undefined) {
      updatedGenerateOptions.maxTokens = agent.config.maxTokens;
    }
    if (agent.config.temperature !== undefined) {
      updatedGenerateOptions.temperature = agent.config.temperature;
    }
    const finalResult = await generateResponse(updatedGenerateOptions);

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

  const returnResult: HandleMessageResult = {
    conversationId,
    response: result.text,
    messages: result.messages,
  };
  if (result.toolCalls !== undefined) {
    returnResult.toolCalls = result.toolCalls;
  }
  return returnResult;
}
