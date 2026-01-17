/**
 * Memory Module
 * Exports memory provider interface and factory
 */

export type { MemoryProvider } from "./interface.js";
export { createInMemoryProvider } from "./providers/in-memory.js";

import type { MemoryConfig } from "../types/agent.js";
import type { MemoryProvider } from "./interface.js";

/**
 * Create a memory provider from configuration
 *
 * @param config - Memory configuration
 * @returns Memory provider instance
 *
 * @example
 * ```typescript
 * import { createMemoryProvider } from "whatsagent";
 *
 * // In-memory (development)
 * const memory = await createMemoryProvider({
 *   provider: "memory",
 * });
 *
 * // Redis (production - requires @whatsagent/memory-redis)
 * const memory = await createMemoryProvider({
 *   provider: "redis",
 *   config: {
 *     url: process.env.REDIS_URL,
 *   },
 * });
 * ```
 */
export async function createMemoryProvider(
  config: MemoryConfig = { provider: "memory" }
): Promise<MemoryProvider> {
  switch (config.provider) {
    case "memory": {
      const { createInMemoryProvider } = await import("./providers/in-memory.js");
      const provider = createInMemoryProvider();
      await provider.initialize();
      return provider;
    }
    case "redis": {
      // Will be implemented in @whatsagent/memory-redis package
      throw new Error(
        'Redis provider not installed. Install @whatsagent/memory-redis: npm install @whatsagent/memory-redis'
      );
    }
    case "postgres": {
      // Will be implemented in @whatsagent/memory-postgres package
      throw new Error(
        'PostgreSQL provider not installed. Install @whatsagent/memory-postgres: npm install @whatsagent/memory-postgres'
      );
    }
    case "upstash": {
      // Will be implemented in @whatsagent/memory-upstash package
      throw new Error(
        'Upstash provider not installed. Install @whatsagent/memory-upstash: npm install @whatsagent/memory-upstash'
      );
    }
    case "drizzle": {
      // Will be implemented in @whatsagent/memory-drizzle package
      throw new Error(
        'Drizzle provider not installed. Install @whatsagent/memory-drizzle: npm install @whatsagent/memory-drizzle'
      );
    }
    default: {
      const _exhaustive: never = config.provider;
      throw new Error(`Unknown memory provider: ${_exhaustive}`);
    }
  }
}
