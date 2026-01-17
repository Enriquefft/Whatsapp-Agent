/**
 * Production Message Handler
 * Handles WhatsApp messages in production via Kapso webhooks (both simple and graph modes)
 */

import type { Agent } from "../../types/agent.js";
import type { GraphAgent } from "../graph-integration.js";
import { hasGraphCapabilities } from "../graph-integration.js";
import type { ConversationState } from "../../types/state.js";
import type { ParsedTextMessage, ParsedMediaMessage } from "../../kapso/webhook/types.js";
import type { KapsoApiClient } from "../../kapso/api/client.js";

import { createMemoryProvider } from "../../memory/index.js";
import { buildConversationContext } from "../context.js";
import { generateResponse } from "../generate.js";
import { saveMessage } from "../persistence.js";
import { createToolRegistry, createToolExecutor, buildToolContext } from "../../tools/index.js";
import { createUserMessage, createAssistantMessage, createToolMessage } from "../../types/message.js";
import { createConversation } from "../../types/conversation.js";

/**
 * Options for production message handling
 */
export interface ProductionHandleOptions {
  /**
   * Incoming text message from webhook
   */
  message: ParsedTextMessage | ParsedMediaMessage;

  /**
   * Kapso API client for sending responses
   */
  apiClient: KapsoApiClient;

  /**
   * Tenant ID (for multi-tenant deployments)
   */
  tenantId?: string;

  /**
   * Mark message as read after processing
   * Default: true
   */
  markAsRead?: boolean;
}

/**
 * Result of production message handling
 */
export interface ProductionHandleResult {
  /**
   * Conversation ID
   */
  conversationId: string;

  /**
   * Response text sent to user
   */
  response: string;

  /**
   * WhatsApp message ID
   */
  messageId: string;

  /**
   * Processing duration in milliseconds
   */
  durationMs: number;
}

/**
 * Handle incoming message in production (Kapso webhook)
 * Supports both simple and graph modes
 *
 * @param agent - Agent instance (supports both simple and graph modes)
 * @param options - Message handling options
 * @returns Handle result with message ID
 *
 * @example
 * // In webhook handler
 * router.onText(async (event) => {
 *   await handleProductionMessage(agent, {
 *     message: event,
 *     apiClient,
 *   });
 * });
 */
