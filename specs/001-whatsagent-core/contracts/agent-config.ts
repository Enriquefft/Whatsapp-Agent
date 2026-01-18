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
	{ message: "Must be a valid Vercel AI SDK LanguageModel" },
);

export const ChannelPromptsSchema = z.object({
	text: z.string().optional(),
	voice: z.string().optional(),
});

// =============================================================================
// Tool Definition
// =============================================================================

export const ToolSchema = z.object({
	channelRestrictions: z.array(z.enum(["text", "voice"])).optional(),
	description: z.string().min(1).max(1000),
	execute: z.function(),
	name: z
		.string()
		.regex(
			/^[a-zA-Z_][a-zA-Z0-9_]*$/,
			"Tool name must be alphanumeric with underscores",
		),
	parameters: z.custom<z.ZodSchema>((val) => val instanceof z.ZodType),
	requiresConfirmation: z.boolean().optional(),
	timeout: z.number().positive().optional(),
});

export type Tool = z.infer<typeof ToolSchema>;

// =============================================================================
// Graph Orchestration
// =============================================================================

export const EdgeSchema = z.object({
	from: z.string(),
	label: z.string().optional(),
	priority: z.number().optional(),
	to: z.string(),
	when: z.function().optional(),
});

export const CheckpointerConfigSchema = z.object({
	config: z.record(z.unknown()).optional(),
	provider: z.enum(["memory", "redis", "postgres"]),
	ttl: z.string().optional(), // e.g., "7d", "24h"
});

export const OrchestrationConfigSchema = z.object({
	checkpointer: CheckpointerConfigSchema.optional(),
	edges: z.array(EdgeSchema).optional(),
	nodes: z.record(z.function()).optional(),
	stateSchema: z.custom<z.ZodSchema>().optional(),
	type: z.enum(["simple", "graph"]),
});

// =============================================================================
// Kapso Integration
// =============================================================================

export const KapsoConfigSchema = z.object({
	apiKey: z.string().min(1),
	baseUrl: z.string().url().optional(),
	retryConfig: z
		.object({
			backoffMs: z.number().int().min(100).max(30000).default(1000),
			maxRetries: z.number().int().min(0).max(10).default(3),
		})
		.optional(),
	webhookSecret: z.string().optional(), // For signature verification
});

// =============================================================================
// Voice Configuration
// =============================================================================

export const VoiceConfigSchema = z.object({
	enabled: z.boolean(),
	localConfig: z
		.object({
			stt: z
				.object({
					model: z.string().optional(),
					provider: z.enum(["whisper-local", "deepgram", "assemblyai"]),
				})
				.optional(),
			testInterface: z
				.object({
					port: z.number().int().min(1024).max(65535).default(7860),
					type: z.enum(["web", "cli"]),
				})
				.optional(),
			tts: z
				.object({
					provider: z.enum(["mlx-audio", "elevenlabs", "cartesia", "playht"]),
					voice: z.string().optional(),
				})
				.optional(),
		})
		.optional(),
	onCallEnd: z.function().optional(),
	onIncomingCall: z.function().optional(),
	voiceAgentId: z.string().optional(), // Kapso voice agent ID
});

// =============================================================================
// Memory Configuration
// =============================================================================

export const MemoryConfigSchema = z.object({
	config: z.record(z.unknown()).optional(),
	contextWindow: z
		.object({
			maxTokens: z.number().int().positive().default(8000),
			strategy: z
				.enum(["truncate", "summarize", "sliding"])
				.default("truncate"),
			summarizer: z
				.object({
					keepRecent: z.number().int().positive().optional(),
					model: LanguageModelSchema.optional(),
					triggerAt: z.number().int().positive().optional(),
				})
				.optional(),
		})
		.optional(),
	provider: z.enum(["memory", "redis", "postgres", "upstash", "drizzle"]),
	retention: z
		.object({
			checkpoints: z.string().default("7d"),
			conversations: z.string().default("90d"), // e.g., "90d", "1y"
		})
		.optional(),
});

// =============================================================================
// RAG Configuration
// =============================================================================

