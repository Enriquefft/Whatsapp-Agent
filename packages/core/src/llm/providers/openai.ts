/**
 * OpenAI Provider Wrapper
 * Wraps @ai-sdk/openai for Vercel AI SDK
 */

import { createOpenAI } from "@ai-sdk/openai";

import type { LanguageModel, OpenAIConfig } from "../types.js";

/**
 * Create OpenAI language model
 *
 * @param config - OpenAI configuration
 * @returns OpenAI language model instance
 *
 * @example
 * ```typescript
 * const model = createOpenAIModel({
 *   provider: "openai",
 *   model: "gpt-4-turbo",
 *   apiKey: process.env.OPENAI_API_KEY,
 * });
 * ```
 */
export function createOpenAIModel(config: OpenAIConfig): LanguageModel {
  const {
    model: modelName,
    apiKey,
    baseURL,
  } = config;

  // Create OpenAI instance (apiKey from env if not provided)
  const client = createOpenAI({
    ...(apiKey && { apiKey }),
    ...(baseURL && { baseURL }),
  });

  // In ai@6.0, model parameters (temperature, maxTokens, etc.) are passed
  // to generateText/streamText calls, not to the model factory
  return client(modelName);
}
