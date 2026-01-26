/**
 * Analytics Infrastructure
 * Tracks routing decisions, intent detection, and tool selection for learning
 */

// =============================================================================
// Analytics Event Types
// =============================================================================

/**
 * Base analytics event
 */
export interface AnalyticsEvent {
	/** Event type */
	type: "intent_detected" | "tool_selected" | "flow_routed" | "custom";
	/** Conversation ID */
	conversationId: string;
	/** Event timestamp (ISO 8601) */
	timestamp: string;
	/** Event-specific data */
	data: Record<string, unknown>;
}

/**
 * Intent detection event
 */
export interface IntentDetectedEvent extends AnalyticsEvent {
	type: "intent_detected";
	data: {
		/** User message text */
		userMessage: string;
		/** Detected intent category */
		detectedIntent: string;
		/** Confidence score (0-1) */
		confidence: number;
		/** Detection method (regex, llm, hybrid) */
		source: "regex" | "llm" | "hybrid";
		/** Response time in milliseconds */
		responseTimeMs: number;
		/** Additional context */
		[key: string]: unknown;
	};
}

/**
 * Tool selection event
 */
export interface ToolSelectedEvent extends AnalyticsEvent {
	type: "tool_selected";
	data: {
		/** All available tools */
		availableTools: string[];
		/** Tools actually selected */
		selectedTools: string[];
		/** Current flow/state */
		activeFlow?: string;
		/** Additional context */
		[key: string]: unknown;
	};
}

/**
 * Flow routing event
 */
export interface FlowRoutedEvent extends AnalyticsEvent {
	type: "flow_routed";
	data: {
		/** Selected flow */
		selectedFlow: string;
		/** Routing decision factors */
		routingFactors: Record<string, unknown>;
		/** Response time in milliseconds */
		responseTimeMs: number;
		/** Additional context */
		[key: string]: unknown;
	};
}

// =============================================================================
// Analytics Tracker Interface
// =============================================================================

/**
 * Analytics tracker interface
 */
export interface AnalyticsTracker {
	/**
	 * Track an analytics event
	 * @param event - Event to track
	 */
	track(event: AnalyticsEvent): void | Promise<void>;

	/**
	 * Flush pending events (for batch providers)
	 */
	flush(): void | Promise<void>;

	/**
	 * Close tracker and cleanup resources
	 */
	close(): void | Promise<void>;
}

// =============================================================================
// Console Analytics Provider
// =============================================================================

/**
 * Console analytics provider - logs events to console
 */
export class ConsoleAnalyticsTracker implements AnalyticsTracker {
	private eventCount = 0;

	track(event: AnalyticsEvent): void {
		this.eventCount++;
		console.log(
			`[Analytics #${this.eventCount}] ${event.type} | ${event.conversationId}`,
			event.data
		);
	}

	flush(): void {
		// No-op for console
	}

	close(): void {
		console.log(`[Analytics] Closed. Total events: ${this.eventCount}`);
	}
}

// =============================================================================
// SQLite Analytics Provider
// =============================================================================

/**
 * SQLite connection interface (compatible with better-sqlite3 and bun:sqlite)
 */
export interface SQLiteConnection {
	prepare(sql: string): SQLiteStatement;
	exec(sql: string): void;
	close(): void;
}

/**
 * SQLite statement interface
 */
export interface SQLiteStatement {
	run(...params: unknown[]): void;
}

/**
 * SQLite analytics tracker configuration
 */
export interface SQLiteAnalyticsConfig {
	/** SQLite connection (better-sqlite3 or bun:sqlite) */
	connection: SQLiteConnection;
	/** Table name for routing analytics (default: routing_analytics) */
	tableName?: string;
	/** Whether to create table if not exists (default: true) */
	createTable?: boolean;
}

/**
 * SQLite analytics provider
 */
export class SQLiteAnalyticsTracker implements AnalyticsTracker {
	private tableName: string;

	constructor(private config: SQLiteAnalyticsConfig) {
		this.tableName = config.tableName ?? "routing_analytics";

		if (config.createTable ?? true) {
			this.createTableIfNotExists();
		}
	}

	private createTableIfNotExists(): void {
		const sql = `
      CREATE TABLE IF NOT EXISTS ${this.tableName} (
        id TEXT PRIMARY KEY,
        conversation_id TEXT NOT NULL,
        event_type TEXT NOT NULL,
        timestamp TEXT NOT NULL,
        data TEXT NOT NULL,
        created_at TEXT DEFAULT (datetime('now'))
      );

      CREATE INDEX IF NOT EXISTS idx_${this.tableName}_conversation
        ON ${this.tableName}(conversation_id);

      CREATE INDEX IF NOT EXISTS idx_${this.tableName}_type
        ON ${this.tableName}(event_type);
    `;

		this.config.connection.exec(sql);
	}

	track(event: AnalyticsEvent): void {
		const stmt = this.config.connection.prepare(`
      INSERT INTO ${this.tableName}
        (id, conversation_id, event_type, timestamp, data)
      VALUES (?, ?, ?, ?, ?)
    `);

		stmt.run(
			crypto.randomUUID(),
			event.conversationId,
			event.type,
			event.timestamp,
			JSON.stringify(event.data)
		);
	}

