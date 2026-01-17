/**
 * Agent Configuration Types
 * Based on contracts/agent-config.ts
 */

import type { LanguageModel } from "ai";
import { z } from "zod";

import type { Tool } from "./tool.js";

// =============================================================================
// Basic Configuration
// =============================================================================

export const ChannelPromptsSchema = z.object({
  text: z.string().optional(),
  voice: z.string().optional(),
});

export type ChannelPrompts = z.infer<typeof ChannelPromptsSchema>;

// =============================================================================
// Kapso Configuration
// =============================================================================

export const KapsoConfigSchema = z.object({
  apiKey: z.string().min(1),
  baseUrl: z.string().url().optional(),
  webhookSecret: z.string().optional(),
  debug: z.boolean().optional(),
  retryConfig: z
    .object({
      maxRetries: z.number().int().min(0).max(10).default(3),
      backoffMs: z.number().int().min(100).max(30000).default(1000),
    })
    .optional(),
});

export type KapsoConfig = z.infer<typeof KapsoConfigSchema>;

// =============================================================================
// Memory Configuration
// =============================================================================

export const MemoryConfigSchema = z.object({
  provider: z.enum(["memory", "redis", "postgres", "upstash", "drizzle"]).default("memory"),
  config: z.record(z.string(), z.unknown()).optional(),
  contextWindow: z
    .object({
      maxTokens: z.number().int().positive().default(8000),
      strategy: z.enum(["truncate", "summarize", "sliding"]).default("truncate"),
    })
    .optional(),
  retention: z
    .object({
      conversations: z.string().default("90d"),
      checkpoints: z.string().default("7d"),
    })
    .optional(),
});

export type MemoryConfig = z.infer<typeof MemoryConfigSchema>;

// =============================================================================
// Agent Configuration
// =============================================================================

export interface AgentConfig {
  /**
   * Language model to use (from Vercel AI SDK)
   */
  model: LanguageModel;

  /**
   * System prompt for the agent
   */
  systemPrompt: string;

  /**
   * Channel-specific prompt additions
   */
  channelPrompts?: ChannelPrompts;

  /**
   * Tools available to the agent
   */
  tools?: Tool[];

  /**
   * Maximum tokens for response generation
   */
  maxTokens?: number;

  /**
   * Temperature for response generation (0-1)
   */
  temperature?: number;

  /**
   * Context window size (number of tokens)
   */
  contextWindow?: number;

  /**
   * Kapso configuration (for production WhatsApp)
   */
  kapso?: KapsoConfig;

  /**
   * Memory configuration
   */
  memory?: MemoryConfig;

  /**
   * Optional metadata
   */
  metadata?: Record<string, unknown>;
}

// =============================================================================
// Agent Interface
// =============================================================================

export interface Agent {
  readonly id: string;
  readonly config: AgentConfig;
  readonly simulator: {
    startCLI: () => Promise<void>;
    webUI: () => Response;
  };
  readonly handlers: {
    web: () => {
      fetch: (request: Request) => Promise<Response>;
    };
    nextjs: () => {
      GET: (request: Request) => Promise<Response>;
      POST: (request: Request) => Promise<Response>;
    };
  };
}
