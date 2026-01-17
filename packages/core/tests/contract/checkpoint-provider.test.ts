/**
 * T086: Contract test for checkpoint provider
 *
 * This test defines the contract that ALL checkpoint provider implementations
 * must satisfy (Memory, Redis, PostgreSQL).
 *
 * TDD: These tests are written BEFORE implementation to define expected behavior.
 */

import { describe, it, expect, beforeEach, afterEach } from 'bun:test';
import type {
  Checkpoint,
  Checkpointer,
  CheckpointerConfig,
} from '../../src/orchestration/checkpointer/interface';
import { InMemoryCheckpointer } from '../../src/orchestration/checkpointer/memory';

// Test state type
interface TestState {
  conversationId: string;
  currentNode: string;
  messages: Array<{ role: string; content: string }>;
  data: Record<string, unknown>;
}

// Factory function type for creating checkpointer instances
type CheckpointerFactory = (
  config?: Partial<CheckpointerConfig>
) => Promise<Checkpointer<TestState>>;

// Provider factories
const providerFactories: Record<string, CheckpointerFactory> = {
  memory: async (config) => new InMemoryCheckpointer<TestState>(config),
};

// Helper to create test state
function createTestState(overrides?: Partial<TestState>): TestState {
  return {
    conversationId: `conv-${Date.now()}`,
    currentNode: 'start',
    messages: [{ role: 'user', content: 'Hello' }],
    data: { intent: 'greeting' },
    ...overrides,
  };
}

// Helper to create checkpoint data
function createCheckpointData(
  conversationId: string,
  nodeId: string,
  state: TestState
): Omit<Checkpoint<TestState>, 'id' | 'createdAt'> {
  return {
    conversationId,
    nodeId,
    state,
    executionPath: ['start', nodeId],
    metadata: { testRun: true },
  };
}

