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

import { describe, it, expect, beforeEach, mock } from 'bun:test';

// These will be imported once implemented
import type {
  GraphNode,
  NodeContext,
} from '../../src/orchestration/node';
import type { GraphEdge } from '../../src/orchestration/edge';
import type { GraphDefinition } from '../../src/orchestration/graph';
import type {
  GraphExecutor,
  ExecutionResult,
  ExecutorConfig,
} from '../../src/orchestration/executor';
import type { Checkpointer } from '../../src/orchestration/checkpointer/interface';
import type { RetryPolicy } from '../../src/orchestration/retry';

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
  const checkpoints = new Map<string, Array<{ id: string; nodeId: string; state: TestState; createdAt: Date }>>();
  let idCounter = 0;

  return {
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
    async load(conversationId) {
      const records = checkpoints.get(conversationId) || [];
      return records.length > 0 ? records[records.length - 1] : null;
    },
    async loadAll(conversationId) {
      return checkpoints.get(conversationId) || [];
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
    async cleanup(olderThan) {
      let count = 0;
      for (const [convId, records] of checkpoints) {
        const filtered = records.filter((r) => r.createdAt >= olderThan);
        count += records.length - filtered.length;
        checkpoints.set(convId, filtered);
      }
      return count;
    },
  };
}

function createMockContext(): NodeContext {
  return {
    agent: {} as any,
    conversation: { id: 'test-conv' } as any,
    tools: [],
    memory: {} as any,
    logger: {
      info: mock(() => {}),
      warn: mock(() => {}),
      error: mock(() => {}),
      debug: mock(() => {}),
    } as any,
  };
}

function createInitialState(): TestState {
  return {
    conversationId: `conv-${Date.now()}`,
    currentNode: 'start',
    messages: [],
    data: {},
    executedNodes: [],
  };
}

