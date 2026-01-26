/**
 * Analytics Tracker Unit Tests
 */

import { describe, expect, mock, test } from "bun:test";
import {
	ConsoleAnalyticsTracker,
	createAnalyticsTracker,
	type IntentDetectedEvent,
	PostgreSQLAnalyticsTracker,
	SQLiteAnalyticsTracker,
	type ToolSelectedEvent,
} from "../../src/observability/analytics.js";

describe("Analytics Trackers", () => {
	describe("createAnalyticsTracker", () => {
		test("should create ConsoleAnalyticsTracker", () => {
			const tracker = createAnalyticsTracker({
				provider: "console",
			});

			expect(tracker).toBeInstanceOf(ConsoleAnalyticsTracker);
		});

		test("should create SQLiteAnalyticsTracker", () => {
			const mockDb = {
				prepare: mock(() => ({
					run: mock(() => {}),
				})),
			};

			const tracker = createAnalyticsTracker({
				provider: "sqlite",
				db: mockDb as never,
			});

			expect(tracker).toBeInstanceOf(SQLiteAnalyticsTracker);
		});

		test("should create PostgreSQLAnalyticsTracker", () => {
			const mockSql = mock(() => Promise.resolve([]));

			const tracker = createAnalyticsTracker({
				provider: "postgresql",
				sql: mockSql as never,
			});

			expect(tracker).toBeInstanceOf(PostgreSQLAnalyticsTracker);
		});
	});

	describe("ConsoleAnalyticsTracker", () => {
		test("should track intent detected events", () => {
			const consoleSpy = mock(() => {});
			const originalLog = console.log;
			console.log = consoleSpy;

			const tracker = new ConsoleAnalyticsTracker();

			const event: IntentDetectedEvent = {
				type: "intent_detected",
				conversationId: "test-123",
				timestamp: new Date().toISOString(),
				data: {
					userMessage: "I have a fever",
					detectedIntent: "symptoms",
					confidence: 0.95,
					source: "regex",
					responseTimeMs: 5,
				},
			};

			tracker.track(event);

			expect(consoleSpy).toHaveBeenCalled();
			console.log = originalLog;
		});

		test("should track tool selected events", () => {
			const consoleSpy = mock(() => {});
			const originalLog = console.log;
			console.log = consoleSpy;

			const tracker = new ConsoleAnalyticsTracker();

			const event: ToolSelectedEvent = {
				type: "tool_selected",
				conversationId: "test-123",
				timestamp: new Date().toISOString(),
				data: {
					selectedTools: ["triage"],
					availableTools: ["triage", "schedule", "sales"],
					messageCount: 1,
					metadata: {},
				},
			};

			tracker.track(event);

			expect(consoleSpy).toHaveBeenCalled();
			console.log = originalLog;
		});

		test("should handle errors gracefully", () => {
			const originalLog = console.log;
			console.log = () => {
				throw new Error("Console error");
			};

			const tracker = new ConsoleAnalyticsTracker();

			const event: IntentDetectedEvent = {
				type: "intent_detected",
				conversationId: "test-123",
				timestamp: new Date().toISOString(),
				data: {
					userMessage: "test",
					detectedIntent: "test",
					confidence: 0.9,
					source: "llm",
					responseTimeMs: 10,
				},
			};

			// Should not throw
			expect(() => tracker.track(event)).not.toThrow();

			console.log = originalLog;
		});
	});

	describe("SQLiteAnalyticsTracker", () => {
		test("should create table on initialization", () => {
			const runMock = mock(() => {});
			const prepareMock = mock(() => ({
				run: runMock,
			}));

			const mockDb = {
				prepare: prepareMock,
			};

			new SQLiteAnalyticsTracker(mockDb as never);

			// Should have created table
			expect(prepareMock).toHaveBeenCalled();
			const createTableCall = prepareMock.mock.calls.find((call) =>
				call[0].includes("CREATE TABLE")
			);
			expect(createTableCall).toBeDefined();
		});

		test("should create indexes on initialization", () => {
			const runMock = mock(() => {});
			const prepareMock = mock(() => ({
				run: runMock,
			}));

			const mockDb = {
				prepare: prepareMock,
			};

			new SQLiteAnalyticsTracker(mockDb as never);

			// Should have created indexes
			const indexCalls = prepareMock.mock.calls.filter((call) =>
				call[0].includes("CREATE INDEX")
			);
			expect(indexCalls.length).toBeGreaterThanOrEqual(3);
		});

		test("should insert intent detected event", () => {
			const runMock = mock(() => {});
			const prepareMock = mock(() => ({
				run: runMock,
			}));

			const mockDb = {
				prepare: prepareMock,
			};

			const tracker = new SQLiteAnalyticsTracker(mockDb as never);

			const event: IntentDetectedEvent = {
				type: "intent_detected",
				conversationId: "test-123",
				timestamp: new Date().toISOString(),
				data: {
					userMessage: "test",
					detectedIntent: "test_intent",
					confidence: 0.9,
					source: "regex",
					responseTimeMs: 5,
				},
			};

			tracker.track(event);

			// Should have prepared INSERT statement
			const insertCall = prepareMock.mock.calls.find((call) =>
				call[0].includes("INSERT INTO")
			);
			expect(insertCall).toBeDefined();
		});

		test("should serialize data as JSON", () => {
			let insertedData: string | null = null;
			const runMock = mock((params: never) => {
				// Capture the data parameter
				if (params && typeof params === "object" && "data" in params) {
					insertedData = (params as Record<string, unknown>).data as string;
				}
			});

			const prepareMock = mock((sql: string) => {
				if (sql.includes("INSERT INTO")) {
					return { run: runMock };
				}
				return { run: mock(() => {}) };
			});

			const mockDb = {
				prepare: prepareMock,
			};

			const tracker = new SQLiteAnalyticsTracker(mockDb as never);

			const event: ToolSelectedEvent = {
				type: "tool_selected",
				conversationId: "test-123",
				timestamp: new Date().toISOString(),
				data: {
					selectedTools: ["tool1", "tool2"],
					availableTools: ["tool1", "tool2", "tool3"],
					messageCount: 5,
					metadata: { test: "value" },
				},
			};

			tracker.track(event);

			expect(insertedData).toBeDefined();
			if (insertedData) {
				const parsed = JSON.parse(insertedData);
				expect(parsed.selectedTools).toEqual(["tool1", "tool2"]);
			}
		});

		test("should handle insert errors gracefully", () => {
			const prepareMock = mock(() => ({
				run: () => {
					throw new Error("Database error");
				},
			}));

			const mockDb = {
				prepare: prepareMock,
			};

			const tracker = new SQLiteAnalyticsTracker(mockDb as never);

			const event: IntentDetectedEvent = {
				type: "intent_detected",
				conversationId: "test-123",
				timestamp: new Date().toISOString(),
				data: {
					userMessage: "test",
					detectedIntent: "test",
					confidence: 0.9,
					source: "llm",
					responseTimeMs: 10,
				},
			};

			// Should not throw
			expect(() => tracker.track(event)).not.toThrow();
		});
	});

	describe("PostgreSQLAnalyticsTracker", () => {
		test("should create table on initialization", async () => {
			const sqlMock = mock(() => Promise.resolve([]));

			const tracker = new PostgreSQLAnalyticsTracker(sqlMock as never);
			await tracker.ensureInitialized();

			// Should have created table
			const createTableCall = sqlMock.mock.calls.find((call) =>
				call[0]?.includes("CREATE TABLE")
			);
			expect(createTableCall).toBeDefined();
		});

		test("should create indexes on initialization", async () => {
			const sqlMock = mock(() => Promise.resolve([]));

			const tracker = new PostgreSQLAnalyticsTracker(sqlMock as never);
			await tracker.ensureInitialized();

			// Should have created indexes
			const indexCalls = sqlMock.mock.calls.filter((call) =>
				call[0]?.includes("CREATE INDEX")
			);
			expect(indexCalls.length).toBeGreaterThanOrEqual(3);
		});

		test("should insert event asynchronously", async () => {
			const sqlMock = mock(() => Promise.resolve([]));

			const tracker = new PostgreSQLAnalyticsTracker(sqlMock as never);
			await tracker.ensureInitialized();

			const event: IntentDetectedEvent = {
				type: "intent_detected",
				conversationId: "test-123",
				timestamp: new Date().toISOString(),
				data: {
					userMessage: "test",
					detectedIntent: "test_intent",
					confidence: 0.9,
					source: "regex",
					responseTimeMs: 5,
				},
			};

			await tracker.track(event);

			// Should have called INSERT
			const insertCall = sqlMock.mock.calls.find((call) =>
				call[0]?.includes("INSERT INTO")
			);
			expect(insertCall).toBeDefined();
		});

		test("should use JSONB for data field", async () => {
			let insertedParams: unknown[] = [];
			const sqlMock = mock((...args: unknown[]) => {
				if (typeof args[0] === "string" && args[0].includes("INSERT INTO")) {
					insertedParams = args.slice(1);
				}
				return Promise.resolve([]);
			});

			const tracker = new PostgreSQLAnalyticsTracker(sqlMock as never);
			await tracker.ensureInitialized();

			const event: ToolSelectedEvent = {
				type: "tool_selected",
				conversationId: "test-123",
				timestamp: new Date().toISOString(),
				data: {
					selectedTools: ["tool1"],
					availableTools: ["tool1", "tool2"],
					messageCount: 3,
					metadata: { key: "value" },
				},
			};

			await tracker.track(event);

			// Data should be passed as object (PostgreSQL will convert to JSONB)
			expect(insertedParams).toContain(event.data);
		});

		test("should handle insert errors gracefully", async () => {
			const sqlMock = mock(() => Promise.reject(new Error("Connection error")));

			const tracker = new PostgreSQLAnalyticsTracker(sqlMock as never);

			const event: IntentDetectedEvent = {
				type: "intent_detected",
				conversationId: "test-123",
				timestamp: new Date().toISOString(),
				data: {
					userMessage: "test",
					detectedIntent: "test",
					confidence: 0.9,
					source: "llm",
					responseTimeMs: 10,
				},
			};

			// Should not throw (async error handling)
			await expect(tracker.track(event)).resolves.toBeUndefined();
		});

		test("should only initialize once", async () => {
			const sqlMock = mock(() => Promise.resolve([]));

			const tracker = new PostgreSQLAnalyticsTracker(sqlMock as never);

			// Call multiple times
			await tracker.ensureInitialized();
			await tracker.ensureInitialized();
			await tracker.ensureInitialized();

			// Should only create table once
			const createTableCalls = sqlMock.mock.calls.filter((call) =>
				call[0]?.includes("CREATE TABLE")
			);
			expect(createTableCalls).toHaveLength(1);
		});
	});

	describe("Event Types", () => {
		test("should handle IntentDetectedEvent", () => {
			const tracker = new ConsoleAnalyticsTracker();

			const event: IntentDetectedEvent = {
				type: "intent_detected",
				conversationId: "test-123",
				timestamp: "2026-01-22T10:00:00Z",
				data: {
					userMessage: "I have a headache",
					detectedIntent: "symptoms_pain",
					confidence: 0.95,
					source: "hybrid",
					responseTimeMs: 250,
				},
			};

			expect(() => tracker.track(event)).not.toThrow();
		});

		test("should handle ToolSelectedEvent", () => {
			const tracker = new ConsoleAnalyticsTracker();

			const event: ToolSelectedEvent = {
				type: "tool_selected",
				conversationId: "test-456",
				timestamp: "2026-01-22T10:05:00Z",
				data: {
					selectedTools: ["triage", "search_knowledge"],
					availableTools: ["triage", "schedule", "sales", "search_knowledge"],
					messageCount: 3,
					metadata: {
						onboardingState: "collecting_info",
					},
				},
			};

			expect(() => tracker.track(event)).not.toThrow();
		});
	});

	describe("Performance", () => {
		test("SQLite tracking should be fast (< 10ms)", () => {
			const runMock = mock(() => {});
			const prepareMock = mock(() => ({
				run: runMock,
			}));

			const mockDb = {
				prepare: prepareMock,
			};

			const tracker = new SQLiteAnalyticsTracker(mockDb as never);

			const event: IntentDetectedEvent = {
				type: "intent_detected",
				conversationId: "test-123",
				timestamp: new Date().toISOString(),
				data: {
					userMessage: "test",
					detectedIntent: "test",
					confidence: 0.9,
					source: "regex",
					responseTimeMs: 5,
				},
			};

			const start = performance.now();
			tracker.track(event);
			const duration = performance.now() - start;

			expect(duration).toBeLessThan(10);
		});

		test("Console tracking should be fast (< 5ms)", () => {
			const tracker = new ConsoleAnalyticsTracker();

			const event: IntentDetectedEvent = {
				type: "intent_detected",
				conversationId: "test-123",
				timestamp: new Date().toISOString(),
				data: {
					userMessage: "test",
					detectedIntent: "test",
					confidence: 0.9,
					source: "regex",
					responseTimeMs: 5,
				},
			};

			const start = performance.now();
			tracker.track(event);
			const duration = performance.now() - start;

			expect(duration).toBeLessThan(5);
		});
	});
});
