/**
 * T098: Checkpointer interface
 *
 * Defines the contract for checkpoint storage providers.
 * Implementations must support save, load, delete, and cleanup operations.
 */

import type { ConversationState } from "../../types/state.js";

/**
 * A checkpoint captures the state of a conversation at a specific point
 * in the workflow execution.
 */
export interface Checkpoint<S = ConversationState> {
	/** Unique identifier for the checkpoint */
	id: string;
	/** Conversation this checkpoint belongs to */
	conversationId: string;
	/** Optional tenant ID for multi-tenant isolation */
	tenantId?: string;
	/** Node ID where this checkpoint was created */
	nodeId: string;
	/** The conversation state at checkpoint time */
	state: S;
	/** Ordered list of nodes executed up to this point */
	executionPath: string[];
	/** When the checkpoint was created */
	createdAt: Date;
	/** Optional expiration time for automatic cleanup */
	expiresAt?: Date;
	/** Additional metadata */
	metadata?: Record<string, unknown>;
}

/**
 * Input for creating a new checkpoint (id and createdAt are generated)
 */
export type CheckpointInput<S = ConversationState> = Omit<
	Checkpoint<S>,
	"id" | "createdAt"
>;

/**
 * Configuration options for checkpointer implementations
 */
export interface CheckpointerConfig {
	/** Provider type identifier */
	provider: "memory" | "redis" | "postgres";
	/** Time-to-live for checkpoints in seconds */
	ttl?: number;
	/** Maximum number of checkpoints to keep per conversation */
	maxCheckpoints?: number;
	/** Additional provider-specific configuration */
	config?: Record<string, unknown>;
}

/**
 * Interface for checkpoint storage providers
 *
 * All implementations must satisfy this contract to be usable
 * with the graph executor.
 */
export interface Checkpointer<S = ConversationState> {
	/**
	 * Save a new checkpoint
	 *
	 * @param checkpoint - Checkpoint data (id and createdAt will be generated)
	 * @returns The saved checkpoint with generated fields
	 *
	 * Performance target: < 50ms P99
	 */
	save(checkpoint: CheckpointInput<S>): Promise<Checkpoint<S>>;

	/**
	 * Load the latest checkpoint for a conversation
	 *
	 * @param conversationId - Conversation identifier
	 * @returns The most recent checkpoint, or null if none exists
	 */
	load(conversationId: string): Promise<Checkpoint<S> | null>;

	/**
	 * Load all checkpoints for a conversation in chronological order
	 *
	 * @param conversationId - Conversation identifier
	 * @returns Array of checkpoints, oldest first
	 */
	loadAll(conversationId: string): Promise<Checkpoint<S>[]>;

	/**
	 * Delete a specific checkpoint by ID
	 *
	 * @param checkpointId - Checkpoint identifier
	 */
	delete(checkpointId: string): Promise<void>;

	/**
	 * Clean up checkpoints older than the specified date
	 *
	 * @param olderThan - Delete checkpoints created before this date
	 * @returns Number of checkpoints deleted
	 */
	cleanup(olderThan: Date): Promise<number>;
}

/**
 * Extended checkpointer interface with optional advanced features
 */
export interface AdvancedCheckpointer<S = ConversationState>
	extends Checkpointer<S> {
	/**
	 * Load checkpoint for a specific node
	 */
	loadForNode?(
		conversationId: string,
		nodeId: string,
	): Promise<Checkpoint<S> | null>;

	/**
	 * Load checkpoints by tenant
	 */
	loadByTenant?(tenantId: string, limit?: number): Promise<Checkpoint<S>[]>;

	/**
	 * Delete all checkpoints for a conversation
	 */
	deleteAll?(conversationId: string): Promise<number>;

	/**
	 * Count checkpoints for a conversation
	 */
	count?(conversationId: string): Promise<number>;

	/**
	 * Check if a checkpoint exists
	 */
	exists?(checkpointId: string): Promise<boolean>;

	/**
	 * Load a specific checkpoint by ID (optional advanced feature)
	 */
	loadById?(checkpointId: string): Promise<Checkpoint<S> | null>;
}

/**
 * Factory function type for creating checkpointer instances
 */
export type CheckpointerFactory<S = ConversationState> = (
	config?: Partial<CheckpointerConfig>,
) => Checkpointer<S> | Promise<Checkpointer<S>>;

/**
 * Generate a unique checkpoint ID
 */
export function generateCheckpointId(): string {
	const timestamp = Date.now().toString(36);
	const random = Math.random().toString(36).substring(2, 10);
	return `chk_${timestamp}_${random}`;
}

/**
 * Calculate expiration date from TTL
 */
export function calculateExpiresAt(ttlSeconds?: number): Date | undefined {
	if (!ttlSeconds || ttlSeconds <= 0) return undefined;
	return new Date(Date.now() + ttlSeconds * 1000);
}

/**
 * Check if a checkpoint has expired
 */
export function isCheckpointExpired(checkpoint: Checkpoint<unknown>): boolean {
	if (!checkpoint.expiresAt) return false;
	return new Date() > checkpoint.expiresAt;
}

/**
 * Type guard to check if value is a valid Checkpoint
 */
export function isCheckpoint<S>(value: unknown): value is Checkpoint<S> {
	if (!value || typeof value !== "object") return false;
	const cp = value as Record<string, unknown>;
	return (
		typeof cp["id"] === "string" &&
		typeof cp["conversationId"] === "string" &&
		typeof cp["nodeId"] === "string" &&
		cp["state"] !== undefined &&
		Array.isArray(cp["executionPath"]) &&
		cp["createdAt"] instanceof Date
	);
}

/**
 * Serialize checkpoint for storage
 */
export function serializeCheckpoint<S>(checkpoint: Checkpoint<S>): string {
	return JSON.stringify({
		...checkpoint,
		createdAt: checkpoint.createdAt.toISOString(),
		expiresAt: checkpoint.expiresAt?.toISOString(),
	});
}

/**
 * Deserialize checkpoint from storage
 */
export function deserializeCheckpoint<S>(json: string): Checkpoint<S> {
	const data = JSON.parse(json);
	return {
		...data,
		createdAt: new Date(data.createdAt),
		expiresAt: data.expiresAt ? new Date(data.expiresAt) : undefined,
	};
}
