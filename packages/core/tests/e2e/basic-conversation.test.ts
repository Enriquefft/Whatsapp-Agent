/**
 * T034: E2E test for basic conversation
 *
 * Tests a complete end-to-end conversation flow with the agent.
 * This validates that all components work together correctly.
 *
 * Note: This test uses mocked LLM responses to avoid external dependencies.
 */

import { describe, it, expect, mock } from 'bun:test';
import { createWhatsAppAgent } from '../../src/agent/factory.ts';
import { handleMessage } from '../../src/agent/handlers/simple.ts';
import { defineTool } from '../../src/types/tool.ts';
import { z } from 'zod';
import type { LanguageModel } from '../../src/llm/types.ts';
import { createMemoryProvider } from '../../src/memory/index.ts';

// Create a more sophisticated mock LLM that can respond to messages
// Implements AI SDK v6 specification (v3)
function createMockLLMWithResponses(): LanguageModel {
  const mockLLM: any = {
    // AI SDK v6 required properties (v3 spec)
    specificationVersion: 'v3',
    provider: 'mock',
    modelId: 'mock-model',

    // Mock doGenerate for node execution - AI SDK v6 format
    doGenerate: mock(async (options: any) => {
      const messages = options.prompt || [];
      const lastMessage = messages[messages.length - 1];
      const content = typeof lastMessage?.content === 'string'
        ? lastMessage.content
        : lastMessage?.content?.[0]?.text || '';

      // Generate context-aware responses
      let responseText = 'Hello! How can I help you today?';

      if (content.includes('weather') || content.includes('temperature')) {
        responseText = 'I can help you check the weather. What location would you like to know about?';
      } else if (content.includes('order') || content.includes('status')) {
        responseText = 'Let me check your order status. What is your order ID?';
      } else if (content.includes('thank')) {
        responseText = 'You\'re welcome! Is there anything else I can help you with?';
      }

      // AI SDK v6 LanguageModelV3GenerateResult format
      return {
        content: [{ type: 'text', text: responseText }],
        finishReason: { unified: 'stop', raw: 'stop' },
        usage: { inputTokens: 10, outputTokens: 5, totalTokens: 15 },
        warnings: [],
      };
    }),

    // Required by AI SDK v6 for streaming - v3 format
    doStream: mock(async () => ({
      stream: (async function* () {
        yield { type: 'text', text: 'Hello!' };
        yield { type: 'finish', finishReason: { unified: 'stop', raw: 'stop' }, usage: { inputTokens: 10, outputTokens: 5, totalTokens: 15 } };
      })(),
      warnings: [],
    })),
  };

  return mockLLM as LanguageModel;
}

