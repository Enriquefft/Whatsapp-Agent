/**
 * Specific Typed Metadata Interfaces
 * Replaces loose Record<string, unknown> with proper typing
 */

// =============================================================================
// Agent Metadata
// =============================================================================

/**
 * Agent configuration metadata
 */
export interface AgentMetadata {
	/** Agent version */
	version?: string;
	/** Deployment environment */
	environment?: "development" | "production" | "staging";
	/** Feature flags */
	features?: readonly string[];
	/** Custom tags */
	tags?: readonly string[];
	/** Build timestamp */
	buildTime?: string;
	/** Git commit hash */
	gitCommit?: string;
}

// =============================================================================
// Conversation Metadata
// =============================================================================

/**
 * Conversation metadata
 */
export interface ConversationMetadata {
	/** Conversation source */
	source?: "web" | "whatsapp" | "api";
	/** User agent */
	userAgent?: string;
	/** Geographic location */
	location?: {
		country?: string;
		city?: string;
		timezone?: string;
	};
	/** Session information */
	session?: {
		id?: string;
		duration?: number;
		pageViews?: number;
	};
	/** Custom flags */
	flags?: {
		premium?: boolean;
		returning?: boolean;
		vip?: boolean;
	};
}

// =============================================================================
// Message Metadata
// =============================================================================

/**
 * Message metadata
 */
export interface MessageMetadata {
	/** Message source */
	source?: "user" | "agent" | "system" | "tool";
	/** Processing information */
	processing?: {
		latency?: number;
		retryCount?: number;
		queuedAt?: Date;
	};
	/** Content analysis */
	analysis?: {
		sentiment?: "positive" | "negative" | "neutral";
		intent?: string;
		entities?: ReadonlyArray<{
			type: string;
			value: string;
			confidence: number;
		}>;
		language?: string;
	};
	/** Debug information */
	debug?: {
		node?: string;
		edge?: string;
		executionPath?: readonly string[];
	};
	/** Allow additional custom metadata */
	[key: string]: unknown;
}

// =============================================================================
// Tool Metadata
// =============================================================================

/**
 * Tool execution metadata
 */
export interface ToolMetadata {
	/** Tool execution statistics */
	usage?: {
		count?: number;
		averageLatency?: number;
		successRate?: number;
		errorRate?: number;
	};
	/** Tool configuration */
	config?: {
		timeout?: number;
		retryPolicy?: {
			maxAttempts: number;
			backoffMs: number;
		};
		permissions?: readonly string[];
	};
	/** Tool classification */
	category?: "utility" | "integration" | "analysis" | "generation";
	/** Safety settings */
	safety?: {
		requireConfirmation?: boolean;
		maxRequestsPerMinute?: number;
		allowedUsers?: readonly string[];
	};
}

// =============================================================================
// State Metadata
// =============================================================================

/**
 * State data metadata
 */
export interface StateMetadata {
	/** State lifecycle information */
	lifecycle?: {
		createdAt?: Date;
		updatedAt?: Date;
		expiresAt?: Date;
		version?: number;
	};
	/** Execution context */
	execution?: {
		nodeId?: string;
		attemptCount?: number;
		lastError?: string;
		duration?: number;
	};
	/** Checkpoint information */
	checkpoint?: {
		id?: string;
		savedAt?: Date;
		restored?: boolean;
	};
}

// =============================================================================
// Checkpoint Metadata
// =============================================================================

/**
 * Checkpoint metadata
 */
export interface CheckpointMetadata {
	/** Checkpoint type classification */
	type?: "manual" | "automatic" | "error" | "milestone";
	/** Size information */
	size?: {
		bytes?: number;
		compressed?: boolean;
		entries?: number;
	};
	/** Retention information */
	retention?: {
		ttl?: number;
		policy?: "lru" | "fifo" | "custom";
	};
	/** Backup information */
	backup?: {
		enabled?: boolean;
		location?: string;
		frequency?: string;
	};
}

// =============================================================================
// Node Metadata
// =============================================================================

/**
 * Graph node metadata
 */
export interface NodeMetadata {
	/** Node classification */
	type?: "input" | "processing" | "decision" | "output" | "error_handler";
	/** Performance metrics */
	performance?: {
		averageExecutionTime?: number;
		minExecutionTime?: number;
		maxExecutionTime?: number;
		successCount?: number;
		failureCount?: number;
	};
	/** Node configuration */
	config?: {
		timeout?: number;
		retries?: number;
		parallel?: boolean;
		priority?: number;
	};
	/** Resource usage */
	resources?: {
		memory?: number;
		cpu?: number;
		disk?: number;
	};
}

// =============================================================================
// Edge Metadata
// =============================================================================

/**
 * Graph edge metadata
 */
export interface EdgeMetadata {
	/** Edge type classification */
	type?: "sequential" | "conditional" | "parallel" | "fallback";
	/** Routing information */
	routing?: {
		weight?: number;
		priority?: number;
		condition?: string;
	};
	/** Performance metrics */
	performance?: {
		traversals?: number;
		averageTime?: number;
		successRate?: number;
	};
	/** Edge configuration */
	config?: {
		timeout?: number;
		retryable?: boolean;
		maxRetries?: number;
	};
}

// =============================================================================
// Utility Functions
// =============================================================================

/**
 * Type guard for AgentMetadata
 */
export function isAgentMetadata(value: unknown): value is AgentMetadata {
	return typeof value === "object" && value !== null;
}

/**
 * Type guard for ConversationMetadata
 */
export function isConversationMetadata(
	value: unknown,
): value is ConversationMetadata {
	return typeof value === "object" && value !== null;
}

/**
 * Type guard for MessageMetadata
 */
export function isMessageMetadata(value: unknown): value is MessageMetadata {
	return typeof value === "object" && value !== null;
}

/**
 * Type guard for ToolMetadata
 */
export function isToolMetadata(value: unknown): value is ToolMetadata {
	return typeof value === "object" && value !== null;
}

/**
 * Type guard for StateMetadata
 */
export function isStateMetadata(value: unknown): value is StateMetadata {
	return typeof value === "object" && value !== null;
}

/**
 * Type guard for CheckpointMetadata
 */
export function isCheckpointMetadata(
	value: unknown,
): value is CheckpointMetadata {
	return typeof value === "object" && value !== null;
}

/**
 * Type guard for NodeMetadata
 */
export function isNodeMetadata(value: unknown): value is NodeMetadata {
	return typeof value === "object" && value !== null;
}

/**
 * Type guard for EdgeMetadata
 */
export function isEdgeMetadata(value: unknown): value is EdgeMetadata {
	return typeof value === "object" && value !== null;
}

/**
 * Create metadata with type safety
 */
export function createMetadata<T extends Record<string, unknown>>(
	metadata: T,
): T {
	// Validate that all values are of acceptable types
	for (const [key, value] of Object.entries(metadata)) {
		if (
			value !== null &&
			typeof value !== "string" &&
			typeof value !== "number" &&
			typeof value !== "boolean" &&
			typeof value !== "object"
		) {
			throw new Error(
				`Invalid metadata value for key "${key}": ${typeof value}`,
			);
		}
	}

	return metadata as T;
}