export const RAGConfigSchema = z.object({
	citations: z
		.object({
			enabled: z.boolean().default(false),
			format: z.enum(["inline", "footnote", "append"]).default("inline"),
			includeSnippets: z.boolean().default(true),
		})
		.optional(),
	embedding: z.object({
		model: z.string(),
		provider: z.enum(["openai", "cohere", "huggingface"]),
	}),
	retrieval: z
		.object({
			hybrid: z
				.object({
					alpha: z.number().min(0).max(1).default(0.5),
					enabled: z.boolean().default(false),
				})
				.optional(),
			reranker: z
				.object({
					enabled: z.boolean().default(false),
					provider: z.enum(["cohere", "cross-encoder"]).optional(),
					topN: z.number().int().positive().optional(),
				})
				.optional(),
			scoreThreshold: z.number().min(0).max(1).default(0.7),
			topK: z.number().int().positive().default(5),
		})
		.optional(),
	vectorStore: z.object({
		config: z.record(z.unknown()),
		provider: z.enum(["pinecone", "chroma", "qdrant", "pgvector"]),
	}),
});

// =============================================================================
// Guardrails Configuration
// =============================================================================

export const GuardrailsConfigSchema = z.object({
	input: z
		.object({
			custom: z
				.array(
					z.object({
						name: z.string(),
						onFail: z.string().or(z.function()),
						validate: z.function(),
					}),
				)
				.optional(),
			maxLength: z.number().int().positive().default(2000),
			pii: z
				.object({
					action: z.enum(["block", "redact", "warn"]).default("redact"),
					detect: z.array(z.enum(["credit_card", "ssn", "phone", "email"])),
				})
				.optional(),
			promptInjection: z
				.object({
					action: z.enum(["block", "warn"]).default("block"),
					enabled: z.boolean().default(true),
				})
				.optional(),
		})
		.optional(),
	output: z
		.object({
			competitors: z
				.object({
					action: z.enum(["remove", "replace", "block"]).default("remove"),
					names: z.array(z.string()),
				})
				.optional(),
			jailbreak: z
				.object({
					detectOverride: z.boolean().default(true),
					detectRoleplay: z.boolean().default(true),
				})
				.optional(),
			maxLength: z.number().int().positive().default(1000),
			maxLengthVoice: z.number().int().positive().default(200),
			topics: z
				.object({
					allowed: z.array(z.string()).optional(),
					blocked: z.array(z.string()).optional(),
				})
				.optional(),
			toxicity: z
				.object({
					action: z.enum(["block", "regenerate", "warn"]).default("regenerate"),
					enabled: z.boolean().default(true),
					threshold: z.number().min(0).max(1).default(0.7),
				})
				.optional(),
		})
		.optional(),
});

// =============================================================================
// Human Handoff Configuration
// =============================================================================

export const HandoffConfigSchema = z.object({
	enabled: z.boolean().default(false),
	queue: z
		.object({
			config: z.record(z.unknown()),
			provider: z.enum(["zendesk", "intercom", "freshdesk"]),
			routing: z.function().optional(),
		})
		.optional(),
	triggers: z.array(
		z.union([
			z.object({ keywords: z.array(z.string()), type: z.literal("keyword") }),
			z.object({
				threshold: z.number().min(-1).max(1),
				type: z.literal("sentiment"),
			}),
			z.object({
				count: z.number().int().positive(),
				type: z.literal("failures"),
				window: z.string(),
			}),
			z.object({
				consecutive: z.number().int().positive(),
				threshold: z.number().min(0).max(1),
				type: z.literal("confidence"),
			}),
			z.object({ check: z.function(), type: z.literal("custom") }),
		]),
	),
	voiceHandoff: z
		.object({
			enabled: z.boolean().default(false),
			holdMusic: z
				.object({
					enabled: z.boolean().default(false),
					url: z.string().url().optional(),
				})
				.optional(),
			transferTo: z.string().optional(),
		})
		.optional(),
});

// =============================================================================
// Observability Configuration
// =============================================================================

