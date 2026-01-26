/**
 * WhatsAgent Core Library
 * Main package exports
 */

// =============================================================================
// Agent Factory
// =============================================================================

export { applyDevModeDefaults, isDevMode, isProdMode } from "./agent/config.js";
export { createWhatsAppAgent } from "./agent/factory.js";
export type {
	ProductionHandleOptions,
	ProductionHandleResult,
} from "./agent/handlers/production.js";
export {
	createProductionTextHandler,
	handleProductionMessage,
} from "./agent/handlers/production.js";
export type {
	HandleMessageOptions,
	HandleMessageResult,
} from "./agent/handlers/simple.js";
export { handleMessage } from "./agent/handlers/simple.js";
export type { AgentState, LifecycleHooks } from "./agent/lifecycle.js";
export { createLifecycleManager } from "./agent/lifecycle.js";
export { validateConfig } from "./agent/validation.js";

// =============================================================================
// Configuration
// =============================================================================

export type {
	BotConfiguration,
	KeywordConfig,
	LoadConfigurationOptions,
	PromptConfig,
	RecommendationConfig,
	ThresholdConfig,
	YAMLParser,
} from "./config/index.js";
export {
	BotConfigurationSchema,
	KeywordConfigSchema,
	loadConfiguration,
	loadConfigurationSync,
	PromptConfigSchema,
	RecommendationConfigSchema,
	SimpleYAMLParser,
	ThresholdConfigSchema,
} from "./config/index.js";

// =============================================================================
// Types
// =============================================================================

export type {
	Agent,
	AgentConfig,
	ChannelPrompts,
	KapsoConfig,
	MemoryConfig,
} from "./types/agent.js";
export type { Checkpoint } from "./types/checkpoint.js";
export { createCheckpoint } from "./types/checkpoint.js";
export type { Conversation } from "./types/conversation.js";
export { createConversation } from "./types/conversation.js";
export type { Media, Message } from "./types/message.js";
export {
	createAssistantMessage,
	createToolMessage,
	createUserMessage,
} from "./types/message.js";
export type { ConversationState, StateReducer } from "./types/state.js";
export {
	createConversationState,
	deepMergeStateReducer,
	defaultStateReducer,
} from "./types/state.js";
export type {
	Tool,
	ToolContext,
	ToolDefinition,
	ToolResult,
} from "./types/tool.js";
export { defineTool } from "./types/tool.js";

// =============================================================================
// LLM Providers
// =============================================================================

export { createModel, createModelFromProvider } from "./llm/factory.js";
export type {
	AnthropicConfig,
	GoogleConfig,
	LanguageModel,
	LLMProvider,
	LLMResponse,
	OllamaConfig,
	OpenAIConfig,
	ProviderConfig,
	StreamChunk,
	TokenUsage,
} from "./llm/types.js";

// =============================================================================
// Memory
// =============================================================================

export {
	createInMemoryProvider,
	createMemoryProvider,
} from "./memory/index.js";
export type { MemoryProvider } from "./memory/interface.js";

// =============================================================================
// Observability
// =============================================================================

export type {
	LogContext,
	Logger,
	LoggerOptions,
	LogLevel,
} from "./observability/logger.js";
export { createLogger } from "./observability/logger.js";

// Analytics
export type {
	AnalyticsEvent,
	AnalyticsTracker,
	AnalyticsTrackerConfig,
	FlowRoutedEvent,
	IntentDetectedEvent,
	PostgreSQLAnalyticsConfig,
	PostgreSQLConnection,
	SQLiteAnalyticsConfig,
	SQLiteConnection,
	SQLiteStatement,
	ToolSelectedEvent,
} from "./observability/analytics.js";
export {
	ConsoleAnalyticsTracker,
	createAnalyticsTracker,
	PostgreSQLAnalyticsTracker,
	SQLiteAnalyticsTracker,
} from "./observability/analytics.js";

// =============================================================================
// Simulators
// =============================================================================