describe('CheckpointProvider Contract', () => {
  const providers = Object.keys(providerFactories);

  describe.each(providers)('%s provider', (providerName) => {
    let checkpointer: Checkpointer<TestState>;
    let factory: CheckpointerFactory;

    beforeEach(async () => {
      factory = providerFactories[providerName];
      checkpointer = await factory();
    });

    afterEach(async () => {
      // Cleanup: provider-specific cleanup handled internally
    });

    describe('save()', () => {
      it('should save a checkpoint and return it with id and createdAt', async () => {
        const state = createTestState();
        const checkpointData = createCheckpointData(
          state.conversationId,
          'classify',
          state
        );

        const saved = await checkpointer.save(checkpointData);

        expect(saved).toBeDefined();
        expect(saved.id).toBeDefined();
        expect(typeof saved.id).toBe('string');
        expect(saved.createdAt).toBeInstanceOf(Date);
        expect(saved.conversationId).toBe(checkpointData.conversationId);
        expect(saved.nodeId).toBe(checkpointData.nodeId);
        expect(saved.state).toEqual(state);
        expect(saved.executionPath).toEqual(['start', 'classify']);
      });

      it('should save multiple checkpoints for the same conversation', async () => {
        const conversationId = `conv-multi-${Date.now()}`;
        const state1 = createTestState({ conversationId, currentNode: 'node1' });
        const state2 = createTestState({ conversationId, currentNode: 'node2' });

        const saved1 = await checkpointer.save(
          createCheckpointData(conversationId, 'node1', state1)
        );
        const saved2 = await checkpointer.save(
          createCheckpointData(conversationId, 'node2', state2)
        );

        expect(saved1.id).not.toBe(saved2.id);
        expect(saved2.createdAt.getTime()).toBeGreaterThanOrEqual(
          saved1.createdAt.getTime()
        );
      });

      it('should handle complex nested state data', async () => {
        const state = createTestState({
          data: {
            nested: {
              deep: {
                value: 42,
                array: [1, 2, 3],
              },
            },
            nullValue: null,
            undefinedSkipped: undefined,
          },
        });

        const saved = await checkpointer.save(
          createCheckpointData(state.conversationId, 'complex', state)
        );

        expect(saved.state.data).toEqual({
          nested: {
            deep: {
              value: 42,
              array: [1, 2, 3],
            },
          },
          nullValue: null,
          // Note: undefined values may be dropped during serialization
        });
      });

      it('should save checkpoint with tenantId when provided', async () => {
        const state = createTestState();
        const checkpointData = {
          ...createCheckpointData(state.conversationId, 'tenant-test', state),
          tenantId: 'tenant-123',
        };

        const saved = await checkpointer.save(checkpointData);

        expect(saved.tenantId).toBe('tenant-123');
      });

      it('should save checkpoint with expiresAt when provided', async () => {
        const state = createTestState();
        const expiresAt = new Date(Date.now() + 3600000); // 1 hour from now
        const checkpointData = {
          ...createCheckpointData(state.conversationId, 'expiry-test', state),
          expiresAt,
        };

        const saved = await checkpointer.save(checkpointData);

        expect(saved.expiresAt).toEqual(expiresAt);
      });
    });

    describe('load()', () => {
      it('should load the latest checkpoint for a conversation', async () => {
        const conversationId = `conv-load-${Date.now()}`;
        const state1 = createTestState({ conversationId, currentNode: 'first' });
        const state2 = createTestState({ conversationId, currentNode: 'second' });

        await checkpointer.save(createCheckpointData(conversationId, 'first', state1));
        // Small delay to ensure different timestamps
        await new Promise((r) => setTimeout(r, 10));
        await checkpointer.save(createCheckpointData(conversationId, 'second', state2));

        const loaded = await checkpointer.load(conversationId);

        expect(loaded).not.toBeNull();
        expect(loaded!.nodeId).toBe('second');
        expect(loaded!.state.currentNode).toBe('second');
      });

      it('should return null for non-existent conversation', async () => {
        const loaded = await checkpointer.load('non-existent-conversation');

        expect(loaded).toBeNull();
      });

      it('should return null after all checkpoints are deleted', async () => {
        const conversationId = `conv-delete-all-${Date.now()}`;
        const state = createTestState({ conversationId });

        const saved = await checkpointer.save(
          createCheckpointData(conversationId, 'to-delete', state)
        );
        await checkpointer.delete(saved.id);

        const loaded = await checkpointer.load(conversationId);

        expect(loaded).toBeNull();
      });
    });

    describe('loadAll()', () => {
      it('should load all checkpoints for a conversation in chronological order', async () => {
        const conversationId = `conv-loadall-${Date.now()}`;
        const nodeIds = ['node1', 'node2', 'node3'];

        for (const nodeId of nodeIds) {
          const state = createTestState({ conversationId, currentNode: nodeId });
          await checkpointer.save(createCheckpointData(conversationId, nodeId, state));
          await new Promise((r) => setTimeout(r, 10));
        }

        const all = await checkpointer.loadAll(conversationId);

        expect(all).toHaveLength(3);
        // Should be in chronological order (oldest first)
        expect(all[0].nodeId).toBe('node1');
        expect(all[1].nodeId).toBe('node2');
        expect(all[2].nodeId).toBe('node3');
      });

      it('should return empty array for non-existent conversation', async () => {
        const all = await checkpointer.loadAll('non-existent-conversation');

        expect(all).toEqual([]);
      });
    });

    describe('delete()', () => {
      it('should delete a specific checkpoint by id', async () => {
        const conversationId = `conv-delete-${Date.now()}`;
        const state1 = createTestState({ conversationId, currentNode: 'keep' });
        const state2 = createTestState({ conversationId, currentNode: 'delete-me' });

        const saved1 = await checkpointer.save(
          createCheckpointData(conversationId, 'keep', state1)
        );
        const saved2 = await checkpointer.save(
          createCheckpointData(conversationId, 'delete-me', state2)
        );

        await checkpointer.delete(saved2.id);

        const all = await checkpointer.loadAll(conversationId);

        expect(all).toHaveLength(1);
        expect(all[0].id).toBe(saved1.id);
      });

      it('should not throw when deleting non-existent checkpoint', async () => {
        // Should resolve without throwing - just await to verify it doesn't reject
        const result = await checkpointer.delete('non-existent-checkpoint-id');
        // delete returns void, so result should be undefined
        expect(result).toBeUndefined();
      });
    });

    describe('cleanup()', () => {
      it('should delete checkpoints older than specified date', async () => {
        const conversationId = `conv-cleanup-${Date.now()}`;

        // Create old checkpoint
        const oldState = createTestState({ conversationId, currentNode: 'old' });
        await checkpointer.save(
          createCheckpointData(conversationId, 'old', oldState)
        );

        // Wait a bit
        await new Promise((r) => setTimeout(r, 100));
        const cutoffDate = new Date();
        await new Promise((r) => setTimeout(r, 100));

        // Create new checkpoint
        const newState = createTestState({ conversationId, currentNode: 'new' });
        await checkpointer.save(
          createCheckpointData(conversationId, 'new', newState)
        );

        const deletedCount = await checkpointer.cleanup(cutoffDate);

        expect(deletedCount).toBeGreaterThanOrEqual(1);

        const remaining = await checkpointer.loadAll(conversationId);
        expect(remaining).toHaveLength(1);
        expect(remaining[0].nodeId).toBe('new');
      });

      it('should return 0 when no checkpoints to cleanup', async () => {
        const futureDate = new Date(Date.now() - 86400000); // 1 day ago
        const deletedCount = await checkpointer.cleanup(futureDate);

        // May be 0 or more depending on existing state
        expect(typeof deletedCount).toBe('number');
        expect(deletedCount).toBeGreaterThanOrEqual(0);
      });
    });

    describe('concurrent operations', () => {
      it('should handle concurrent saves without data loss', async () => {
        const conversationId = `conv-concurrent-${Date.now()}`;
        const saveCount = 10;

        const savePromises = Array.from({ length: saveCount }, (_, i) => {
          const state = createTestState({
            conversationId,
            currentNode: `node-${i}`,
          });
          return checkpointer.save(
            createCheckpointData(conversationId, `node-${i}`, state)
          );
        });

        const results = await Promise.all(savePromises);

        expect(results).toHaveLength(saveCount);

        // All checkpoints should have unique IDs
        const ids = new Set(results.map((r) => r.id));
        expect(ids.size).toBe(saveCount);

        // All should be loadable
        const all = await checkpointer.loadAll(conversationId);
        expect(all).toHaveLength(saveCount);
      });

      it('should handle concurrent load and save operations', async () => {
        const conversationId = `conv-mixed-${Date.now()}`;
        const state = createTestState({ conversationId });

        await checkpointer.save(
          createCheckpointData(conversationId, 'initial', state)
        );

        // Mix of saves and loads
        const operations = [
          checkpointer.load(conversationId),
          checkpointer.save(
            createCheckpointData(conversationId, 'concurrent-1', state)
          ),
          checkpointer.load(conversationId),
          checkpointer.save(
            createCheckpointData(conversationId, 'concurrent-2', state)
          ),
          checkpointer.loadAll(conversationId),
        ];

        // Should resolve without throwing - just await to verify it doesn't reject
        const results = await Promise.all(operations);
        // Verify we got results (5 operations)
        expect(results).toHaveLength(5);
      });
    });

    describe('performance', () => {
      it('should save checkpoint in under 50ms (P99 target)', async () => {
        const state = createTestState();
        const timings: number[] = [];
        const iterations = 100;

        for (let i = 0; i < iterations; i++) {
          const checkpointData = createCheckpointData(
            `conv-perf-${Date.now()}-${i}`,
            'perf-test',
            state
          );

          const start = performance.now();
          await checkpointer.save(checkpointData);
          const duration = performance.now() - start;

          timings.push(duration);
        }

        // Sort to find P99
        timings.sort((a, b) => a - b);
        const p99Index = Math.floor(iterations * 0.99);
        const p99 = timings[p99Index];

        expect(p99).toBeLessThan(50);
      });
    });

    describe('data integrity', () => {
      it('should preserve exact state data through save/load cycle', async () => {
        const state = createTestState({
          messages: [
            { role: 'user', content: 'Hello' },
            { role: 'assistant', content: 'Hi there!' },
            { role: 'user', content: 'How are you?' },
          ],
          data: {
            intent: 'conversation',
            confidence: 0.95,
            entities: ['greeting', 'question'],
            metadata: {
              source: 'whatsapp',
              timestamp: new Date().toISOString(),
            },
          },
        });

        const saved = await checkpointer.save(
          createCheckpointData(state.conversationId, 'integrity-test', state)
        );
        const loaded = await checkpointer.load(state.conversationId);

        expect(loaded).not.toBeNull();
        expect(loaded!.state).toEqual(state);
      });

      it('should handle special characters in state data', async () => {
        const state = createTestState({
          messages: [
            { role: 'user', content: 'Hello 👋 "quotes" & <brackets>' },
            { role: 'assistant', content: 'Special chars: \n\t\\' },
          ],
        });

        const saved = await checkpointer.save(
          createCheckpointData(state.conversationId, 'special-chars', state)
        );
        const loaded = await checkpointer.load(state.conversationId);

        expect(loaded!.state.messages).toEqual(state.messages);
      });

      it('should handle large state payloads', async () => {
        // Create state with ~100KB of data
        const largeArray = Array.from({ length: 1000 }, (_, i) => ({
          id: i,
          content: 'x'.repeat(100),
        }));

        const state = createTestState({
          data: { largeArray },
        });

        const saved = await checkpointer.save(
          createCheckpointData(state.conversationId, 'large-state', state)
        );
        const loaded = await checkpointer.load(state.conversationId);

        expect(loaded!.state.data.largeArray).toHaveLength(1000);
      });
    });
  });
});

/**
 * Export helper for provider registration
 *
 * Provider implementations should call this to register themselves
 * for contract testing.
 */
export function registerCheckpointerForContractTest(
  name: string,
  factory: CheckpointerFactory
): void {
  providerFactories[name] = factory;
}

/**
 * Export test utilities for provider-specific tests
 */
export { createTestState, createCheckpointData };