	flush(): void {
		// No buffering in SQLite tracker
	}

	close(): void {
		this.config.connection.close();
	}
}

// =============================================================================
// PostgreSQL Analytics Provider
// =============================================================================

/**
 * PostgreSQL connection interface (compatible with pg)
 */
export interface PostgreSQLConnection {
	query(sql: string, params: unknown[]): Promise<unknown>;
	end(): Promise<void>;
}

/**
 * PostgreSQL analytics tracker configuration
 */
export interface PostgreSQLAnalyticsConfig {
	/** PostgreSQL connection (pg client or pool) */
	connection: PostgreSQLConnection;
	/** Table name for routing analytics (default: routing_analytics) */
	tableName?: string;
	/** Whether to create table if not exists (default: true) */
	createTable?: boolean;
}

/**
 * PostgreSQL analytics provider
 */
export class PostgreSQLAnalyticsTracker implements AnalyticsTracker {
	private tableName: string;
	private ready: Promise<void>;

	constructor(private config: PostgreSQLAnalyticsConfig) {
		this.tableName = config.tableName ?? "routing_analytics";

		this.ready =
			config.createTable ?? true
				? this.createTableIfNotExists()
				: Promise.resolve();
	}

	private async createTableIfNotExists(): Promise<void> {
		const sql = `
      CREATE TABLE IF NOT EXISTS ${this.tableName} (
        id UUID PRIMARY KEY,
        conversation_id TEXT NOT NULL,
        event_type TEXT NOT NULL,
        timestamp TIMESTAMPTZ NOT NULL,
        data JSONB NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_${this.tableName}_conversation
        ON ${this.tableName}(conversation_id);

      CREATE INDEX IF NOT EXISTS idx_${this.tableName}_type
        ON ${this.tableName}(event_type);

      CREATE INDEX IF NOT EXISTS idx_${this.tableName}_timestamp
        ON ${this.tableName}(timestamp);
    `;

		await this.config.connection.query(sql, []);
	}

	async track(event: AnalyticsEvent): Promise<void> {
		await this.ready;

		const sql = `
      INSERT INTO ${this.tableName}
        (id, conversation_id, event_type, timestamp, data)
      VALUES ($1, $2, $3, $4, $5)
    `;

		await this.config.connection.query(sql, [
			crypto.randomUUID(),
			event.conversationId,
			event.type,
			event.timestamp,
			event.data,
		]);
	}

	flush(): void {
		// No buffering in PostgreSQL tracker
	}

	async close(): Promise<void> {
		await this.config.connection.end();
	}
}

// =============================================================================
// Factory Function
// =============================================================================

/**
 * Analytics tracker configuration
 */
export type AnalyticsTrackerConfig =
	| { provider: "console" }
	| {
			provider: "sqlite";
			connection: SQLiteConnection;
			tableName?: string;
			createTable?: boolean;
	  }
	| {
			provider: "postgres";
			connection: PostgreSQLConnection;
			tableName?: string;
			createTable?: boolean;
	  };

/**
 * Create an analytics tracker
 *
 * @param config - Tracker configuration
 * @returns Analytics tracker instance
 *
 * @example
 * ```typescript
 * import { createAnalyticsTracker } from "whatsagent";
 * import Database from "better-sqlite3";
 *
 * // Console tracker (development)
 * const consoleTracker = createAnalyticsTracker({ provider: "console" });
 *
 * // SQLite tracker (MVP/local)
 * const db = new Database("analytics.db");
 * const sqliteTracker = createAnalyticsTracker({
 *   provider: "sqlite",
 *   connection: db,
 * });
 *
 * // PostgreSQL tracker (production)
 * import pg from "pg";
 * const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
 * const pgTracker = createAnalyticsTracker({
 *   provider: "postgres",
 *   connection: pool,
 * });
 *
 * // Track events
 * await tracker.track({
 *   type: "intent_detected",
 *   conversationId: "conv-123",
 *   timestamp: new Date().toISOString(),
 *   data: {
 *     userMessage: "Tengo bochornos",
 *     detectedIntent: "symptoms",
 *     confidence: 0.95,
 *     source: "llm",
 *     responseTimeMs: 234,
 *   },
 * });
 * ```
 */
export function createAnalyticsTracker(
	config: AnalyticsTrackerConfig
): AnalyticsTracker {
	switch (config.provider) {
		case "console":
			return new ConsoleAnalyticsTracker();
		case "sqlite": {
			const sqliteConfig: SQLiteAnalyticsConfig = {
				connection: config.connection,
			};
			if (config.tableName !== undefined) {
				sqliteConfig.tableName = config.tableName;
			}
			if (config.createTable !== undefined) {
				sqliteConfig.createTable = config.createTable;
			}
			return new SQLiteAnalyticsTracker(sqliteConfig);
		}
		case "postgres": {
			const postgresConfig: PostgreSQLAnalyticsConfig = {
				connection: config.connection,
			};
			if (config.tableName !== undefined) {
				postgresConfig.tableName = config.tableName;
			}
			if (config.createTable !== undefined) {
				postgresConfig.createTable = config.createTable;
			}
			return new PostgreSQLAnalyticsTracker(postgresConfig);
		}
	}
}
