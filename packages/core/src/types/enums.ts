/**
 * Enum Constants using as const pattern
 * Replaces loose string unions with type-safe constant arrays
 */

// =============================================================================
// Message Types
// =============================================================================

export const MESSAGE_ROLES = ["user", "assistant", "system", "tool"] as const;
export type MessageRole = (typeof MESSAGE_ROLES)[number];

export const MESSAGE_CHANNELS = ["text", "voice", "whatsapp"] as const;
export type MessageChannel = (typeof MESSAGE_CHANNELS)[number];

export const MESSAGE_STATUS = [
	"pending",
	"sent",
	"delivered",
	"read",
	"failed",
] as const;
export type MessageStatus = (typeof MESSAGE_STATUS)[number];

export const MEDIA_TYPES = [
	"image",
	"video",
	"audio",
	"document",
	"sticker",
	"location",
] as const;
export type MediaType = (typeof MEDIA_TYPES)[number];

// =============================================================================
// Conversation Types
// =============================================================================

export const CONVERSATION_CHANNELS = ["text", "voice", "whatsapp"] as const;
export type ConversationChannel = (typeof CONVERSATION_CHANNELS)[number];

export const CONVERSATION_STATUS = [
	"active",
	"waiting",
	"handed_off",
	"completed",
	"abandoned",
] as const;
export type ConversationStatus = (typeof CONVERSATION_STATUS)[number];

// =============================================================================
// Agent Configuration Types
// =============================================================================

export const LLM_PROVIDERS = [
	"ollama",
	"anthropic",
	"openai",
	"google",
] as const;
export type LLMProvider = (typeof LLM_PROVIDERS)[number];

export const MEMORY_PROVIDERS = [
	"memory",
	"redis",
	"postgres",
	"upstash",
	"drizzle",
] as const;
export type MemoryProvider = (typeof MEMORY_PROVIDERS)[number];

export const CONTEXT_WINDOW_STRATEGIES = [
	"truncate",
	"summarize",
	"sliding",
] as const;
export type ContextWindowStrategy = (typeof CONTEXT_WINDOW_STRATEGIES)[number];

export const FINISH_REASONS = [
	"stop",
	"length",
	"content-filter",
	"error",
] as const;
export type FinishReason = (typeof FINISH_REASONS)[number];

// =============================================================================
// Orchestration Types
// =============================================================================

export const NODE_STATUS = [
	"idle",
	"running",
	"completed",
	"failed",
	"cancelled",
] as const;
export type NodeStatus = (typeof NODE_STATUS)[number];

export const EDGE_PRIORITY_LEVELS = [
	"low",
	"medium",
	"high",
	"critical",
] as const;
export type EdgePriority = (typeof EDGE_PRIORITY_LEVELS)[number];

// =============================================================================
// Kapso Types
// =============================================================================

export const KAPSO_EVENT_TYPES = [
	"message_received",
	"message_sent",
	"message_delivered",
	"message_read",
	"message_failed",
	"conversation_started",
	"conversation_ended",
	"media_uploaded",
	"location_received",
] as const;
export type KapsoEventType = (typeof KAPSO_EVENT_TYPES)[number];

// =============================================================================
// Validation Types
// =============================================================================

export const VALIDATION_RESULTS = [
	"valid",
	"invalid",
	"missing_required",
	"format_error",
] as const;
export type ValidationResult = (typeof VALIDATION_RESULTS)[number];

export const ERROR_SEVERITIES = ["low", "medium", "high", "critical"] as const;
export type ErrorSeverity = (typeof ERROR_SEVERITIES)[number];

// =============================================================================
// Handoff Types
// =============================================================================

export const HANDOFF_PROVIDERS = ["zendesk", "intercom", "freshdesk"] as const;
export type HandoffProvider = (typeof HANDOFF_PROVIDERS)[number];

export const HANDOFF_TRIGGERS = [
	"keyword",
	"sentiment",
	"failures",
	"confidence",
	"custom",
] as const;
export type HandoffTriggerType = (typeof HANDOFF_TRIGGERS)[number];

// =============================================================================
// Voice Types
// =============================================================================

export const STT_PROVIDERS = [
	"whisper-local",
	"deepgram",
	"assemblyai",
] as const;
export type STTProvider = (typeof STT_PROVIDERS)[number];

export const TTS_PROVIDERS = [
	"mlx-audio",
	"elevenlabs",
	"cartesia",
	"playht",
] as const;
export type TTSProvider = (typeof TTS_PROVIDERS)[number];

export const VOICE_INTERFACE_TYPES = ["web", "cli"] as const;
export type VoiceInterfaceType = (typeof VOICE_INTERFACE_TYPES)[number];

// =============================================================================
// RAG Types
// =============================================================================

export const VECTOR_STORE_PROVIDERS = [
	"pinecone",
	"chroma",
	"qdrant",
	"pgvector",
] as const;
export type VectorStoreProvider = (typeof VECTOR_STORE_PROVIDERS)[number];

export const EMBEDDING_PROVIDERS = ["openai", "cohere", "huggingface"] as const;
export type EmbeddingProvider = (typeof EMBEDDING_PROVIDERS)[number];

export const CITATION_FORMATS = ["inline", "footnote", "append"] as const;
export type CitationFormat = (typeof CITATION_FORMATS)[number];

// =============================================================================
// Utility Functions
// =============================================================================

/**
 * Check if a value is a valid member of a const array
 */
export function isValidEnumValue<T extends readonly unknown[]>(
	value: unknown,
	enumArray: T,
): value is T[number] {
	return enumArray.includes(value as T[number]);
}

/**
 * Get all possible values for an enum type
 */
export function getEnumValues<T extends readonly unknown[]>(
	enumArray: T,
): T[number][] {
	return [...enumArray];
}

/**
 * Validate enum value with error message
 */
export function validateEnum<T extends readonly unknown[]>(
	value: unknown,
	enumArray: T,
	fieldName: string,
): T[number] {
	if (!isValidEnumValue(value, enumArray)) {
		throw new Error(
			`Invalid ${fieldName}: ${value}. Must be one of: ${enumArray.join(", ")}`,
		);
	}
	return value as T[number];
}

/**
 * Create enum validator function
 */
export function createEnumValidator<T extends readonly unknown[]>(
	enumArray: T,
	fieldName: string,
) {
	return (value: unknown): T[number] =>
		validateEnum(value, enumArray, fieldName);
}

// =============================================================================
// Type Guards
// =============================================================================

export function isMessageRole(value: unknown): value is MessageRole {
	return isValidEnumValue(value, MESSAGE_ROLES);
}

export function isMessageChannel(value: unknown): value is MessageChannel {
	return isValidEnumValue(value, MESSAGE_CHANNELS);
}

export function isLLMProvider(value: unknown): value is LLMProvider {
	return isValidEnumValue(value, LLM_PROVIDERS);
}

export function isMemoryProvider(value: unknown): value is MemoryProvider {
	return isValidEnumValue(value, MEMORY_PROVIDERS);
}

export function isKapsoEventType(value: unknown): value is KapsoEventType {
	return isValidEnumValue(value, KAPSO_EVENT_TYPES);
}
