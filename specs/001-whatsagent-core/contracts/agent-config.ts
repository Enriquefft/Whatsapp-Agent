/**
 * Agent Configuration Schema
 * Contract for createWhatsAppAgent configuration
 */

import { z } from "zod";

// =============================================================================
// LLM Configuration
// =============================================================================

export const LanguageModelSchema = z.custom<import("ai").LanguageModel>(
  (val) => val !== null && typeof val === "object" && "doGenerate" in val,
  { message: "Must be a valid Vercel AI SDK LanguageModel" }
);

export const ChannelPromptsSchema = z.object({
  text: z.string().optional(),
  voice: z.string().optional(),
});

// =============================================================================
// Tool Definition
// =============================================================================

export const ToolSchema = z.object({
  name: z.string().regex(/^[a-zA-Z_][a-zA-Z0-9_]*$/, "Tool name must be alphanumeric with underscores"),
  description: z.string().min(1).max(1000),
  parameters: z.custom<z.ZodSchema>((val) => val instanceof z.ZodType),
  execute: z.function(),
  channelRestrictions: z.array(z.enum(["text", "voice"])).optional(),
  requiresConfirmation: z.boolean().optional(),
  timeout: z.number().positive().optional(),
});

export type Tool = z.infer<typeof ToolSchema>;

// =============================================================================
// Graph Orchestration
// =============================================================================

export const EdgeSchema = z.object({
  from: z.string(),
  to: z.string(),
  when: z.function().optional(),
  priority: z.number().optional(),
  label: z.string().optional(),
});

export const CheckpointerConfigSchema = z.object({
  provider: z.enum(["memory", "redis", "postgres"]),
  config: z.record(z.unknown()).optional(),
  ttl: z.string().optional(), // e.g., "7d", "24h"
});

export const OrchestrationConfigSchema = z.object({
  type: z.enum(["simple", "graph"]),
  stateSchema: z.custom<z.ZodSchema>().optional(),
  nodes: z.record(z.function()).optional(),
  edges: z.array(EdgeSchema).optional(),
  checkpointer: CheckpointerConfigSchema.optional(),
});

// =============================================================================
// Kapso Integration
// =============================================================================

export const KapsoConfigSchema = z.object({
  apiKey: z.string().min(1),
  baseUrl: z.string().url().optional(),
  webhookSecret: z.string().optional(), // For signature verification
  retryConfig: z.object({
    maxRetries: z.number().int().min(0).max(10).default(3),
    backoffMs: z.number().int().min(100).max(30000).default(1000),
  }).optional(),
});

// =============================================================================
// Voice Configuration
// =============================================================================

export const VoiceConfigSchema = z.object({
  enabled: z.boolean(),
  voiceAgentId: z.string().optional(), // Kapso voice agent ID
  onIncomingCall: z.function().optional(),
  onCallEnd: z.function().optional(),
  localConfig: z.object({
    stt: z.object({
      provider: z.enum(["whisper-local", "deepgram", "assemblyai"]),
      model: z.string().optional(),
    }).optional(),
    tts: z.object({
      provider: z.enum(["mlx-audio", "elevenlabs", "cartesia", "playht"]),
      voice: z.string().optional(),
    }).optional(),
    testInterface: z.object({
      type: z.enum(["web", "cli"]),
      port: z.number().int().min(1024).max(65535).default(7860),
    }).optional(),
  }).optional(),
});

// =============================================================================
// Memory Configuration
// =============================================================================

export const MemoryConfigSchema = z.object({
  provider: z.enum(["memory", "redis", "postgres", "upstash", "drizzle"]),
  config: z.record(z.unknown()).optional(),
  contextWindow: z.object({
    maxTokens: z.number().int().positive().default(8000),
    strategy: z.enum(["truncate", "summarize", "sliding"]).default("truncate"),
    summarizer: z.object({
      model: LanguageModelSchema.optional(),
      triggerAt: z.number().int().positive().optional(),
      keepRecent: z.number().int().positive().optional(),
    }).optional(),
  }).optional(),
  retention: z.object({
    conversations: z.string().default("90d"), // e.g., "90d", "1y"
    checkpoints: z.string().default("7d"),
  }).optional(),
});

// =============================================================================
// RAG Configuration
// =============================================================================

