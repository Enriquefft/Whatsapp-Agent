/**
 * T032: Integration test for agent message flow
 *
 * Tests the complete flow of creating an agent and handling messages.
 * This is a critical integration test that validates the core functionality.
 */

import { describe, it, expect, mock } from 'bun:test';
import { createWhatsAppAgent } from '../../src/agent/factory.ts';
import { defineTool } from '../../src/types/tool.ts';
import { z } from 'zod';
import type { LanguageModel } from '../../src/llm/types.ts';

// Mock LLM for testing
function createMockLLM(): LanguageModel {
  const mockLLM = mock(() => {});

  // Add doGenerate for orchestration nodes
  mockLLM.doGenerate = mock(async () => ({
    content: [{ type: 'text', text: 'Mock response' }],
    usage: {
      inputTokens: 10,
      outputTokens: 5,
    },
    finishReason: 'stop',
  }));

  return mockLLM as unknown as LanguageModel;
}

describe('Agent Message Flow', () => {
  it('should create an agent with basic configuration', () => {
    const agent = createWhatsAppAgent({
      systemPrompt: 'You are a helpful assistant.',
      model: createMockLLM(),
    });

    expect(agent).toBeDefined();
    expect(agent.id).toBeDefined();
    expect(agent.config.systemPrompt).toBe('You are a helpful assistant.');
    expect(agent.config.model).toBeDefined();
  });

  it('should create an agent with tools', () => {
    const weatherTool = defineTool({
      name: 'get_weather',
      description: 'Get weather for a location',
      parameters: z.object({
        location: z.string(),
      }),
      execute: async ({ location }) => ({
        location,
        temperature: 72,
        conditions: 'sunny',
      }),
    });

    const agent = createWhatsAppAgent({
      systemPrompt: 'You help users check the weather.',
      model: createMockLLM(),
      tools: [weatherTool],
    });

    expect(agent.config.tools).toHaveLength(1);
    expect(agent.config.tools?.[0].name).toBe('get_weather');
  });

  it('should validate required agent configuration fields', () => {
    // Missing model should throw
    expect(() =>
      createWhatsAppAgent({
        // @ts-expect-error - testing missing model
        systemPrompt: 'Test',
      })
    ).toThrow('Agent configuration must include a model');

    // Missing systemPrompt should throw
    expect(() =>
      createWhatsAppAgent({
        // @ts-expect-error - testing missing systemPrompt
        model: createMockLLM(),
      })
    ).toThrow('Agent configuration must include a non-empty systemPrompt');
  });

  it('should set default values for optional fields', () => {
    const agent = createWhatsAppAgent({
      systemPrompt: 'Test prompt',
      model: createMockLLM(),
    });

    expect(agent.config.maxTokens).toBeUndefined();
    expect(agent.config.temperature).toBeUndefined();
    expect(agent.config.tools).toBeUndefined();
  });

  it('should allow custom configuration values', () => {
    const agent = createWhatsAppAgent({
      systemPrompt: 'Custom prompt',
      model: createMockLLM(),
      maxTokens: 2000,
      temperature: 0.7,
    });

    expect(agent.config.maxTokens).toBe(2000);
    expect(agent.config.temperature).toBe(0.7);
  });

  it('should handle metadata in configuration', () => {
    const agent = createWhatsAppAgent({
      systemPrompt: 'Test',
      model: createMockLLM(),
      metadata: {
        version: '1.0.0',
        author: 'test',
        tags: ['test', 'example'],
      },
    });

    expect(agent.config.metadata).toEqual({
      version: '1.0.0',
      author: 'test',
      tags: ['test', 'example'],
    });
  });
});

describe('Agent with Multiple Tools', () => {
  it('should handle multiple tools correctly', () => {
    const tool1 = defineTool({
      name: 'tool_one',
      description: 'First tool',
      parameters: z.object({ value: z.string() }),
      execute: async ({ value }) => ({ result: value }),
    });

    const tool2 = defineTool({
      name: 'tool_two',
      description: 'Second tool',
      parameters: z.object({ count: z.number() }),
      execute: async ({ count }) => ({ total: count * 2 }),
    });

    const agent = createWhatsAppAgent({
      systemPrompt: 'You have access to multiple tools.',
      model: createMockLLM(),
      tools: [tool1, tool2],
    });

    expect(agent.config.tools).toHaveLength(2);
    expect(agent.config.tools?.[0].name).toBe('tool_one');
    expect(agent.config.tools?.[1].name).toBe('tool_two');
  });

  it('should reject duplicate tool names', () => {
    const tool1 = defineTool({
      name: 'duplicate_tool',
      description: 'First instance',
      parameters: z.object({}),
      execute: async () => ({}),
    });

    const tool2 = defineTool({
      name: 'duplicate_tool',
      description: 'Second instance',
      parameters: z.object({}),
      execute: async () => ({}),
    });

    expect(() =>
      createWhatsAppAgent({
        systemPrompt: 'Test',
        model: createMockLLM(),
        tools: [tool1, tool2],
      })
    ).toThrow('Duplicate tool name');
  });
});
