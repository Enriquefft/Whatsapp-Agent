/**
 * Branded Types for Enhanced Type Safety
 * Provides type-safe ID values throughout the application
 */

// =============================================================================
// Branded Type Utilities
// =============================================================================

/**
 * Create a branded type for enhanced type safety
 */
type Brand<T, B> = T & { readonly __brand: B };

/**
 * Type guard for branded types (compile-time only)
 * Runtime branding is not possible - this exists for type-level documentation
 */
export function isBrandedType<T, B>(
	_value: T,
	_brand: B,
): _value is Brand<T, B> {
	return true;
}

// =============================================================================
// Core ID Types
// =============================================================================

/**
 * Unique identifier for conversations
 */
export type ConversationId = Brand<string, "ConversationId">;

/**
 * Unique identifier for messages
 */
export type MessageId = Brand<string, "MessageId">;

/**
 * Unique identifier for users
 */
export type UserId = Brand<string, "UserId">;

/**
 * Unique identifier for tenants
 */
export type TenantId = Brand<string, "TenantId">;

/**
 * Unique identifier for tools
 */
export type ToolName = Brand<string, "ToolName">;

/**
 * Unique identifier for nodes in graphs
 */
export type NodeId = Brand<string, "NodeId">;

/**
 * Unique identifier for edges in graphs
 */
export type EdgeId = Brand<string, "EdgeId">;

/**
 * Unique identifier for checkpoints
 */
export type CheckpointId = Brand<string, "CheckpointId">;

/**
 * Unique identifier for agents
 */
export type AgentId = Brand<string, "AgentId">;

// =============================================================================
// Specialized ID Types
// =============================================================================

/**
 * Phone number identifier for WhatsApp
 */
export type PhoneNumber = Brand<string, "PhoneNumber">;

/**
 * Order identifier for e-commerce
 */
export type OrderId = Brand<string, "OrderId">;

/**
 * Session identifier for web sessions
 */
export type SessionId = Brand<string, "SessionId">;

/**
 * API key identifier
 */
export type ApiKey = Brand<string, "ApiKey">;

// =============================================================================
// Type-Safe Constructors
// =============================================================================

/**
 * Create a conversation ID with type safety
 */
export function createConversationId(id: string): ConversationId {
	return id as ConversationId;
}

/**
 * Create a message ID with type safety
 */
export function createMessageId(id: string): MessageId {
	return id as MessageId;
}

/**
 * Create a user ID with type safety
 */
export function createUserId(id: string): UserId {
	return id as UserId;
}

/**
 * Create a tenant ID with type safety
 */
export function createTenantId(id: string): TenantId {
	return id as TenantId;
}

/**
 * Create a tool name with type safety and validation
 */
export function createToolName(name: string): ToolName {
	if (!/^[a-zA-Z0-9_-]+$/.test(name)) {
		throw new Error(
			`Tool name "${name}" is invalid. Must contain only letters, numbers, hyphens, and underscores.`,
		);
	}
	if (name.length > 64) {
		throw new Error(`Tool name "${name}" is too long. Maximum 64 characters.`);
	}
	return name as ToolName;
}

/**
 * Create a node ID with type safety
 */
export function createNodeId(id: string): NodeId {
	if (!id || typeof id !== "string") {
		throw new Error("Node id is required and must be a string");
	}
	return id as NodeId;
}

/**
 * Create an edge ID with type safety
 */
export function createEdgeId(id: string): EdgeId {
	return id as EdgeId;
}

/**
 * Create a checkpoint ID with type safety
 */
export function createCheckpointId(id: string): CheckpointId {
	return id as CheckpointId;
}

/**
 * Create an agent ID with type safety
 */
export function createAgentId(id: string): AgentId {
	return id as AgentId;
}

/**
 * Create a phone number ID with type safety and validation
 */
export function createPhoneNumber(phone: string): PhoneNumber {
	// Basic phone number validation
	const phoneRegex = /^\+?[1-9]\d{1,14}$/;
	if (!phoneRegex.test(phone.replace(/\s/g, ""))) {
		throw new Error(`Invalid phone number format: ${phone}`);
	}
	return phone as PhoneNumber;
}

/**
 * Create an order ID with type safety
 */
export function createOrderId(id: string): OrderId {
	if (!id.startsWith("ORD-")) {
		throw new Error(`Order ID must start with 'ORD-': ${id}`);
	}
	return id as OrderId;
}

// =============================================================================
// Type Guards and Validators
// =============================================================================

/**
 * Check if a string is a valid conversation ID
 */
export function isValidConversationId(id: string): id is string {
	return typeof id === "string" && id.length > 0;
}

/**
 * Check if a string is a valid tool name
 */
export function isValidToolName(name: string): name is string {
	return /^[a-zA-Z0-9_-]+$/.test(name) && name.length <= 64;
}

/**
 * Check if a string is a valid node ID
 */
export function isValidNodeId(id: string): id is string {
	return typeof id === "string" && id.length > 0;
}

/**
 * Check if a string is a valid phone number
 */
export function isValidPhoneNumber(phone: string): phone is string {
	const phoneRegex = /^\+?[1-9]\d{1,14}$/;
	return phoneRegex.test(phone.replace(/\s/g, ""));
}

// =============================================================================
// Utility Functions
// =============================================================================

/**
 * Extract the underlying string value from a branded type
 */
export function unbrand<T>(branded: Brand<string, T>): string {
	return branded as string;
}

/**
 * Convert UUID to various branded types
 */
export function uuidToConversationId(uuid: string): ConversationId {
	return createConversationId(uuid);
}

export function uuidToMessageId(uuid: string): MessageId {
	return createMessageId(uuid);
}

export function uuidToUserId(uuid: string): UserId {
	return createUserId(uuid);
}

export function uuidToAgentId(uuid: string): AgentId {
	return createAgentId(uuid);
}

// =============================================================================
// Template Literal Types
// =============================================================================

/**
 * Edge ID format: "nodeA->nodeB"
 */
export type EdgeIdFormat = `${NodeId}->${NodeId}`;

/**
 * Create edge ID from source and target node IDs
 */
export function createEdgeIdFromNodes(
	source: NodeId,
	target: NodeId,
): EdgeIdFormat {
	return `${unbrand(source)}->${unbrand(target)}` as EdgeIdFormat;
}

/**
 * Parse edge ID to get source and target node IDs
 */
export function parseEdgeId(edgeId: EdgeIdFormat): {
	source: NodeId;
	target: NodeId;
} {
	// Convert template literal to string for splitting
	const edgeString: string = edgeId;
	const parts = edgeString.split("->");
	const source = parts[0];
	const target = parts[1];

	if (source === undefined || target === undefined) {
		throw new Error(`Invalid edge ID format: ${edgeId}`);
	}

	return {
		source: createNodeId(source),
		target: createNodeId(target),
	};
}

// =============================================================================
// Type Collections
// =============================================================================

/**
 * Map type for branded IDs with proper typing
 */
export type BrandedMap<T extends Brand<string, unknown>, V> = Map<T, V>;

/**
 * Record type for branded IDs with proper typing
 */
export type BrandedRecord<T extends Brand<string, unknown>, V> = {
	[K in T as K extends string ? K : never]: V;
};

/**
 * Array type for branded IDs
 */
export type BrandedArray<T extends Brand<string, unknown>> = T[];
