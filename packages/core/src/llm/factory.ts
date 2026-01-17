/**
 * LLM Factory
 * Creates language model instances from configuration
 * Wraps Vercel AI SDK providers
 */

import type { LanguageModel, ProviderConfig } from "./types.js";
import { ProviderConfigSchema } from "./types.js";

/**
 * Create a language model from configuration
 *
 * @param config - Provider configuration
 * @returns Language model instance
 *
 * @example
 * ```typescript
 * import { createModel } from "whatsagent";
 *
 * // Ollama (local development)
 * const model = createModel({
 *   provider: "ollama",
 *   model: "llama3.2",
 * });
 *
 * // Anthropic (production)
 * const model = createModel({
 *   provider: "anthropic",
 *   model: "claude-sonnet-4-20250514",
 *   apiKey: process.env.ANTHROPIC_API_KEY,
 * });
 * ```
 */
export async function createModel(config: ProviderConfig): Promise<LanguageModel> {
  // Validate configuration
  const validated = ProviderConfigSchema.parse(config);

  // Import and create provider based on type
  switch (validated.provider) {
    case "ollama": {
      const { createOllamaModel } = await import("./providers/ollama.js");
      return createOllamaModel(validated);
    }
    case "anthropic": {
      const { createAnthropicModel } = await import("./providers/anthropic.js");
      return createAnthropicModel(validated);
    }
    case "openai": {
      const { createOpenAIModel } = await import("./providers/openai.js");
      return createOpenAIModel(validated);
    }
    case "google": {
      const { createGoogleModel } = await import("./providers/google.js");
      return createGoogleModel(validated);
    }
    default: {
      const _exhaustive: never = validated;
      throw new Error(`Unknown provider: ${_exhaustive}`);
    }
  }
}

/**
 * Create a language model from a direct provider instance
 * Allows using pre-configured Vercel AI SDK models
 *
 * @param model - Vercel AI SDK LanguageModel instance
 * @returns The same model (for compatibility)
 *
 * @example
 * ```typescript
 * import { ollama } from "ollama-ai-provider";
 * import { createModelFromProvider } from "whatsagent";
 *
 * const model = createModelFromProvider(ollama("llama3.2"));
 * ```
 */
export function createModelFromProvider(model: LanguageModel): LanguageModel {
  return model;
}
