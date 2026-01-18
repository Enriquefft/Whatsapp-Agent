/**
 * T087: Integration test for graph execution
 *
 * Tests the GraphExecutor's ability to:
 * - Execute nodes in topological order
 * - Evaluate edge conditions correctly
 * - Checkpoint after each node
 * - Handle node timeouts
 * - Retry failed nodes according to policy
 *
 * TDD: These tests are written BEFORE implementation.
 */

import { beforeEach, describe, expect, it, mock } from "bun:test";
import type { Checkpointer } from "../../src/orchestration/checkpointer/interface";
import type { ExecutorConfig } from "../../src/orchestration/executor";
import type { GraphDefinition } from "../../src/orchestration/graph";
// These will be imported once implemented
import type { GraphNode, NodeContext } from "../../src/orchestration/node";

// Test state type
interface TestState {
	conversationId: string;
	currentNode: string;
	messages: Array<{ role: string; content: string }>;
	data: Record<string, unknown>;
	executedNodes: string[];
}

// Mock implementations for testing
function createMockCheckpointer(): Checkpointer<TestState> {
	const checkpoints = new Map<
		string,
		Array<{ id: string; nodeId: string; state: TestState; createdAt: Date }>
	>();
	let idCounter = 0;

	return {
		async cleanup(olderThan) {
			let count = 0;
			for (const [convId, records] of checkpoints) {
				const filtered = records.filter((r) => r.createdAt >= olderThan);
				count += records.length - filtered.length;
				checkpoints.set(convId, filtered);
			}
			return count;
		},
		async delete(checkpointId) {
			for (const [convId, records] of checkpoints) {
				const filtered = records.filter((r) => r.id !== checkpointId);
				if (filtered.length !== records.length) {
					checkpoints.set(convId, filtered);
					break;
				}
			}
		},
		async load(conversationId) {
			const records = checkpoints.get(conversationId) || [];
			return records.length > 0 ? records[records.length - 1] : null;
		},
		async loadAll(conversationId) {
			return checkpoints.get(conversationId) || [];
		},
		async save(checkpoint) {
			const id = `chk-${++idCounter}`;
			const record = {
				id,
				...checkpoint,
				createdAt: new Date(),
			};

			const existing = checkpoints.get(checkpoint.conversationId) || [];
			existing.push(record);
			checkpoints.set(checkpoint.conversationId, existing);

			return record;
		},
	};
}

function createMockContext(): NodeContext {
	return {
		agent: {} as unknown as NodeContext["agent"],
		conversation: { id: "test-conv" } as unknown as NodeContext["conversation"],
		logger: {
			debug: mock(() => {}),
			error: mock(() => {}),
			info: mock(() => {}),
			warn: mock(() => {}),
		} as unknown as NodeContext["logger"],
		memory: {} as unknown as NodeContext["memory"],
		tools: [],
	};
}

function createInitialState(): TestState {
	return {
		conversationId: `conv-${Date.now()}`,
		currentNode: "start",
		data: {},
		executedNodes: [],
		messages: [],
	};
}

