/**
 * Ollama Provider Wrapper
 * Wraps ollama-ai-provider for Vercel AI SDK
 */

import { createOllama } from "ollama-ai-provider-v2";

import type { LanguageModel, OllamaConfig } from "../types.js";

/**
 * Create Ollama language model
 *
 * @param config - Ollama configuration
 * @returns Ollama language model instance
 *
 * @example
 * ```typescript
 * const model = createOllamaModel({
 *   provider: "ollama",
 *   model: "llama3.2",
 *   baseURL: "http://localhost:11434",
 * });
 * ```
 */
export function createOllamaModel(config: OllamaConfig): LanguageModel {
  const { model: modelName, baseURL } = config;

  // Create Ollama instance with baseURL
  const client = createOllama({
    ...(baseURL && { baseURL }),
  });

  // In ai@6.0, model parameters (temperature, topP, etc.) are passed
  // to generateText/streamText calls, not to the model factory
  return client(modelName);
}
