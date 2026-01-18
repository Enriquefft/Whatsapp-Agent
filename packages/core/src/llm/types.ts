/**
 * LLM Provider Types
 * Abstraction layer over Vercel AI SDK for LLM providers
 */

import type { LanguageModel as VercelLanguageModel } from "ai";
import { z } from "zod";

// =============================================================================
// Core LLM Types
// =============================================================================

/**
 * LLM Provider identifier
 */
export type LLMProvider = "ollama" | "anthropic" | "openai" | "google";

/**
 * Language Model interface - wraps Vercel AI SDK LanguageModel
 */
export type LanguageModel = VercelLanguageModel;

// =============================================================================
// Provider Configuration
// =============================================================================

export const OllamaConfigSchema = z.object({
	baseURL: z.string().url().optional().default("http://localhost:11434"),
	model: z.string(),
	provider: z.literal("ollama"),
	seed: z.number().int().optional(),
	temperature: z.number().min(0).max(2).optional(),
	topK: z.number().int().positive().optional(),
	topP: z.number().min(0).max(1).optional(),
});

export const AnthropicConfigSchema = z.object({
	apiKey: z.string().optional(),
	maxTokens: z.number().int().positive().optional(),
	model: z.string(),
	provider: z.literal("anthropic"),
	temperature: z.number().min(0).max(1).optional(),
	topK: z.number().int().positive().optional(),
	topP: z.number().min(0).max(1).optional(),
});

export const OpenAIConfigSchema = z.object({
	apiKey: z.string().optional(),
	baseURL: z.string().url().optional(),
	frequencyPenalty: z.number().min(-2).max(2).optional(),
	maxTokens: z.number().int().positive().optional(),
	model: z.string(),
	presencePenalty: z.number().min(-2).max(2).optional(),
	provider: z.literal("openai"),
	seed: z.number().int().optional(),
	temperature: z.number().min(0).max(2).optional(),
	topP: z.number().min(0).max(1).optional(),
});

export const GoogleConfigSchema = z.object({
	apiKey: z.string().optional(),
	maxTokens: z.number().int().positive().optional(),
	model: z.string(),
	provider: z.literal("google"),
	temperature: z.number().min(0).max(2).optional(),
	topK: z.number().int().positive().optional(),
	topP: z.number().min(0).max(1).optional(),
});

export const ProviderConfigSchema = z.discriminatedUnion("provider", [
	OllamaConfigSchema,
	AnthropicConfigSchema,
	OpenAIConfigSchema,
	GoogleConfigSchema,
]);

export type OllamaConfig = z.infer<typeof OllamaConfigSchema>;
export type AnthropicConfig = z.infer<typeof AnthropicConfigSchema>;
export type OpenAIConfig = z.infer<typeof OpenAIConfigSchema>;
export type GoogleConfig = z.infer<typeof GoogleConfigSchema>;
export type ProviderConfig = z.infer<typeof ProviderConfigSchema>;

// =============================================================================
// Token Usage
// =============================================================================

export const TokenUsageSchema = z.object({
	completion: z.number().int().nonnegative(),
	prompt: z.number().int().nonnegative(),
	total: z.number().int().nonnegative(),
});

export type TokenUsage = z.infer<typeof TokenUsageSchema>;

// =============================================================================
// LLM Response
// =============================================================================

export const LLMResponseSchema = z.object({
	finishReason: z
		.enum(["stop", "length", "content-filter", "error"])
		.optional(),
	text: z.string(),
	toolCalls: z
		.array(
			z.object({
				arguments: z.record(z.string(), z.unknown()),
				id: z.string(),
				name: z.string(),
			}),
		)
		.optional(),
	usage: TokenUsageSchema.optional(),
});

export type LLMResponse = z.infer<typeof LLMResponseSchema>;

// =============================================================================
// Streaming
// =============================================================================

export interface StreamChunk {
	text: string;
	finished: boolean;
	usage?: TokenUsage;
}

// =============================================================================
// Helper Types
// =============================================================================

/**
 * Extract model name from config
 */
export type ModelName<T extends ProviderConfig> = T["model"];

/**
 * Extract provider name from config
 */
export type ProviderName<T extends ProviderConfig> = T["provider"];