export async function handleProductionMessage(
  agent: Agent | GraphAgent,
  options: ProductionHandleOptions
): Promise<ProductionHandleResult> {
  const startTime = Date.now();

  const {
    message,
    apiClient,
    tenantId,
    markAsRead = true,
  } = options;

  // Extract message content
  const text = message.type === "text" ? message.text : message.caption || "";
  const userId = message.from; // WhatsApp ID
  const channel = "whatsapp" as const;

  // Mark as read (if enabled)
  if (markAsRead) {
    try {
      await apiClient.markAsRead(message.id);
    } catch (error) {
      // Non-critical, continue processing
      console.warn("Failed to mark message as read:", error);
    }
  }

  // Initialize memory provider
  const memory = await createMemoryProvider(agent.config.memory);

  // Get or create conversation
  // Use WhatsApp phone number as conversation ID
  const conversationId = userId;
  let conversation = await memory.getConversation(conversationId);

  if (!conversation) {
    conversation = createConversation({
      id: conversationId,
      userId,
      tenantId,
      channel,
      metadata: {
        phoneNumberId: message.phoneNumberId,
        contactName: message.contact.name,
      },
    });
    await memory.saveConversation(conversation);
  }

  // Save incoming user message
  const userMessage = createUserMessage({
    conversationId,
    content: text,
    channel,
    metadata: {
      webhookMessageId: message.id,
      timestamp: message.timestamp,
    },
  });
  await saveMessage(userMessage, memory);

  // Handle media messages
  if (message.type !== "text") {
    const mediaMessage = message as ParsedMediaMessage;

    // Save media info to message metadata
    userMessage.metadata = {
      ...userMessage.metadata,
      mediaType: mediaMessage.type,
      mediaId: mediaMessage.mediaId,
      mimeType: mediaMessage.mimeType,
      filename: mediaMessage.filename,
    };

    // If no text content, add a note about the media
    if (!text) {
      userMessage.content = `[User sent ${mediaMessage.type}]`;
    }
  }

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
      data: {
        userId,
        tenantId,
        channel,
        phoneNumberId: message.phoneNumberId,
        contactName: message.contact.name,
      },
    };

    // Execute graph
    const graphResult = await graphAgent.graph!.execute(conversationId, initialState);

    // Extract assistant response from final state
    const assistantMessages = graphResult.finalState.messages.filter(m => m.role === 'assistant');
    const lastResponse = assistantMessages[assistantMessages.length - 1];

    if (!lastResponse) {
      throw new Error('Graph execution produced no response');
    }

    // Save assistant response
    const assistantMessage = createAssistantMessage({
      conversationId,
      content: lastResponse.content,
      metadata: {
        graphExecutionDuration: graphResult.duration,
        executionPath: graphResult.executionPath,
      },
    });
    await saveMessage(assistantMessage, memory);

    // Send response via WhatsApp
    const sendResult = await apiClient.sendText(
      userId,
      lastResponse.content,
      {
        context: message.id, // Reply to the user's message
      }
    );

    const durationMs = Date.now() - startTime;

    const firstMessage = sendResult.messages[0];
    if (!firstMessage) {
      throw new Error('Failed to send message - no message ID returned');
    }

    return {
      conversationId,
      response: lastResponse.content,
      messageId: firstMessage.id,
      durationMs,
    };
  }

  // Continue with simple mode for non-graph agents
  // Build conversation context
  const contextMessages = await buildConversationContext(
    conversationId,
    memory,
    {
      maxTokens: agent.config.contextWindow ?? agent.config.memory?.contextWindow?.maxTokens,
      strategy: agent.config.memory?.contextWindow?.strategy,
    }
  );

  // Initialize tools
  const toolRegistry = createToolRegistry(agent.config.tools);
  const toolExecutor = createToolExecutor(toolRegistry);

  // Generate response
  let result = await generateResponse({
    model: agent.config.model,
    systemPrompt: agent.config.systemPrompt,
    messages: contextMessages,
    tools: agent.config.tools,
    maxTokens: agent.config.maxTokens,
    temperature: agent.config.temperature,
  });

  // Handle tool calls (if any)
  if (result.toolCalls && result.toolCalls.length > 0) {
    const toolContext = buildToolContext({
      conversationId,
      userId,
      tenantId,
      channel: "text",
    });

    // Execute all tool calls
    for (const toolCall of result.toolCalls) {
      const toolResult = await toolExecutor.execute(
        toolCall.name,
        toolCall.arguments,
        toolContext
      );

      // Save tool result message
      const toolMessage = createToolMessage({
        conversationId,
        toolCallId: toolCall.id,
        toolName: toolCall.name,
        toolArguments: toolCall.arguments,
        toolResult: toolResult.result,
      });
      await saveMessage(toolMessage, memory);
    }

    // Regenerate response with tool results
    const updatedContext = await buildConversationContext(
      conversationId,
      memory,
      {
        maxTokens: agent.config.contextWindow ?? agent.config.memory?.contextWindow?.maxTokens,
        strategy: agent.config.memory?.contextWindow?.strategy,
      }
    );

    result = await generateResponse({
      model: agent.config.model,
      systemPrompt: agent.config.systemPrompt,
      messages: updatedContext,
      tools: agent.config.tools,
      maxTokens: agent.config.maxTokens,
      temperature: agent.config.temperature,
    });
  }

  // Save assistant response
  const assistantMessage = createAssistantMessage({
    conversationId,
    content: result.text,
    metadata: {
      tokenUsage: result.usage,
    },
  });
  await saveMessage(assistantMessage, memory);

  // Send response via WhatsApp
  const sendResult = await apiClient.sendText(
    userId,
    result.text,
    {
      context: message.id, // Reply to the user's message
    }
  );

  const durationMs = Date.now() - startTime;

  const firstMessage = sendResult.messages[0];
  if (!firstMessage) {
    throw new Error('Failed to send message - no message ID returned');
  }

  return {
    conversationId,
    response: result.text,
    messageId: firstMessage.id,
    durationMs,
  };
}

/**
 * Create production message handler for webhook router
 * Supports both simple and graph modes
 *
 * @param agent - Agent instance (supports both simple and graph modes)
 * @param apiClient - Kapso API client
 * @param options - Handler options
 * @returns Text message handler function
 *
 * @example
 * const textHandler = createProductionTextHandler(agent, apiClient);
 *
 * const router = createWebhookRouter()
 *   .onText(textHandler)
 *   .onMedia(textHandler); // Can handle media with captions too
 */
export function createProductionTextHandler(
  agent: Agent | GraphAgent,
  apiClient: KapsoApiClient,
  options: Omit<ProductionHandleOptions, "message" | "apiClient"> = {}
) {
  return async (message: ParsedTextMessage | ParsedMediaMessage): Promise<void> => {
    try {
      const result = await handleProductionMessage(agent, {
        message,
        apiClient,
        ...options,
      });

      if (agent.config.kapso?.debug) {
        console.log(
          `[Production] Processed message in ${result.durationMs}ms, sent ${result.messageId}`
        );
      }
    } catch (error) {
      console.error("[Production] Message handling error:", error);

      // Try to send error message to user
      try {
        await apiClient.sendText(
          message.from,
          "Sorry, I encountered an error processing your message. Please try again."
        );
      } catch (sendError) {
        console.error("[Production] Failed to send error message:", sendError);
      }

      throw error;
    }
  };
}
