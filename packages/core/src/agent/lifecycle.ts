/**
 * Agent Lifecycle Manager
 * Manages agent startup, shutdown, and state
 */

import type { Agent } from "../types/agent.js";

export type AgentState = "uninitialized" | "starting" | "running" | "stopping" | "stopped";

export interface LifecycleHooks {
  onStart?: () => Promise<void>;
  onStop?: () => Promise<void>;
  onError?: (error: Error) => Promise<void>;
}

/**
 * Agent lifecycle manager
 */
export class LifecycleManager {
  private state: AgentState = "uninitialized";
  private hooks: LifecycleHooks = {};

  constructor(hooks?: LifecycleHooks) {
    if (hooks) {
      this.hooks = hooks;
    }
  }

  /**
   * Start the agent
   */
  async start(): Promise<void> {
    if (this.state === "running") {
      throw new Error("Agent is already running");
    }

    if (this.state === "starting") {
      throw new Error("Agent is already starting");
    }

    this.state = "starting";

    try {
      // Call onStart hook
      if (this.hooks.onStart) {
        await this.hooks.onStart();
      }

      this.state = "running";
    } catch (error) {
      this.state = "stopped";

      if (this.hooks.onError && error instanceof Error) {
        await this.hooks.onError(error);
      }

      throw error;
    }
  }

  /**
   * Stop the agent
   */
  async stop(): Promise<void> {
    if (this.state === "stopped") {
      return; // Already stopped
    }

    if (this.state === "stopping") {
      throw new Error("Agent is already stopping");
    }

    this.state = "stopping";

    try {
      // Call onStop hook
      if (this.hooks.onStop) {
        await this.hooks.onStop();
      }

      this.state = "stopped";
    } catch (error) {
      this.state = "stopped";

      if (this.hooks.onError && error instanceof Error) {
        await this.hooks.onError(error);
      }

      throw error;
    }
  }

  /**
   * Dispose of the agent and clean up resources
   */
  async dispose(): Promise<void> {
    await this.stop();
  }

  /**
   * Get current agent state
   */
  getState(): AgentState {
    return this.state;
  }

  /**
   * Check if agent is running
   */
  isRunning(): boolean {
    return this.state === "running";
  }
}

/**
 * Create a lifecycle manager for an agent
 *
 * @param agent - Agent instance (currently unused but kept for API compatibility)
 * @param hooks - Optional lifecycle hooks
 * @returns Lifecycle manager
 *
 * @example
 * ```typescript
 * const lifecycle = createLifecycleManager(agent, {
 *   onStart: async () => {
 *     console.log("Agent started");
 *   },
 *   onStop: async () => {
 *     console.log("Agent stopped");
 *   },
 * });
 *
 * await lifecycle.start();
 * // ... agent is running
 * await lifecycle.stop();
 * ```
 */
export function createLifecycleManager(agent: Agent, hooks?: LifecycleHooks): LifecycleManager {
  void agent; // Mark as intentionally unused for API compatibility
  return new LifecycleManager(hooks);
}