export const ObservabilityConfigSchema = z.object({
	drift: z
		.object({
			alertThreshold: z.number().min(0).max(1).default(0.15),
			baseline: z.string(),
			enabled: z.boolean().default(false),
			metrics: z.array(z.string()),
			onDrift: z.function().optional(),
		})
		.optional(),
	langfuse: z
		.object({
			baseUrl: z.string().url().optional(),
			enabled: z.boolean().default(false),
			publicKey: z.string(),
			secretKey: z.string(),
		})
		.optional(),
	logging: z
		.object({
			format: z.enum(["json", "pretty"]).default("json"),
			level: z.enum(["debug", "info", "warn", "error"]).default("info"),
			redact: z.array(z.string()).default(["phoneNumber", "email"]),
		})
		.optional(),
	metrics: z
		.object({
			enabled: z.boolean().default(false),
			port: z.number().int().min(1024).max(65535).default(9090),
			provider: z.enum(["prometheus"]),
		})
		.optional(),
	tracing: z
		.object({
			enabled: z.boolean().default(false),
			exporter: z.object({
				endpoint: z.string().url(),
				type: z.enum(["otlp", "jaeger", "zipkin"]),
			}),
			provider: z.enum(["opentelemetry"]),
		})
		.optional(),
});

// =============================================================================
// Cost Controls Configuration
// =============================================================================

export const CostConfigSchema = z.object({
	budget: z
		.object({
			daily: z.number().positive().optional(),
			monthly: z.number().positive().optional(),
			perConversation: z.number().positive().optional(),
			perUser: z.number().positive().optional(),
		})
		.optional(),
	caching: z
		.object({
			semantic: z
				.object({
					enabled: z.boolean().default(false),
					provider: z.enum(["redis", "memory"]).default("memory"),
					similarityThreshold: z.number().min(0).max(1).default(0.95),
					ttl: z.string().default("1h"),
				})
				.optional(),
		})
		.optional(),
	fallback: z
		.object({
			model: LanguageModelSchema.optional(),
			threshold: z.number().min(0).max(1).default(0.8),
		})
		.optional(),
	onBudgetExceeded: z.function().optional(),
	tracking: z
		.object({
			byChannel: z.boolean().default(true),
			byConversation: z.boolean().default(true),
			byUser: z.boolean().default(true),
		})
		.optional(),
});

// =============================================================================
// Multi-Tenant Configuration
// =============================================================================

export const TenantSchema = z.object({
	createdAt: z.date(),
	id: z.string(),
	limits: z
		.object({
			dailyBudget: z.number().positive().optional(),
			maxConversations: z.number().int().positive().optional(),
			monthlyBudget: z.number().positive().optional(),
		})
		.optional(),
	metadata: z.record(z.unknown()).default({}),
	name: z.string(),
	phoneNumberId: z.string(),
	rag: RAGConfigSchema.optional(),
	systemPrompt: z.string().optional(),
	tools: z.array(ToolSchema).optional(),
	updatedAt: z.date(),
});

export type Tenant = z.infer<typeof TenantSchema>;

// =============================================================================
// Main Agent Configuration
// =============================================================================

export const AgentConfigSchema = z.object({
	// Optional - LLM
	channelPrompts: ChannelPromptsSchema.optional(),
	costs: CostConfigSchema.optional(),

	// Optional - Safety
	guardrails: GuardrailsConfigSchema.optional(),
	handoff: HandoffConfigSchema.optional(),

	// Optional - Integrations
	kapso: KapsoConfigSchema.optional(),
	memory: MemoryConfigSchema.optional(),
	// Required
	model: LanguageModelSchema,

	// Optional - Operations
	observability: ObservabilityConfigSchema.optional(),

	// Optional - Orchestration
	orchestration: OrchestrationConfigSchema.optional(),
	rag: RAGConfigSchema.optional(),

	// Optional - Multi-Tenant
	resolveTenant: z.function().optional(),
	systemPrompt: z.string().min(1),
	tenantConfig: z.function().optional(),
	tools: z.array(ToolSchema).default([]),
	voice: VoiceConfigSchema.optional(),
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
	sendButton(
		buttonId: string,
		payload?: Record<string, unknown>,
	): Promise<string>;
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
