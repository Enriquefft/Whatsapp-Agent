/**
 * Pausiva Database Client
 * SQLite connection with Drizzle ORM
 *
 * Note: Database is initialized lazily on first access to avoid
 * initialization errors when database is not needed (e.g., CLI tests)
 */

import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";
import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";

// Database file path - relative to project root
const DB_PATH = process.env.DATABASE_URL ?? "./pausiva.db";

// Lazy database initialization
let _db: BetterSQLite3Database<typeof schema> | null = null;

/**
 * Get database instance (lazy initialization)
 */
function getDb(): BetterSQLite3Database<typeof schema> {
	if (!_db) {
		// Create SQLite database connection
		const sqlite = new Database(DB_PATH);

		// Enable WAL mode for better concurrent access
		sqlite.pragma("journal_mode = WAL");

		// Create Drizzle instance with schema
		_db = drizzle(sqlite, { schema });
	}
	return _db;
}

// Export database instance via getter
export const db = new Proxy({} as BetterSQLite3Database<typeof schema>, {
	get(target, prop) {
		return getDb()[prop as keyof BetterSQLite3Database<typeof schema>];
	},
});

// Export schema for convenience
export { schema };

// Export types
export type Database = BetterSQLite3Database<typeof schema>;