export { startCLISimulator } from "./simulator/cli.js";
export type { WebSimulatorOptions } from "./simulator/server.js";
export { createWebSimulator, startWebSimulator } from "./simulator/server.js";

// =============================================================================
// Tools
// =============================================================================

export type {
	ExecuteOptions,
	ToolExecutor,
	ToolRegistry,
} from "./tools/index.js";
export {
	buildToolContext,
	createToolExecutor,
	createToolRegistry,
} from "./tools/index.js";
export type { ProvenanceMetadata } from "./tools/provenance.js";
// Parameter Provenance
export {
	allowInference,
	extractFromContext,
	requireUserInput,
} from "./tools/provenance.js";

// Tool Router (Phase 3: Context-Aware Tool Filtering)
export type {
	ToolRouter,
	ToolRouterConfig,
	RouterContext,
	ToolAnalytics,
} from "./tools/router.js";
export { createToolRouter } from "./tools/router.js";

// =============================================================================
// Schemas
// =============================================================================

export {
	CheckpointSchema,
	ConversationSchema,
	ConversationStateSchema,
	MediaSchema,
	MessageSchema,
	ToolResultSchema,
	ToolSchema,
} from "./types/index.js";

// =============================================================================
// Kapso (Production WhatsApp Integration)
// =============================================================================

export type {
	AudioMessage,
	CallEventHandler,
	DocumentMessage,
	EventHandlers,
	ImageMessage,
	InteractiveButtonsMessage,
	InteractiveListMessage,
	InteractiveMessageHandler,
	KapsoApiConfig,
	KapsoIntegration,
	KapsoIntegrationConfig,
	LocationMessage,
	LocationMessageHandler,
	MediaMessageHandler,
	MediaUploadOptions,
	MediaUploadResponse,
	MessageStatusInfo,
	MessageStatusTracker,
	OutgoingMessage,
	ParsedCallEvent,
	ParsedInteractiveMessage,
	ParsedLocationMessage,
	ParsedMediaMessage,
	ParsedStatusUpdate,
	ParsedTextMessage,
	ParsedWebhookEvent,
	SendMessageResponse,
	StatusUpdateHandler,
	TextMessage,
	TextMessageHandler,
	VideoMessage,
	WebhookConfig,
	WebhookEvent,
	WebhookHandlerConfig,
} from "./kapso/index.js";
// Webhook handling
// API Client
// Integration
export {
	createKapsoClient,
	createKapsoIntegration,
	createWebhookHandler,
	createWebhookParser,
	createWebhookRouter,
	createWebhookValidator,
	extractCallEvents,
	extractEvents,
	extractMessageEvents,
	extractStatusUpdates,
	FrameworkHandlers,
	InMemoryStatusTracker,
	KapsoApiClient,
	KapsoApiError,
	validateWebhook,
	verifySignature,
	WebhookError,
	WebhookErrorType,
} from "./kapso/index.js";

// =============================================================================
// Graph Orchestration
// =============================================================================

// Graph agent integration
export {
	assertGraphCapabilities,
	createEventEmittingGraphInterface,
	createGraphConfig,
	createGraphExecutionInterface,
	createSimpleOrchestrationConfig,
	type GraphAgent,
	type GraphAgentConfig,
	type GraphEvent,
	type GraphEventHandler,
	type GraphEventType,
	type GraphExecutionInterface,
	getCheckpointerConfig,
	getGraphConfig,
	getOrCreateCheckpointer,
	getStateReducer,
	hasGraphCapabilities,
	isGraphMode,
	type OrchestrationConfig,
	withGraphOrchestration,
} from "./agent/graph-integration.js";
// Core orchestration
export * from "./orchestration/index.js";

// =============================================================================
// Flow Builder
// =============================================================================

export {
	composeFlows,
	createBranchingFlow,
	createFlow,
	createLinearFlow,
	createLoopFlow,
	defineFlow,
	FlowBuilder,
	type FlowDefinition,
	type FlowEdgeDefinition,
	type FlowNodeDefinition,
	type NodeFunction,
} from "./flows/index.js";
