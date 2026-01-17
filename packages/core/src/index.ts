/**
 * WhatsAgent Core Library
 * Main package exports
 */

// =============================================================================
// Agent Factory
// =============================================================================

export { createWhatsAppAgent } from "./agent/factory.js";
export { validateConfig } from "./agent/validation.js";
export { createLifecycleManager } from "./agent/lifecycle.js";
export type { LifecycleHooks, AgentState } from "./agent/lifecycle.js";
export { isDevMode, isProdMode, applyDevModeDefaults } from "./agent/config.js";
export { handleMessage } from "./agent/handlers/simple.js";
export type { HandleMessageOptions, HandleMessageResult } from "./agent/handlers/simple.js";
export { handleProductionMessage, createProductionTextHandler } from "./agent/handlers/production.js";
export type { ProductionHandleOptions, ProductionHandleResult } from "./agent/handlers/production.js";

// =============================================================================
// Types
// =============================================================================

export type { Agent, AgentConfig, KapsoConfig, MemoryConfig, ChannelPrompts } from "./types/agent.js";
export type { Message, Media } from "./types/message.js";
export type { Conversation } from "./types/conversation.js";
export type { ConversationState, StateReducer } from "./types/state.js";
export type { Checkpoint } from "./types/checkpoint.js";
export type { Tool, ToolContext, ToolResult, ToolDefinition } from "./types/tool.js";

export { defineTool } from "./types/tool.js";
export { createUserMessage, createAssistantMessage, createToolMessage } from "./types/message.js";
export { createConversation } from "./types/conversation.js";
export { createConversationState, defaultStateReducer, deepMergeStateReducer } from "./types/state.js";
export { createCheckpoint } from "./types/checkpoint.js";

// =============================================================================
// LLM Providers
// =============================================================================

export { createModel, createModelFromProvider } from "./llm/factory.js";
export type {
  LanguageModel,
  LLMProvider,
  ProviderConfig,
  OllamaConfig,
  AnthropicConfig,
  OpenAIConfig,
  GoogleConfig,
  TokenUsage,
  LLMResponse,
  StreamChunk,
} from "./llm/types.js";

// =============================================================================
// Memory
// =============================================================================

export { createMemoryProvider, createInMemoryProvider } from "./memory/index.js";
export type { MemoryProvider } from "./memory/interface.js";

// =============================================================================
// Observability
// =============================================================================

export { createLogger } from "./observability/logger.js";
export type { Logger, LogLevel, LogContext, LoggerOptions } from "./observability/logger.js";

// =============================================================================
// Simulators
// =============================================================================

export { startCLISimulator } from "./simulator/cli.js";
export { startWebSimulator, createWebSimulator } from "./simulator/server.js";
export type { WebSimulatorOptions } from "./simulator/server.js";

// =============================================================================
// Tools
// =============================================================================

export { createToolRegistry, createToolExecutor, buildToolContext } from "./tools/index.js";
export type { ToolRegistry, ToolExecutor, ExecuteOptions } from "./tools/index.js";

// =============================================================================
// Schemas
// =============================================================================

export {
  MessageSchema,
  MediaSchema,
  ConversationSchema,
  ConversationStateSchema,
  CheckpointSchema,
  ToolSchema,
  ToolResultSchema,
} from "./types/index.js";

// =============================================================================
// Kapso (Production WhatsApp Integration)
// =============================================================================

// Webhook handling
export {
  createWebhookHandler,
  createWebhookValidator,
  createWebhookParser,
  createWebhookRouter,
  verifySignature,
  validateWebhook,
  extractEvents,
  extractMessageEvents,
  extractStatusUpdates,
  extractCallEvents,
  WebhookError,
  WebhookErrorType,
} from "./kapso/index.js";

export type {
  WebhookEvent,
  ParsedTextMessage,
  ParsedMediaMessage,
  ParsedLocationMessage,
  ParsedInteractiveMessage,
  ParsedCallEvent,
  ParsedStatusUpdate,
  ParsedWebhookEvent,
  WebhookConfig,
  WebhookHandlerConfig,
  EventHandlers,
  TextMessageHandler,
  MediaMessageHandler,
  LocationMessageHandler,
  InteractiveMessageHandler,
  CallEventHandler,
  StatusUpdateHandler,
} from "./kapso/index.js";

// API Client
export {
  createKapsoClient,
  KapsoApiClient,
  KapsoApiError,
} from "./kapso/index.js";

export type {
  KapsoApiConfig,
  TextMessage,
  ImageMessage,
  VideoMessage,
  AudioMessage,
  DocumentMessage,
  LocationMessage,
  InteractiveButtonsMessage,
  InteractiveListMessage,
  OutgoingMessage,
  SendMessageResponse,
  MediaUploadOptions,
  MediaUploadResponse,
} from "./kapso/index.js";

// Integration
export {
  createKapsoIntegration,
  FrameworkHandlers,
} from "./kapso/index.js";

export type {
  KapsoIntegrationConfig,
  KapsoIntegration,
} from "./kapso/index.js";

// =============================================================================
// Graph Orchestration
// =============================================================================

// Core orchestration
export * from "./orchestration/index.js";

// Graph agent integration
export {
  type OrchestrationConfig,
  type GraphAgentConfig,
  type GraphExecutionInterface,
  type GraphAgent,
  type GraphEventType,
  type GraphEvent,
  type GraphEventHandler,
  isGraphMode,
  getGraphConfig,
  getCheckpointerConfig,
  getOrCreateCheckpointer,
  getStateReducer,
  createGraphExecutionInterface,
  withGraphOrchestration,
  createGraphConfig,
  createSimpleOrchestrationConfig,
  hasGraphCapabilities,
  assertGraphCapabilities,
  createEventEmittingGraphInterface,
} from "./agent/graph-integration.js";

// =============================================================================
// Flow Builder
// =============================================================================

export {
  FlowBuilder,
  createFlow,
  defineFlow,
  createLinearFlow,
  createBranchingFlow,
  createLoopFlow,
  composeFlows,
  type FlowDefinition,
  type FlowNodeDefinition,
  type FlowEdgeDefinition,
  type NodeFunction,
} from "./flows/index.js";
