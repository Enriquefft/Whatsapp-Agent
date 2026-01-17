/**
 * T031: Contract test for LLM providers
 *
 * Tests that all LLM providers can be created and return proper LanguageModel types.
 * This ensures the provider factories work correctly with AI SDK v6.
 */

import { describe, it, expect } from 'bun:test';
import { createOllamaModel } from '../../src/llm/providers/ollama.ts';
import { createAnthropicModel } from '../../src/llm/providers/anthropic.ts';
import { createOpenAIModel } from '../../src/llm/providers/openai.ts';
import { createGoogleModel } from '../../src/llm/providers/google.ts';

describe('LLM Provider Contracts', () => {
  describe('Ollama Provider', () => {
    it('should create a model instance with default config', () => {
      const model = createOllamaModel({
        provider: 'ollama',
        model: 'llama3.2',
      });

      expect(model).toBeDefined();
      expect(typeof model).toBe('object');
      expect(model).toHaveProperty('doGenerate');
    });

    it('should create a model instance with custom baseURL', () => {
      const model = createOllamaModel({
        provider: 'ollama',
        model: 'llama3.2',
        baseURL: 'http://custom-ollama:11434',
      });

      expect(model).toBeDefined();
    });
  });

  describe('Anthropic Provider', () => {
    it('should create a model instance', () => {
      const model = createAnthropicModel({
        provider: 'anthropic',
        model: 'claude-3-5-sonnet-20241022',
        apiKey: 'test-key',
      });

      expect(model).toBeDefined();
      expect(typeof model).toBe('object');
      expect(model).toHaveProperty('doGenerate');
    });
  });

  describe('OpenAI Provider', () => {
    it('should create a model instance', () => {
      const model = createOpenAIModel({
        provider: 'openai',
        model: 'gpt-4o',
        apiKey: 'test-key',
      });

      expect(model).toBeDefined();
      expect(typeof model).toBe('object');
      expect(model).toHaveProperty('doGenerate');
    });

    it('should create a model instance with custom baseURL', () => {
      const model = createOpenAIModel({
        provider: 'openai',
        model: 'gpt-4o',
        apiKey: 'test-key',
        baseURL: 'https://custom-openai-api.com/v1',
      });

      expect(model).toBeDefined();
    });
  });

  describe('Google Provider', () => {
    it('should create a model instance', () => {
      const model = createGoogleModel({
        provider: 'google',
        model: 'gemini-2.0-flash-exp',
        apiKey: 'test-key',
      });

      expect(model).toBeDefined();
      expect(typeof model).toBe('object');
      expect(model).toHaveProperty('doGenerate');
    });
  });
});
