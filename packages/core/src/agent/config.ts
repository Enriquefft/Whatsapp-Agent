/**
 * Agent Configuration Utilities
 * Dev mode detection and configuration helpers
 */

import type { AgentConfig } from "../types/agent.js";

/**
 * Detect if running in development mode
 * Checks for:
 * - NODE_ENV=development
 * - Ollama model usage
 * - No Kapso configuration
 */
export function isDevMode(config: AgentConfig): boolean {
  // Check environment
  if (process.env.NODE_ENV === "development") {
    return true;
  }

  // Check if Kapso is not configured (local development)
  if (!config.kapso) {
    return true;
  }

  return false;
}

/**
 * Detect if running in production mode
 */
export function isProdMode(config: AgentConfig): boolean {
  return !isDevMode(config);
}

/**
 * Get recommended configuration for dev mode
 */
export function getDevModeDefaults(): Partial<AgentConfig> {
  return {
    memory: {
      provider: "memory",
    },
  };
}

/**
 * Merge config with dev mode defaults if in dev mode
 */
export function applyDevModeDefaults(config: AgentConfig): AgentConfig {
  if (!isDevMode(config)) {
    return config;
  }

  const defaults = getDevModeDefaults();

  // Build the result with optional memory
  const result: AgentConfig = {
    ...config,
  };

  // Apply memory default if not already configured
  const memory = config.memory ?? defaults.memory;
  if (memory !== undefined) {
    result.memory = memory;
  }

  return result;
}
