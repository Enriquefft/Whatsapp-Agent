/**
 * Anthropic Provider Wrapper
 * Wraps @ai-sdk/anthropic for Vercel AI SDK
 */

import { createAnthropic } from "@ai-sdk/anthropic";

import type { AnthropicConfig, LanguageModel } from "../types.js";

/**
 * Create Anthropic language model
 *
 * @param config - Anthropic configuration
 * @returns Anthropic language model instance
 *
 * @example
 * ```typescript
 * const model = createAnthropicModel({
 *   provider: "anthropic",
 *   model: "claude-sonnet-4-20250514",
 *   apiKey: process.env.ANTHROPIC_API_KEY,
 * });
 * ```
 */
export function createAnthropicModel(config: AnthropicConfig): LanguageModel {
  const { model: modelName, apiKey } = config;

  // Create Anthropic instance (apiKey from env if not provided)
  const client = createAnthropic({
    ...(apiKey && { apiKey }),
  });

  // In ai@6.0, model parameters (temperature, maxTokens, etc.) are passed
  // to generateText/streamText calls, not to the model factory
  return client(modelName);
}