export const RAGConfigSchema = z.object({
  vectorStore: z.object({
    provider: z.enum(["pinecone", "chroma", "qdrant", "pgvector"]),
    config: z.record(z.unknown()),
  }),
  embedding: z.object({
    provider: z.enum(["openai", "cohere", "huggingface"]),
    model: z.string(),
  }),
  retrieval: z.object({
    topK: z.number().int().positive().default(5),
    scoreThreshold: z.number().min(0).max(1).default(0.7),
    hybrid: z.object({
      enabled: z.boolean().default(false),
      alpha: z.number().min(0).max(1).default(0.5),
    }).optional(),
    reranker: z.object({
      enabled: z.boolean().default(false),
      provider: z.enum(["cohere", "cross-encoder"]).optional(),
      topN: z.number().int().positive().optional(),
    }).optional(),
  }).optional(),
  citations: z.object({
    enabled: z.boolean().default(false),
    format: z.enum(["inline", "footnote", "append"]).default("inline"),
    includeSnippets: z.boolean().default(true),
  }).optional(),
});

// =============================================================================
// Guardrails Configuration
// =============================================================================

export const GuardrailsConfigSchema = z.object({
  input: z.object({
    maxLength: z.number().int().positive().default(2000),
    pii: z.object({
      detect: z.array(z.enum(["credit_card", "ssn", "phone", "email"])),
      action: z.enum(["block", "redact", "warn"]).default("redact"),
    }).optional(),
    promptInjection: z.object({
      enabled: z.boolean().default(true),
      action: z.enum(["block", "warn"]).default("block"),
    }).optional(),
    custom: z.array(z.object({
      name: z.string(),
      validate: z.function(),
      onFail: z.string().or(z.function()),
    })).optional(),
  }).optional(),
  output: z.object({
    maxLength: z.number().int().positive().default(1000),
    maxLengthVoice: z.number().int().positive().default(200),
    toxicity: z.object({
      enabled: z.boolean().default(true),
      threshold: z.number().min(0).max(1).default(0.7),
      action: z.enum(["block", "regenerate", "warn"]).default("regenerate"),
    }).optional(),
    topics: z.object({
      allowed: z.array(z.string()).optional(),
      blocked: z.array(z.string()).optional(),
    }).optional(),
    competitors: z.object({
      names: z.array(z.string()),
      action: z.enum(["remove", "replace", "block"]).default("remove"),
    }).optional(),
    jailbreak: z.object({
      detectRoleplay: z.boolean().default(true),
      detectOverride: z.boolean().default(true),
    }).optional(),
  }).optional(),
});

// =============================================================================
// Human Handoff Configuration
// =============================================================================

export const HandoffConfigSchema = z.object({
  enabled: z.boolean().default(false),
  triggers: z.array(z.union([
    z.object({ type: z.literal("keyword"), keywords: z.array(z.string()) }),
    z.object({ type: z.literal("sentiment"), threshold: z.number().min(-1).max(1) }),
    z.object({ type: z.literal("failures"), count: z.number().int().positive(), window: z.string() }),
    z.object({ type: z.literal("confidence"), threshold: z.number().min(0).max(1), consecutive: z.number().int().positive() }),
    z.object({ type: z.literal("custom"), check: z.function() }),
  ])),
  queue: z.object({
    provider: z.enum(["zendesk", "intercom", "freshdesk"]),
    config: z.record(z.unknown()),
    routing: z.function().optional(),
  }).optional(),
  voiceHandoff: z.object({
    enabled: z.boolean().default(false),
    transferTo: z.string().optional(),
    holdMusic: z.object({
      enabled: z.boolean().default(false),
      url: z.string().url().optional(),
    }).optional(),
  }).optional(),
});

// =============================================================================
// Observability Configuration
// =============================================================================

export const ObservabilityConfigSchema = z.object({
  logging: z.object({
    level: z.enum(["debug", "info", "warn", "error"]).default("info"),
    format: z.enum(["json", "pretty"]).default("json"),
    redact: z.array(z.string()).default(["phoneNumber", "email"]),
  }).optional(),
  tracing: z.object({
    enabled: z.boolean().default(false),
    provider: z.enum(["opentelemetry"]),
    exporter: z.object({
      type: z.enum(["otlp", "jaeger", "zipkin"]),
      endpoint: z.string().url(),
    }),
  }).optional(),
  langfuse: z.object({
    enabled: z.boolean().default(false),
    publicKey: z.string(),
    secretKey: z.string(),
    baseUrl: z.string().url().optional(),
  }).optional(),
  metrics: z.object({
    enabled: z.boolean().default(false),
    provider: z.enum(["prometheus"]),
    port: z.number().int().min(1024).max(65535).default(9090),
  }).optional(),
  drift: z.object({
    enabled: z.boolean().default(false),
    baseline: z.string(),
    metrics: z.array(z.string()),
    alertThreshold: z.number().min(0).max(1).default(0.15),
    onDrift: z.function().optional(),
  }).optional(),
});

// =============================================================================
// Cost Controls Configuration
// =============================================================================