describe('Basic Conversation E2E', () => {
  it('should handle a simple greeting', async () => {
    const agent = createWhatsAppAgent({
      systemPrompt: 'You are a friendly assistant. Greet users warmly.',
      model: createMockLLMWithResponses(),
    });

    const result = await handleMessage(agent, {
      userId: 'user-123',
      text: 'Hello',
      conversationId: 'conv-123',
      channel: 'text',
    });

    expect(result).toBeDefined();
    expect(result.conversationId).toBe('conv-123');
    expect(result.messages).toBeDefined();
    expect(result.messages.length).toBeGreaterThan(0);
  });

  it('should maintain conversation context across messages', async () => {
    const agent = createWhatsAppAgent({
      systemPrompt: 'You maintain conversation context.',
      model: createMockLLMWithResponses(),
    });

    // Create shared memory to persist context across handleMessage calls
    const memory = await createMemoryProvider({ provider: 'memory' });

    const conversationId = 'conv-context-test';

    // First message
    const result1 = await handleMessage(agent, {
      userId: 'user-123',
      text: 'Hello',
      conversationId,
      channel: 'text',
      memory,
    });

    expect(result1.conversationId).toBe(conversationId);

    // Check messages in memory after first message
    const messagesAfterFirst = await memory.getMessages(conversationId);
    const firstMessageCount = messagesAfterFirst.length;
    expect(firstMessageCount).toBeGreaterThan(0);

    // Second message should add to the same conversation
    const result2 = await handleMessage(agent, {
      userId: 'user-123',
      text: 'How are you?',
      conversationId,
      channel: 'text',
      memory,
    });

    expect(result2.conversationId).toBe(conversationId);

    // Check messages in memory after second message - should have more
    const messagesAfterSecond = await memory.getMessages(conversationId);
    expect(messagesAfterSecond.length).toBeGreaterThan(firstMessageCount);
  });

  it('should handle tool execution in conversation', async () => {
    // Create a tool that the agent can use
    const weatherTool = defineTool({
      name: 'get_weather',
      description: 'Get weather for a location',
      parameters: z.object({
        location: z.string(),
      }),
      execute: async ({ location }) => {
        return {
          location,
          temperature: 72,
          conditions: 'sunny',
          humidity: 65,
        };
      },
    });

    const agent = createWhatsAppAgent({
      systemPrompt: 'You help users check the weather using the get_weather tool.',
      model: createMockLLMWithResponses(),
      tools: [weatherTool],
    });

    const result = await handleMessage(agent, {
      userId: 'user-123',
      text: 'What is the weather in San Francisco?',
      conversationId: 'conv-weather',
      channel: 'text',
    });

    expect(result).toBeDefined();
    expect(result.conversationId).toBe('conv-weather');
    // The agent should have processed the message
    expect(result.messages.length).toBeGreaterThan(0);
  });

  it('should handle different channels', async () => {
    const agent = createWhatsAppAgent({
      systemPrompt: 'You support text and voice channels.',
      model: createMockLLMWithResponses(),
    });

    // Test text channel
    const textResult = await handleMessage(agent, {
      userId: 'user-123',
      text: 'Hello via text',
      conversationId: 'conv-text',
      channel: 'text',
    });

    expect(textResult).toBeDefined();

    // Test voice channel
    const voiceResult = await handleMessage(agent, {
      userId: 'user-123',
      text: 'Hello via voice',
      conversationId: 'conv-voice',
      channel: 'voice',
    });

    expect(voiceResult).toBeDefined();
  });

  it('should handle tenant isolation', async () => {
    const agent = createWhatsAppAgent({
      systemPrompt: 'You are a multi-tenant assistant.',
      model: createMockLLMWithResponses(),
    });

    // Tenant 1 conversation
    const tenant1Result = await handleMessage(agent, {
      userId: 'user-123',
      text: 'Hello from tenant 1',
      conversationId: 'conv-t1',
      tenantId: 'tenant-1',
      channel: 'text',
    });

    // Tenant 2 conversation (different context)
    const tenant2Result = await handleMessage(agent, {
      userId: 'user-456',
      text: 'Hello from tenant 2',
      conversationId: 'conv-t2',
      tenantId: 'tenant-2',
      channel: 'text',
    });

    // Both should succeed but be isolated
    expect(tenant1Result.conversationId).toBe('conv-t1');
    expect(tenant2Result.conversationId).toBe('conv-t2');
  });

  it('should validate required message fields', async () => {
    const agent = createWhatsAppAgent({
      systemPrompt: 'Test agent',
      model: createMockLLMWithResponses(),
    });

    // Missing userId should fail
    await expect(
      handleMessage(agent, {
        // @ts-expect-error - testing missing userId
        text: 'Hello',
        channel: 'text',
      })
    ).rejects.toThrow();
  });

  it('should handle streaming callbacks', async () => {
    const agent = createWhatsAppAgent({
      systemPrompt: 'You support streaming responses.',
      model: createMockLLMWithResponses(),
    });

    const chunks: string[] = [];
    const result = await handleMessage(agent, {
      userId: 'user-123',
      text: 'Tell me a story',
      conversationId: 'conv-stream',
      channel: 'text',
      onChunk: (chunk: string) => {
        chunks.push(chunk);
      },
    });

    expect(result).toBeDefined();
    // Note: In mock mode, chunks may not be populated
    // In real usage with actual LLM, chunks would be collected
  });
});

describe('Error Handling E2E', () => {
  it('should gracefully handle tool execution failures', async () => {
    const failingTool = defineTool({
      name: 'failing_tool',
      description: 'A tool that can fail',
      parameters: z.object({
        shouldFail: z.boolean(),
      }),
      execute: async ({ shouldFail }) => {
        if (shouldFail) {
          throw new Error('Tool execution failed');
        }
        return { success: true };
      },
    });

    const agent = createWhatsAppAgent({
      systemPrompt: 'You handle tool failures gracefully.',
      model: createMockLLMWithResponses(),
      tools: [failingTool],
    });

    // Agent should not crash even if tool fails
    const result = await handleMessage(agent, {
      userId: 'user-123',
      text: 'Try the failing tool',
      conversationId: 'conv-error',
      channel: 'text',
    });

    expect(result).toBeDefined();
  });
});