describe("GraphExecutor", () => {
	let checkpointer: Checkpointer<TestState>;
	let context: NodeContext;

	beforeEach(() => {
		checkpointer = createMockCheckpointer();
		context = createMockContext();
	});

	describe("node execution order", () => {
		it("should execute nodes in topological order", async () => {
			// Given: A graph with nodes A -> B -> C
			const executionOrder: string[] = [];

			const nodeA: GraphNode<TestState> = {
				execute: async (state) => {
					executionOrder.push("A");
					return { ...state, executedNodes: [...state.executedNodes, "A"] };
				},
				id: "A",
				name: "Node A",
			};

			const nodeB: GraphNode<TestState> = {
				execute: async (state) => {
					executionOrder.push("B");
					return { ...state, executedNodes: [...state.executedNodes, "B"] };
				},
				id: "B",
				name: "Node B",
			};

			const nodeC: GraphNode<TestState> = {
				execute: async (state) => {
					executionOrder.push("C");
					return { ...state, executedNodes: [...state.executedNodes, "C"] };
				},
				id: "C",
				name: "Node C",
			};

			const graph: GraphDefinition<TestState> = {
				edges: [
					{ from: "A", to: "B" },
					{ from: "B", to: "C" },
				],
				endNodes: ["C"],
				entryNode: "A",
				id: "test-graph",
				nodes: new Map([
					["A", nodeA],
					["B", nodeB],
					["C", nodeC],
				]),
			};

			// When: Executor runs the graph
			const { GraphExecutor } = await import(
				"../../src/orchestration/executor"
			);
			const executor = new GraphExecutor(graph, checkpointer);
			const result = await executor.execute(createInitialState(), context);

			// Then: Nodes should execute in order A -> B -> C
			expect(executionOrder).toEqual(["A", "B", "C"]);
			expect(result.executionPath).toEqual(["A", "B", "C"]);
			expect(result.status).toBe("completed");
		});

		it("should handle diamond dependency graph", async () => {
			// Given: A diamond graph: A -> (B, C) -> D
			//        A
			//       / \
			//      B   C
			//       \ /
			//        D
			const executionOrder: string[] = [];

			const createNode = (id: string): GraphNode<TestState> => ({
				execute: async (state) => {
					executionOrder.push(id);
					return { ...state, executedNodes: [...state.executedNodes, id] };
				},
				id,
				name: `Node ${id}`,
			});

			const graph: GraphDefinition<TestState> = {
				edges: [
					{ from: "A", to: "B" },
					{ from: "A", to: "C" },
					{ from: "B", to: "D" },
					{ from: "C", to: "D" },
				],
				endNodes: ["D"],
				entryNode: "A",
				id: "diamond-graph",
				nodes: new Map([
					["A", createNode("A")],
					["B", createNode("B")],
					["C", createNode("C")],
					["D", createNode("D")],
				]),
			};

			// When: Executor runs the graph
			const { GraphExecutor } = await import(
				"../../src/orchestration/executor"
			);
			const executor = new GraphExecutor(graph, checkpointer);
			const _result = await executor.execute(createInitialState(), context);

			// Then: A should be first, D should be last, B and C in between
			expect(executionOrder[0]).toBe("A");
			expect(executionOrder[3]).toBe("D");
			expect(executionOrder.slice(1, 3).sort()).toEqual(["B", "C"]);
		});
	});

	describe("edge condition evaluation", () => {
		it("should evaluate edge conditions correctly", async () => {
			// Given: A graph with conditional routing based on intent
			const classifyNode: GraphNode<TestState> = {
				execute: async (state) => ({
					...state,
					data: { ...state.data, intent: "question" },
				}),
				id: "classify",
				name: "Classify Intent",
			};

			const questionNode: GraphNode<TestState> = {
				execute: async (state) => ({
					...state,
					executedNodes: [...state.executedNodes, "question"],
				}),
				id: "question",
				name: "Handle Question",
			};

			const greetingNode: GraphNode<TestState> = {
				execute: async (state) => ({
					...state,
					executedNodes: [...state.executedNodes, "greeting"],
				}),
				id: "greeting",
				name: "Handle Greeting",
			};

			const graph: GraphDefinition<TestState> = {
				edges: [
					{
						condition: (state) => state.data.intent === "question",
						from: "classify",
						to: "question",
					},
					{
						condition: (state) => state.data.intent === "greeting",
						from: "classify",
						to: "greeting",
					},
				],
				endNodes: ["question", "greeting"],
				entryNode: "classify",
				id: "conditional-graph",
				nodes: new Map([
					["classify", classifyNode],
					["question", questionNode],
					["greeting", greetingNode],
				]),
			};

			// When: Executor runs with a question intent
			const { GraphExecutor } = await import(
				"../../src/orchestration/executor"
			);
			const executor = new GraphExecutor(graph, checkpointer);
			const result = await executor.execute(createInitialState(), context);

			// Then: Should route to question handler
			expect(result.executionPath).toEqual(["classify", "question"]);
			expect(result.finalState.executedNodes).toContain("question");
			expect(result.finalState.executedNodes).not.toContain("greeting");
		});

		it("should select higher priority edge when multiple conditions match", async () => {
			// Given: Multiple edges with overlapping conditions
			const node: GraphNode<TestState> = {
				execute: async (state) => ({ ...state, data: { value: 10 } }),
				id: "start",
				name: "Start",
			};

			const graph: GraphDefinition<TestState> = {
				edges: [
					{
						condition: (state) => (state.data.value as number) > 5,
						from: "start",
						priority: 10,
						to: "high",
					},
					{
						condition: (state) => (state.data.value as number) > 0,
						from: "start",
						priority: 1,
						to: "low",
					},
				],
				endNodes: ["high", "low"],
				entryNode: "start",
				id: "priority-graph",
				nodes: new Map([
					["start", node],
					["high", { execute: async (s) => s, id: "high", name: "High" }],
					["low", { execute: async (s) => s, id: "low", name: "Low" }],
				]),
			};

			// When: Both conditions match
			const { GraphExecutor } = await import(
				"../../src/orchestration/executor"
			);
			const executor = new GraphExecutor(graph, checkpointer);
			const result = await executor.execute(createInitialState(), context);

			// Then: Higher priority edge should be selected
			expect(result.executionPath).toEqual(["start", "high"]);
		});

		it("should throw error when no edge condition matches and no default", async () => {
			// Given: A graph where no edge conditions match
			const graph: GraphDefinition<TestState> = {
				edges: [
					{
						condition: () => false, // Never matches
						from: "start",
						to: "unreachable",
					},
				],
				endNodes: ["unreachable"],
				entryNode: "start",
				id: "no-match-graph",
				nodes: new Map([
					[
						"start",
						{
							execute: async (state) => state,
							id: "start",
							name: "Start",
						},
					],
					[
						"unreachable",
						{
							execute: async (state) => state,
							id: "unreachable",
							name: "Unreachable",
						},
					],
				]),
			};

			// When/Then: Execution should fail
			const { GraphExecutor } = await import(
				"../../src/orchestration/executor"
			);
			const executor = new GraphExecutor(graph, checkpointer);
			await expect(
				executor.execute(createInitialState(), context),
			).rejects.toThrow(/no matching edge/i);
		});
	});

	describe("checkpointing", () => {
		it("should checkpoint after each node execution", async () => {
			// Given: A simple linear graph
			const graph: GraphDefinition<TestState> = {
				edges: [
					{ from: "A", to: "B" },
					{ from: "B", to: "C" },
				],
				endNodes: ["C"],
				entryNode: "A",
				id: "checkpoint-graph",
				nodes: new Map([
					["A", { execute: async (s) => s, id: "A", name: "A" }],
					["B", { execute: async (s) => s, id: "B", name: "B" }],
					["C", { execute: async (s) => s, id: "C", name: "C" }],
				]),
			};

			// When: Executor runs
			const { GraphExecutor } = await import(
				"../../src/orchestration/executor"
			);
			const executor = new GraphExecutor(graph, checkpointer);
			const result = await executor.execute(createInitialState(), context);

			// Then: Should have 3 checkpoints (one per node)
			expect(result.checkpoints).toHaveLength(3);
			const allCheckpoints = await checkpointer.loadAll(
				result.finalState.conversationId,
			);
			expect(allCheckpoints).toHaveLength(3);
		});

		it("should include execution path in checkpoint", async () => {
			// Given: A graph that executes A -> B
			const graph: GraphDefinition<TestState> = {
				edges: [{ from: "A", to: "B" }],
				endNodes: ["B"],
				entryNode: "A",
				id: "path-graph",
				nodes: new Map([
					["A", { execute: async (s) => s, id: "A", name: "A" }],
					["B", { execute: async (s) => s, id: "B", name: "B" }],
				]),
			};

			// When: Executor runs
			const initialState = createInitialState();
			const { GraphExecutor } = await import(
				"../../src/orchestration/executor"
			);
			const executor = new GraphExecutor(graph, checkpointer);
			await executor.execute(initialState, context);

			// Then: Latest checkpoint should have full path
			const checkpoint = await checkpointer.load(initialState.conversationId);
			expect(checkpoint?.executionPath).toEqual(["A", "B"]);
		});
	});

	describe("timeout handling", () => {
		it("should handle node timeout", async () => {
			// Given: A node that exceeds timeout
			const slowNode: GraphNode<TestState> = {
				execute: async (state) => {
					await new Promise((resolve) => setTimeout(resolve, 500)); // Takes 500ms
					return state;
				},
				id: "slow",
				name: "Slow Node",
				timeout: 100, // 100ms timeout
			};

			const graph: GraphDefinition<TestState> = {
				edges: [],
				endNodes: ["slow"],
				entryNode: "slow",
				id: "timeout-graph",
				nodes: new Map([["slow", slowNode]]),
			};

			// When/Then: Should timeout with appropriate error
			const { GraphExecutor } = await import(
				"../../src/orchestration/executor"
			);
			const executor = new GraphExecutor(graph, checkpointer);
			const result = await executor.execute(createInitialState(), context);
			expect(result.status).toBe("timeout");
		});

		it("should use global timeout when node timeout not specified", async () => {
			// Given: A node without timeout and global config
			const slowNode: GraphNode<TestState> = {
				execute: async (state) => {
					await new Promise((resolve) => setTimeout(resolve, 200));
					return state;
				},
				id: "slow",
				name: "Slow Node",
			};

			const graph: GraphDefinition<TestState> = {
				edges: [],
				endNodes: ["slow"],
				entryNode: "slow",
				id: "global-timeout-graph",
				nodes: new Map([["slow", slowNode]]),
			};

			const config: ExecutorConfig = {
				defaultNodeTimeout: 100, // 100ms global timeout
			};

			// When/Then: Should use global timeout
			const { GraphExecutor } = await import(
				"../../src/orchestration/executor"
			);
			const executor = new GraphExecutor(graph, checkpointer, config);
			const result = await executor.execute(createInitialState(), context);
			expect(result.status).toBe("timeout");
		});
	});

	describe("retry logic", () => {
		it("should retry failed nodes according to policy", async () => {
			// Given: A node that fails twice then succeeds
			let attempts = 0;

			const flakeyNode: GraphNode<TestState> = {
				execute: async (state) => {
					attempts++;
					if (attempts < 3) {
						throw new Error("Transient failure");
					}
					return { ...state, data: { ...state.data, attempts } };
				},
				id: "flakey",
				name: "Flakey Node",
				retryPolicy: {
					backoffMs: 10,
					backoffMultiplier: 2,
					maxAttempts: 3,
				},
			};

			const graph: GraphDefinition<TestState> = {
				edges: [],
				endNodes: ["flakey"],
				entryNode: "flakey",
				id: "retry-graph",
				nodes: new Map([["flakey", flakeyNode]]),
			};

			// When: Executor runs with retry
			const { GraphExecutor } = await import(
				"../../src/orchestration/executor"
			);
			const executor = new GraphExecutor(graph, checkpointer);
			const result = await executor.execute(createInitialState(), context);

			// Then: Should succeed after retries
			expect(result.status).toBe("completed");
			expect(attempts).toBe(3);
			expect(result.finalState.data.attempts).toBe(3);
		});

		it("should fail after max retries exceeded", async () => {
			// Given: A node that always fails
			const failingNode: GraphNode<TestState> = {
				execute: async () => {
					throw new Error("Permanent failure");
				},
				id: "failing",
				name: "Always Fails",
				retryPolicy: {
					backoffMs: 10,
					maxAttempts: 3,
				},
			};

			const graph: GraphDefinition<TestState> = {
				edges: [],
				endNodes: ["failing"],
				entryNode: "failing",
				id: "fail-graph",
				nodes: new Map([["failing", failingNode]]),
			};

			// When/Then: Should fail after all retries
			const { GraphExecutor } = await import(
				"../../src/orchestration/executor"
			);
			const executor = new GraphExecutor(graph, checkpointer);
			const result = await executor.execute(createInitialState(), context);
			expect(result.status).toBe("error");
		});

		it("should apply exponential backoff between retries", async () => {
			// Given: A node with exponential backoff
			const timestamps: number[] = [];

			const backoffNode: GraphNode<TestState> = {
				execute: async () => {
					timestamps.push(Date.now());
					throw new Error("Fail to test backoff");
				},
				id: "backoff",
				name: "Backoff Node",
				retryPolicy: {
					backoffMs: 50,
					backoffMultiplier: 2,
					maxAttempts: 4,
					maxBackoffMs: 500,
				},
			};

			const graph: GraphDefinition<TestState> = {
				edges: [],
				endNodes: ["backoff"],
				entryNode: "backoff",
				id: "backoff-graph",
				nodes: new Map([["backoff", backoffNode]]),
			};

			// When: Executor runs
			const { GraphExecutor } = await import(
				"../../src/orchestration/executor"
			);
			const executor = new GraphExecutor(graph, checkpointer);
			await executor.execute(createInitialState(), context);

			// Then: Delays should follow exponential pattern
			const delays = timestamps.slice(1).map((t, i) => t - timestamps[i]);
			// First delay ~50ms, second ~100ms, third ~200ms (with jitter)
			expect(delays[0]).toBeGreaterThan(40);
			expect(delays[1]).toBeGreaterThan(80);
			expect(delays[2]).toBeGreaterThan(160);
		});
	});

	describe("state management", () => {
		it("should merge node output into state", async () => {
			// Given: Nodes that modify state
			const node1: GraphNode<TestState> = {
				execute: async (state) => ({
					...state,
					data: { ...state.data, field1: "value1" },
				}),
				id: "node1",
				name: "Node 1",
			};

			const node2: GraphNode<TestState> = {
				execute: async (state) => ({
					...state,
					data: { ...state.data, field2: "value2" },
				}),
				id: "node2",
				name: "Node 2",
			};

			const graph: GraphDefinition<TestState> = {
				edges: [{ from: "node1", to: "node2" }],
				endNodes: ["node2"],
				entryNode: "node1",
				id: "merge-graph",
				nodes: new Map([
					["node1", node1],
					["node2", node2],
				]),
			};

			// When: Executor runs
			const { GraphExecutor } = await import(
				"../../src/orchestration/executor"
			);
			const executor = new GraphExecutor(graph, checkpointer);
			const result = await executor.execute(createInitialState(), context);

			// Then: State should have both fields
			expect(result.finalState.data.field1).toBe("value1");
			expect(result.finalState.data.field2).toBe("value2");
		});

		it("should pass context to node execute function", async () => {
			// Given: A node that uses context
			let receivedContext: NodeContext | null = null;

			const contextNode: GraphNode<TestState> = {
				execute: async (state, ctx) => {
					receivedContext = ctx;
					return state;
				},
				id: "context",
				name: "Context Node",
			};

			const graph: GraphDefinition<TestState> = {
				edges: [],
				endNodes: ["context"],
				entryNode: "context",
				id: "context-graph",
				nodes: new Map([["context", contextNode]]),
			};

			// When: Executor runs
			const { GraphExecutor } = await import(
				"../../src/orchestration/executor"
			);
			const executor = new GraphExecutor(graph, checkpointer);
			await executor.execute(createInitialState(), context);

			// Then: Node should receive a child context derived from parent context
			// (createChildContext creates a new object with scoped logger, so we check key properties)
			expect(receivedContext).not.toBeNull();
			expect(receivedContext?.agent).toBe(context.agent);
			expect(receivedContext?.conversation).toBe(context.conversation);
			expect(receivedContext?.tools).toBe(context.tools);
			expect(receivedContext?.memory).toBe(context.memory);
		});
	});

	describe("resumption", () => {
		it("should resume execution from a specific node", async () => {
			// Given: A graph and existing checkpoint at node B
			const executionOrder: string[] = [];

			const createNode = (id: string): GraphNode<TestState> => ({
				execute: async (state) => {
					executionOrder.push(id);
					return { ...state, executedNodes: [...state.executedNodes, id] };
				},
				id,
				name: `Node ${id}`,
			});

			const graph: GraphDefinition<TestState> = {
				edges: [
					{ from: "A", to: "B" },
					{ from: "B", to: "C" },
				],
				endNodes: ["C"],
				entryNode: "A",
				id: "resume-graph",
				nodes: new Map([
					["A", createNode("A")],
					["B", createNode("B")],
					["C", createNode("C")],
				]),
			};

			// Setup: Save checkpoint at B
			const initialState = createInitialState();
			await checkpointer.save({
				conversationId: initialState.conversationId,
				executionPath: ["A", "B"],
				nodeId: "B",
				state: { ...initialState, executedNodes: ["A", "B"] },
			});

			// When: Resume from checkpoint
			const { GraphExecutor } = await import(
				"../../src/orchestration/executor"
			);
			const executor = new GraphExecutor(graph, checkpointer);
			const result = await executor.execute(
				initialState,
				context,
				"B", // Resume from B
			);

			// Then: Should only execute C (not A or B again)
			expect(executionOrder).toEqual(["C"]);
			expect(result.executionPath).toEqual(["A", "B", "C"]);
		});
	});

	describe("execution result", () => {
		it("should return complete execution result", async () => {
			// Given: A simple graph
			const graph: GraphDefinition<TestState> = {
				edges: [],
				endNodes: ["A"],
				entryNode: "A",
				id: "result-graph",
				nodes: new Map([
					["A", { execute: async (s) => s, id: "A", name: "A" }],
				]),
			};

			// When: Executor runs
			const initialState = createInitialState();
			const { GraphExecutor } = await import(
				"../../src/orchestration/executor"
			);
			const executor = new GraphExecutor(graph, checkpointer);
			const result = await executor.execute(initialState, context);

			// Then: Result should have all expected fields
			expect(result).toEqual(
				expect.objectContaining({
					checkpoints: expect.any(Array),
					duration: expect.any(Number),
					executionPath: expect.any(Array),
					finalState: expect.any(Object),
					status: "completed",
				}),
			);
			expect(result.duration).toBeGreaterThan(0);
		});
	});
});