export const CostConfigSchema = z.object({
  budget: z.object({
    daily: z.number().positive().optional(),
    monthly: z.number().positive().optional(),
    perUser: z.number().positive().optional(),
    perConversation: z.number().positive().optional(),
  }).optional(),
  tracking: z.object({
    byUser: z.boolean().default(true),
    byConversation: z.boolean().default(true),
    byChannel: z.boolean().default(true),
  }).optional(),
  fallback: z.object({
    threshold: z.number().min(0).max(1).default(0.8),
    model: LanguageModelSchema.optional(),
  }).optional(),
  caching: z.object({
    semantic: z.object({
      enabled: z.boolean().default(false),
      provider: z.enum(["redis", "memory"]).default("memory"),
      similarityThreshold: z.number().min(0).max(1).default(0.95),
      ttl: z.string().default("1h"),
    }).optional(),
  }).optional(),
  onBudgetExceeded: z.function().optional(),
});

// =============================================================================
// Multi-Tenant Configuration
// =============================================================================

export const TenantSchema = z.object({
  id: z.string(),
  name: z.string(),
  phoneNumberId: z.string(),
  systemPrompt: z.string().optional(),
  tools: z.array(ToolSchema).optional(),
  rag: RAGConfigSchema.optional(),
  limits: z.object({
    dailyBudget: z.number().positive().optional(),
    monthlyBudget: z.number().positive().optional(),
    maxConversations: z.number().int().positive().optional(),
  }).optional(),
  metadata: z.record(z.unknown()).default({}),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type Tenant = z.infer<typeof TenantSchema>;

// =============================================================================
// Main Agent Configuration
// =============================================================================

export const AgentConfigSchema = z.object({
  // Required
  model: LanguageModelSchema,
  systemPrompt: z.string().min(1),

  // Optional - LLM
  channelPrompts: ChannelPromptsSchema.optional(),
  tools: z.array(ToolSchema).default([]),

  // Optional - Orchestration
  orchestration: OrchestrationConfigSchema.optional(),

  // Optional - Integrations
  kapso: KapsoConfigSchema.optional(),
  voice: VoiceConfigSchema.optional(),
  memory: MemoryConfigSchema.optional(),
  rag: RAGConfigSchema.optional(),

  // Optional - Safety
  guardrails: GuardrailsConfigSchema.optional(),
  handoff: HandoffConfigSchema.optional(),

  // Optional - Operations
  observability: ObservabilityConfigSchema.optional(),
  costs: CostConfigSchema.optional(),

  // Optional - Multi-Tenant
  resolveTenant: z.function().optional(),
  tenantConfig: z.function().optional(),
});

export type AgentConfig = z.infer<typeof AgentConfigSchema>;

// =============================================================================
// Factory Function Signature
// =============================================================================

/**
 * Creates a WhatsApp agent from configuration
 *
 * @example
 * ```typescript
 * import { createWhatsAppAgent } from "whatsagent";
 * import { ollama } from "ollama-ai-provider";
 *
 * const agent = createWhatsAppAgent({
 *   model: ollama("llama3.2"),
 *   systemPrompt: "You are a helpful assistant.",
 * });
 *
 * await agent.simulator.chat("Hello!");
 * ```
 */
export type CreateWhatsAppAgent = (config: AgentConfig) => Agent;

export interface Agent {
  readonly id: string;
  readonly config: AgentConfig;
  readonly simulator: Simulator;
  readonly handlers: FrameworkHandlers;
}

export interface Simulator {
  chat(message: string): Promise<string>;
  sendImage(path: string): Promise<string>;
  sendLocation(location: { lat: number; lng: number }): Promise<string>;
  sendButton(buttonId: string, payload?: Record<string, unknown>): Promise<string>;
  startCLI(): Promise<void>;
  createConversation(): ConversationHandle;
}

export interface ConversationHandle {
  id: string;
  send(message: string): Promise<string>;
  getHistory(): Promise<Message[]>;
  getState(): Promise<ConversationState>;
}

export interface FrameworkHandlers {
  nextjs(): { GET: Handler; POST: Handler };
  hono(): HonoRouteHandler;
  express(): ExpressMiddleware;
  fastify(): FastifyPlugin;
  elysia(prefix: string): ElysiaPlugin;
  web(): { fetch: (req: Request) => Promise<Response> };
}

// Type placeholders for framework-specific types
type Handler = (req: Request) => Promise<Response>;
type HonoRouteHandler = unknown;
type ExpressMiddleware = unknown;
type FastifyPlugin = unknown;
type ElysiaPlugin = unknown;
type Message = unknown;
type ConversationState = unknown;
