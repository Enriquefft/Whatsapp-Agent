/**
 * Google Provider Wrapper
 * Wraps @ai-sdk/google for Vercel AI SDK
 */

import { createGoogleGenerativeAI } from "@ai-sdk/google";

import type { GoogleConfig, LanguageModel } from "../types.js";

/**
 * Create Google language model
 *
 * @param config - Google configuration
 * @returns Google language model instance
 *
 * @example
 * ```typescript
 * const model = createGoogleModel({
 *   provider: "google",
 *   model: "gemini-2.0-flash",
 *   apiKey: process.env.GOOGLE_API_KEY,
 * });
 * ```
 */
export function createGoogleModel(config: GoogleConfig): LanguageModel {
  const { model: modelName, apiKey } = config;

  // Create Google instance (apiKey from env if not provided)
  const client = createGoogleGenerativeAI({
    ...(apiKey && { apiKey }),
  });

  // In ai@6.0, model parameters (temperature, maxTokens, etc.) are passed
  // to generateText/streamText calls, not to the model factory
  return client(modelName);
}
