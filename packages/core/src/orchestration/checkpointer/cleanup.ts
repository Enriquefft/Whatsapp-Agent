/**
 * T102: Checkpoint cleanup
 *
 * Functions for managing checkpoint lifecycle and cleanup.
 */

import type { ConversationState } from '../../types/state.js';
import type { Checkpointer } from './interface.js';

/**
 * Result of a cleanup operation
 */
export interface CleanupResult {
  /** Number of checkpoints deleted */
  deleted: number;
  /** Duration of cleanup in milliseconds */
  durationMs: number;
  /** Any errors that occurred */
  errors: string[];
}

/**
 * Options for cleanup operations
 */
export interface CleanupOptions {
  /** Maximum age of checkpoints to keep (seconds) */
  maxAgeSeconds?: number;
  /** Delete in batches of this size */
  batchSize?: number;
  /** Log progress */
  onProgress?: (deleted: number, total: number) => void;
}

/**
 * Clean up expired checkpoints
 *
 * @example
 * ```typescript
 * const result = await cleanupExpiredCheckpoints(checkpointer, {
 *   maxAgeSeconds: 86400, // 1 day
 *   onProgress: (deleted, total) => {
 *     console.log(`Cleaned ${deleted}/${total} checkpoints`);
 *   },
 * });
 *
 * console.log(`Deleted ${result.deleted} checkpoints in ${result.durationMs}ms`);
 * ```
 */
export async function cleanupExpiredCheckpoints<S = ConversationState>(
  checkpointer: Checkpointer<S>,
  options: CleanupOptions = {}
): Promise<CleanupResult> {
  const { maxAgeSeconds = 86400, onProgress } = options;
  const errors: string[] = [];

  const start = performance.now();
  const olderThan = new Date(Date.now() - maxAgeSeconds * 1000);

  try {
    const deleted = await checkpointer.cleanup(olderThan);

    if (onProgress) {
      onProgress(deleted, deleted);
    }

    return {
      deleted,
      durationMs: Math.round(performance.now() - start),
      errors,
    };
  } catch (error) {
    errors.push((error as Error).message);
    return {
      deleted: 0,
      durationMs: Math.round(performance.now() - start),
      errors,
    };
  }
}

/**
 * Cleanup job state
 */
interface CleanupJob {
  timer: ReturnType<typeof setInterval>;
  running: boolean;
  lastRun: Date | null;
  lastResult: CleanupResult | null;
}

/** Active cleanup jobs */
const activeJobs = new Map<Checkpointer<any>, CleanupJob>();

/**
 * Start a periodic cleanup job
 *
 * @example
 * ```typescript
 * const job = startCheckpointCleanupJob(checkpointer, 60000, {
 *   maxAgeSeconds: 3600,
 * });
 *
 * // Later...
 * job.stop();
 * ```
 */
export function startCheckpointCleanupJob<S = ConversationState>(
  checkpointer: Checkpointer<S>,
  intervalMs: number,
  options: CleanupOptions = {}
): {
  stop: () => void;
  getLastResult: () => CleanupResult | null;
  isRunning: () => boolean;
} {
  // Stop existing job if any
  stopCheckpointCleanupJob(checkpointer);

  const job: CleanupJob = {
    timer: setInterval(async () => {
      if (job.running) return; // Prevent overlapping runs

      job.running = true;
      try {
        job.lastResult = await cleanupExpiredCheckpoints(checkpointer, options);
        job.lastRun = new Date();
      } catch (error) {
        console.error('Checkpoint cleanup job failed:', error);
      } finally {
        job.running = false;
      }
    }, intervalMs),
    running: false,
    lastRun: null,
    lastResult: null,
  };

  activeJobs.set(checkpointer, job);

  return {
    stop: () => stopCheckpointCleanupJob(checkpointer),
    getLastResult: () => job.lastResult,
    isRunning: () => job.running,
  };
}

/**
 * Stop a cleanup job for a checkpointer
 */
export function stopCheckpointCleanupJob<S = ConversationState>(
  checkpointer: Checkpointer<S>
): void {
  const job = activeJobs.get(checkpointer);
  if (job) {
    clearInterval(job.timer);
    activeJobs.delete(checkpointer);
  }
}

/**
 * Run cleanup once immediately
 */
export async function runCleanupNow<S = ConversationState>(
  checkpointer: Checkpointer<S>,
  options: CleanupOptions = {}
): Promise<CleanupResult> {
  return cleanupExpiredCheckpoints(checkpointer, options);
}

/**
 * Calculate cleanup schedule based on checkpoint volume
 */
export function calculateCleanupInterval(
  checkpointsPerHour: number,
  maxCheckpoints: number
): number {
  // If we generate many checkpoints, clean more frequently
  const hoursToFill = maxCheckpoints / (checkpointsPerHour || 1);
  // Clean when 20% full
  const hoursBeforeClean = hoursToFill * 0.2;
  // Convert to milliseconds, minimum 1 minute
  return Math.max(hoursBeforeClean * 60 * 60 * 1000, 60000);
}

/**
 * Retention policy configuration
 */
export interface RetentionPolicy {
  /** Maximum age in seconds */
  maxAgeSeconds: number;
  /** Maximum checkpoints per conversation */
  maxPerConversation?: number;
  /** Cleanup interval in milliseconds */
  cleanupIntervalMs: number;
}

/**
 * Common retention policies
 */
export const retentionPolicies = {
  /** Keep for 1 hour, clean every 10 minutes */
  shortTerm: {
    maxAgeSeconds: 3600,
    maxPerConversation: 10,
    cleanupIntervalMs: 600000,
  } as RetentionPolicy,

  /** Keep for 1 day, clean every hour */
  daily: {
    maxAgeSeconds: 86400,
    maxPerConversation: 100,
    cleanupIntervalMs: 3600000,
  } as RetentionPolicy,

  /** Keep for 7 days, clean every 6 hours */
  weekly: {
    maxAgeSeconds: 604800,
    maxPerConversation: 500,
    cleanupIntervalMs: 21600000,
  } as RetentionPolicy,

  /** Keep for 30 days, clean daily */
  monthly: {
    maxAgeSeconds: 2592000,
    maxPerConversation: 1000,
    cleanupIntervalMs: 86400000,
  } as RetentionPolicy,
};

/**
 * Apply a retention policy to a checkpointer
 */
export function applyRetentionPolicy<S = ConversationState>(
  checkpointer: Checkpointer<S>,
  policy: RetentionPolicy
): ReturnType<typeof startCheckpointCleanupJob> {
  return startCheckpointCleanupJob(checkpointer, policy.cleanupIntervalMs, {
    maxAgeSeconds: policy.maxAgeSeconds,
  });
}