describe('GraphExecutor', () => {
  let checkpointer: Checkpointer<TestState>;
  let context: NodeContext;

  beforeEach(() => {
    checkpointer = createMockCheckpointer();
    context = createMockContext();
  });

  describe('node execution order', () => {
    it('should execute nodes in topological order', async () => {
      // Given: A graph with nodes A -> B -> C
      const executionOrder: string[] = [];

      const nodeA: GraphNode<TestState> = {
        id: 'A',
        name: 'Node A',
        execute: async (state) => {
          executionOrder.push('A');
          return { ...state, executedNodes: [...state.executedNodes, 'A'] };
        },
      };

      const nodeB: GraphNode<TestState> = {
        id: 'B',
        name: 'Node B',
        execute: async (state) => {
          executionOrder.push('B');
          return { ...state, executedNodes: [...state.executedNodes, 'B'] };
        },
      };

      const nodeC: GraphNode<TestState> = {
        id: 'C',
        name: 'Node C',
        execute: async (state) => {
          executionOrder.push('C');
          return { ...state, executedNodes: [...state.executedNodes, 'C'] };
        },
      };

      const graph: GraphDefinition<TestState> = {
        id: 'test-graph',
        nodes: new Map([
          ['A', nodeA],
          ['B', nodeB],
          ['C', nodeC],
        ]),
        edges: [
          { from: 'A', to: 'B' },
          { from: 'B', to: 'C' },
        ],
        entryNode: 'A',
        endNodes: ['C'],
      };

      // When: Executor runs the graph
      const { GraphExecutor } = await import('../../src/orchestration/executor');
      const executor = new GraphExecutor(graph, checkpointer);
      const result = await executor.execute(createInitialState(), context);

      // Then: Nodes should execute in order A -> B -> C
      expect(executionOrder).toEqual(['A', 'B', 'C']);
      expect(result.executionPath).toEqual(['A', 'B', 'C']);
      expect(result.status).toBe('completed');
    });

    it('should handle diamond dependency graph', async () => {
      // Given: A diamond graph: A -> (B, C) -> D
      //        A
      //       / \
      //      B   C
      //       \ /
      //        D
      const executionOrder: string[] = [];

      const createNode = (id: string): GraphNode<TestState> => ({
        id,
        name: `Node ${id}`,
        execute: async (state) => {
          executionOrder.push(id);
          return { ...state, executedNodes: [...state.executedNodes, id] };
        },
      });

      const graph: GraphDefinition<TestState> = {
        id: 'diamond-graph',
        nodes: new Map([
          ['A', createNode('A')],
          ['B', createNode('B')],
          ['C', createNode('C')],
          ['D', createNode('D')],
        ]),
        edges: [
          { from: 'A', to: 'B' },
          { from: 'A', to: 'C' },
          { from: 'B', to: 'D' },
          { from: 'C', to: 'D' },
        ],
        entryNode: 'A',
        endNodes: ['D'],
      };

      // When: Executor runs the graph
      const { GraphExecutor } = await import('../../src/orchestration/executor');
      const executor = new GraphExecutor(graph, checkpointer);
      const result = await executor.execute(createInitialState(), context);

      // Then: A should be first, D should be last, B and C in between
      expect(executionOrder[0]).toBe('A');
      expect(executionOrder[3]).toBe('D');
      expect(executionOrder.slice(1, 3).sort()).toEqual(['B', 'C']);
    });
  });

  describe('edge condition evaluation', () => {
    it('should evaluate edge conditions correctly', async () => {
      // Given: A graph with conditional routing based on intent
      const classifyNode: GraphNode<TestState> = {
        id: 'classify',
        name: 'Classify Intent',
        execute: async (state) => ({
          ...state,
          data: { ...state.data, intent: 'question' },
        }),
      };

      const questionNode: GraphNode<TestState> = {
        id: 'question',
        name: 'Handle Question',
        execute: async (state) => ({
          ...state,
          executedNodes: [...state.executedNodes, 'question'],
        }),
      };

      const greetingNode: GraphNode<TestState> = {
        id: 'greeting',
        name: 'Handle Greeting',
        execute: async (state) => ({
          ...state,
          executedNodes: [...state.executedNodes, 'greeting'],
        }),
      };

      const graph: GraphDefinition<TestState> = {
        id: 'conditional-graph',
        nodes: new Map([
          ['classify', classifyNode],
          ['question', questionNode],
          ['greeting', greetingNode],
        ]),
        edges: [
          {
            from: 'classify',
            to: 'question',
            condition: (state) => state.data.intent === 'question',
          },
          {
            from: 'classify',
            to: 'greeting',
            condition: (state) => state.data.intent === 'greeting',
          },
        ],
        entryNode: 'classify',
        endNodes: ['question', 'greeting'],
      };

      // When: Executor runs with a question intent
      const { GraphExecutor } = await import('../../src/orchestration/executor');
      const executor = new GraphExecutor(graph, checkpointer);
      const result = await executor.execute(createInitialState(), context);

      // Then: Should route to question handler
      expect(result.executionPath).toEqual(['classify', 'question']);
      expect(result.finalState.executedNodes).toContain('question');
      expect(result.finalState.executedNodes).not.toContain('greeting');
    });

    it('should select higher priority edge when multiple conditions match', async () => {
      // Given: Multiple edges with overlapping conditions
      const node: GraphNode<TestState> = {
        id: 'start',
        name: 'Start',
        execute: async (state) => ({ ...state, data: { value: 10 } }),
      };

      const graph: GraphDefinition<TestState> = {
        id: 'priority-graph',
        nodes: new Map([
          ['start', node],
          ['high', { id: 'high', name: 'High', execute: async (s) => s }],
          ['low', { id: 'low', name: 'Low', execute: async (s) => s }],
        ]),
        edges: [
          {
            from: 'start',
            to: 'high',
            condition: (state) => (state.data.value as number) > 5,
            priority: 10,
          },
          {
            from: 'start',
            to: 'low',
            condition: (state) => (state.data.value as number) > 0,
            priority: 1,
          },
        ],
        entryNode: 'start',
        endNodes: ['high', 'low'],
      };

      // When: Both conditions match
      const { GraphExecutor } = await import('../../src/orchestration/executor');
      const executor = new GraphExecutor(graph, checkpointer);
      const result = await executor.execute(createInitialState(), context);

      // Then: Higher priority edge should be selected
      expect(result.executionPath).toEqual(['start', 'high']);
    });

    it('should throw error when no edge condition matches and no default', async () => {
      // Given: A graph where no edge conditions match
      const graph: GraphDefinition<TestState> = {
        id: 'no-match-graph',
        nodes: new Map([
          [
            'start',
            {
              id: 'start',
              name: 'Start',
              execute: async (state) => state,
            },
          ],
          [
            'unreachable',
            {
              id: 'unreachable',
              name: 'Unreachable',
              execute: async (state) => state,
            },
          ],
        ]),
        edges: [
          {
            from: 'start',
            to: 'unreachable',
            condition: () => false, // Never matches
          },
        ],
        entryNode: 'start',
        endNodes: ['unreachable'],
      };

      // When/Then: Execution should fail
      const { GraphExecutor } = await import('../../src/orchestration/executor');
      const executor = new GraphExecutor(graph, checkpointer);
      await expect(executor.execute(createInitialState(), context))
        .rejects.toThrow(/no matching edge/i);
    });
  });

  describe('checkpointing', () => {
    it('should checkpoint after each node execution', async () => {
      // Given: A simple linear graph
      const graph: GraphDefinition<TestState> = {
        id: 'checkpoint-graph',
        nodes: new Map([
          ['A', { id: 'A', name: 'A', execute: async (s) => s }],
          ['B', { id: 'B', name: 'B', execute: async (s) => s }],
          ['C', { id: 'C', name: 'C', execute: async (s) => s }],
        ]),
        edges: [
          { from: 'A', to: 'B' },
          { from: 'B', to: 'C' },
        ],
        entryNode: 'A',
        endNodes: ['C'],
      };

      // When: Executor runs
      const { GraphExecutor } = await import('../../src/orchestration/executor');
      const executor = new GraphExecutor(graph, checkpointer);
      const result = await executor.execute(createInitialState(), context);

      // Then: Should have 3 checkpoints (one per node)
      expect(result.checkpoints).toHaveLength(3);
      const allCheckpoints = await checkpointer.loadAll(result.finalState.conversationId);
      expect(allCheckpoints).toHaveLength(3);
    });

    it('should include execution path in checkpoint', async () => {
      // Given: A graph that executes A -> B
      const graph: GraphDefinition<TestState> = {
        id: 'path-graph',
        nodes: new Map([
          ['A', { id: 'A', name: 'A', execute: async (s) => s }],
          ['B', { id: 'B', name: 'B', execute: async (s) => s }],
        ]),
        edges: [{ from: 'A', to: 'B' }],
        entryNode: 'A',
        endNodes: ['B'],
      };

      // When: Executor runs
      const initialState = createInitialState();
      const { GraphExecutor } = await import('../../src/orchestration/executor');
      const executor = new GraphExecutor(graph, checkpointer);
      await executor.execute(initialState, context);

      // Then: Latest checkpoint should have full path
      const checkpoint = await checkpointer.load(initialState.conversationId);
      expect(checkpoint!.executionPath).toEqual(['A', 'B']);
    });
  });

  describe('timeout handling', () => {
    it('should handle node timeout', async () => {
      // Given: A node that exceeds timeout
      const slowNode: GraphNode<TestState> = {
        id: 'slow',
        name: 'Slow Node',
        timeout: 100, // 100ms timeout
        execute: async (state) => {
          await new Promise((resolve) => setTimeout(resolve, 500)); // Takes 500ms
          return state;
        },
      };

      const graph: GraphDefinition<TestState> = {
        id: 'timeout-graph',
        nodes: new Map([['slow', slowNode]]),
        edges: [],
        entryNode: 'slow',
        endNodes: ['slow'],
      };

      // When/Then: Should timeout with appropriate error
      const { GraphExecutor } = await import('../../src/orchestration/executor');
      const executor = new GraphExecutor(graph, checkpointer);
      const result = await executor.execute(createInitialState(), context);
      expect(result.status).toBe('timeout');
    });

    it('should use global timeout when node timeout not specified', async () => {
      // Given: A node without timeout and global config
      const slowNode: GraphNode<TestState> = {
        id: 'slow',
        name: 'Slow Node',
        execute: async (state) => {
          await new Promise((resolve) => setTimeout(resolve, 200));
          return state;
        },
      };

      const graph: GraphDefinition<TestState> = {
        id: 'global-timeout-graph',
        nodes: new Map([['slow', slowNode]]),
        edges: [],
        entryNode: 'slow',
        endNodes: ['slow'],
      };

      const config: ExecutorConfig = {
        defaultNodeTimeout: 100, // 100ms global timeout
      };

      // When/Then: Should use global timeout
      const { GraphExecutor } = await import('../../src/orchestration/executor');
      const executor = new GraphExecutor(graph, checkpointer, config);
      const result = await executor.execute(createInitialState(), context);
      expect(result.status).toBe('timeout');
    });
  });

  describe('retry logic', () => {
    it('should retry failed nodes according to policy', async () => {
      // Given: A node that fails twice then succeeds
      let attempts = 0;

      const flakeyNode: GraphNode<TestState> = {
        id: 'flakey',
        name: 'Flakey Node',
        retryPolicy: {
          maxAttempts: 3,
          backoffMs: 10,
          backoffMultiplier: 2,
        },
        execute: async (state) => {
          attempts++;
          if (attempts < 3) {
            throw new Error('Transient failure');
          }
          return { ...state, data: { ...state.data, attempts } };
        },
      };

      const graph: GraphDefinition<TestState> = {
        id: 'retry-graph',
        nodes: new Map([['flakey', flakeyNode]]),
        edges: [],
        entryNode: 'flakey',
        endNodes: ['flakey'],
      };

      // When: Executor runs with retry
      const { GraphExecutor } = await import('../../src/orchestration/executor');
      const executor = new GraphExecutor(graph, checkpointer);
      const result = await executor.execute(createInitialState(), context);

      // Then: Should succeed after retries
      expect(result.status).toBe('completed');
      expect(attempts).toBe(3);
      expect(result.finalState.data.attempts).toBe(3);
    });

    it('should fail after max retries exceeded', async () => {
      // Given: A node that always fails
      const failingNode: GraphNode<TestState> = {
        id: 'failing',
        name: 'Always Fails',
        retryPolicy: {
          maxAttempts: 3,
          backoffMs: 10,
        },
        execute: async () => {
          throw new Error('Permanent failure');
        },
      };

      const graph: GraphDefinition<TestState> = {
        id: 'fail-graph',
        nodes: new Map([['failing', failingNode]]),
        edges: [],
        entryNode: 'failing',
        endNodes: ['failing'],
      };

      // When/Then: Should fail after all retries
      const { GraphExecutor } = await import('../../src/orchestration/executor');
      const executor = new GraphExecutor(graph, checkpointer);
      const result = await executor.execute(createInitialState(), context);
      expect(result.status).toBe('error');
    });

    it('should apply exponential backoff between retries', async () => {
      // Given: A node with exponential backoff
      const timestamps: number[] = [];

      const backoffNode: GraphNode<TestState> = {
        id: 'backoff',
        name: 'Backoff Node',
        retryPolicy: {
          maxAttempts: 4,
          backoffMs: 50,
          backoffMultiplier: 2,
          maxBackoffMs: 500,
        },
        execute: async () => {
          timestamps.push(Date.now());
          throw new Error('Fail to test backoff');
        },
      };

      const graph: GraphDefinition<TestState> = {
        id: 'backoff-graph',
        nodes: new Map([['backoff', backoffNode]]),
        edges: [],
        entryNode: 'backoff',
        endNodes: ['backoff'],
      };

      // When: Executor runs
      const { GraphExecutor } = await import('../../src/orchestration/executor');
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

  describe('state management', () => {
    it('should merge node output into state', async () => {
      // Given: Nodes that modify state
      const node1: GraphNode<TestState> = {
        id: 'node1',
        name: 'Node 1',
        execute: async (state) => ({
          ...state,
          data: { ...state.data, field1: 'value1' },
        }),
      };

      const node2: GraphNode<TestState> = {
        id: 'node2',
        name: 'Node 2',
        execute: async (state) => ({
          ...state,
          data: { ...state.data, field2: 'value2' },
        }),
      };

      const graph: GraphDefinition<TestState> = {
        id: 'merge-graph',
        nodes: new Map([
          ['node1', node1],
          ['node2', node2],
        ]),
        edges: [{ from: 'node1', to: 'node2' }],
        entryNode: 'node1',
        endNodes: ['node2'],
      };

      // When: Executor runs
      const { GraphExecutor } = await import('../../src/orchestration/executor');
      const executor = new GraphExecutor(graph, checkpointer);
      const result = await executor.execute(createInitialState(), context);

      // Then: State should have both fields
      expect(result.finalState.data.field1).toBe('value1');
      expect(result.finalState.data.field2).toBe('value2');
    });

    it('should pass context to node execute function', async () => {
      // Given: A node that uses context
      let receivedContext: NodeContext | null = null;

      const contextNode: GraphNode<TestState> = {
        id: 'context',
        name: 'Context Node',
        execute: async (state, ctx) => {
          receivedContext = ctx;
          return state;
        },
      };

      const graph: GraphDefinition<TestState> = {
        id: 'context-graph',
        nodes: new Map([['context', contextNode]]),
        edges: [],
        entryNode: 'context',
        endNodes: ['context'],
      };

      // When: Executor runs
      const { GraphExecutor } = await import('../../src/orchestration/executor');
      const executor = new GraphExecutor(graph, checkpointer);
      await executor.execute(createInitialState(), context);

      // Then: Node should receive a child context derived from parent context
      // (createChildContext creates a new object with scoped logger, so we check key properties)
      expect(receivedContext).not.toBeNull();
      expect(receivedContext!.agent).toBe(context.agent);
      expect(receivedContext!.conversation).toBe(context.conversation);
      expect(receivedContext!.tools).toBe(context.tools);
      expect(receivedContext!.memory).toBe(context.memory);
    });
  });

  describe('resumption', () => {
    it('should resume execution from a specific node', async () => {
      // Given: A graph and existing checkpoint at node B
      const executionOrder: string[] = [];

      const createNode = (id: string): GraphNode<TestState> => ({
        id,
        name: `Node ${id}`,
        execute: async (state) => {
          executionOrder.push(id);
          return { ...state, executedNodes: [...state.executedNodes, id] };
        },
      });

      const graph: GraphDefinition<TestState> = {
        id: 'resume-graph',
        nodes: new Map([
          ['A', createNode('A')],
          ['B', createNode('B')],
          ['C', createNode('C')],
        ]),
        edges: [
          { from: 'A', to: 'B' },
          { from: 'B', to: 'C' },
        ],
        entryNode: 'A',
        endNodes: ['C'],
      };

      // Setup: Save checkpoint at B
      const initialState = createInitialState();
      await checkpointer.save({
        conversationId: initialState.conversationId,
        nodeId: 'B',
        state: { ...initialState, executedNodes: ['A', 'B'] },
        executionPath: ['A', 'B'],
      });

      // When: Resume from checkpoint
      const { GraphExecutor } = await import('../../src/orchestration/executor');
      const executor = new GraphExecutor(graph, checkpointer);
      const result = await executor.execute(
        initialState,
        context,
        'B' // Resume from B
      );

      // Then: Should only execute C (not A or B again)
      expect(executionOrder).toEqual(['C']);
      expect(result.executionPath).toEqual(['A', 'B', 'C']);
    });
  });

  describe('execution result', () => {
    it('should return complete execution result', async () => {
      // Given: A simple graph
      const graph: GraphDefinition<TestState> = {
        id: 'result-graph',
        nodes: new Map([
          ['A', { id: 'A', name: 'A', execute: async (s) => s }],
        ]),
        edges: [],
        entryNode: 'A',
        endNodes: ['A'],
      };

      // When: Executor runs
      const initialState = createInitialState();
      const { GraphExecutor } = await import('../../src/orchestration/executor');
      const executor = new GraphExecutor(graph, checkpointer);
      const result = await executor.execute(initialState, context);

      // Then: Result should have all expected fields
      expect(result).toEqual(
        expect.objectContaining({
          finalState: expect.any(Object),
          executionPath: expect.any(Array),
          checkpoints: expect.any(Array),
          duration: expect.any(Number),
          status: 'completed',
        })
      );
      expect(result.duration).toBeGreaterThan(0);
    });
  });
});
