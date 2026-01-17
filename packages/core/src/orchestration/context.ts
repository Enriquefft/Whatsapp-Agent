/**
 * T097: Node context builder
 *
 * Provides utilities for building NodeContext objects
 * that are passed to node execute functions.
 */

import type { Agent } from '../types/agent.js';
import type { Tool } from '../types/tool.js';
import type { MemoryProvider } from '../memory/interface.js';
import type { NodeContext, Logger, ConversationRef } from './node.js';

/**
 * Options for building node context
 */
export interface ContextBuilderOptions {
  /** Tools available to the node */
  tools?: Tool[];
  /** Memory provider for state access */
  memory?: MemoryProvider;
  /** Logger instance */
  logger?: Logger;
  /** Abort signal for cancellation */
  signal?: AbortSignal;
  /** Additional metadata */
  metadata?: Record<string, unknown>;
}

/**
 * Default no-op logger
 */
const noopLogger: Logger = {
  debug: () => {},
  info: () => {},
  warn: () => {},
  error: () => {},
};

/**
 * Console-based logger implementation
 */
export function createConsoleLogger(prefix?: string): Logger {
  const formatMessage = (level: string, message: string, meta?: Record<string, unknown>) => {
    const timestamp = new Date().toISOString();
    const prefixStr = prefix ? `[${prefix}] ` : '';
    const metaStr = meta ? ` ${JSON.stringify(meta)}` : '';
    return `${timestamp} ${level} ${prefixStr}${message}${metaStr}`;
  };

  return {
    debug: (message, meta) => console.debug(formatMessage('DEBUG', message, meta)),
    info: (message, meta) => console.info(formatMessage('INFO', message, meta)),
    warn: (message, meta) => console.warn(formatMessage('WARN', message, meta)),
    error: (message, meta) => console.error(formatMessage('ERROR', message, meta)),
  };
}

/**
 * Create a logger that collects logs for later inspection
 */
export function createCollectingLogger(): Logger & { getLogs: () => Array<{ level: string; message: string; meta?: Record<string, unknown> }> } {
  const logs: Array<{ level: string; message: string; meta?: Record<string, unknown> }> = [];

  const pushLog = (level: string, message: string, meta?: Record<string, unknown>) => {
    const entry: { level: string; message: string; meta?: Record<string, unknown> } = { level, message };
    if (meta !== undefined) {
      entry.meta = meta;
    }
    logs.push(entry);
  };

  return {
    debug: (message, meta) => pushLog('debug', message, meta),
    info: (message, meta) => pushLog('info', message, meta),
    warn: (message, meta) => pushLog('warn', message, meta),
    error: (message, meta) => pushLog('error', message, meta),
    getLogs: () => [...logs],
  };
}

/**
 * Build a NodeContext for executing a node
 *
 * @example
 * ```typescript
 * const context = await buildNodeContext(agent, 'conv-123', {
 *   tools: [lookupTool, searchTool],
 *   memory: memoryProvider,
 *   logger: createConsoleLogger('workflow'),
 * });
 * ```
 */
export async function buildNodeContext(
  agent: Agent,
  conversationId: string,
  options: ContextBuilderOptions = {}
): Promise<NodeContext> {
  const { tools = [], memory, logger = noopLogger, signal, metadata } = options;

  // Build conversation ref without undefined optional properties
  const conversation: ConversationRef = {
    id: conversationId,
    metadata: {},
  };

  // Create a proxy for memory if not provided
  const memoryProxy: MemoryProvider = memory ?? createNoopMemoryProvider();

  // Build context without undefined optional properties
  const context: NodeContext = {
    agent,
    conversation,
    tools,
    memory: memoryProxy,
    logger,
  };

  if (signal !== undefined) {
    context.signal = signal;
  }
  if (metadata !== undefined) {
    context.metadata = metadata;
  }

  return context;
}

/**
 * Create a minimal context for testing
 */
export function createTestContext(overrides?: Partial<NodeContext>): NodeContext {
  return {
    agent: {} as Agent,
    conversation: { id: 'test-conv' },
    tools: [],
    memory: createNoopMemoryProvider(),
    logger: noopLogger,
    ...overrides,
  };
}

/**
 * Create a no-op memory provider for contexts that don't need persistence
 */
export function createNoopMemoryProvider(): MemoryProvider {
  return {
    name: 'noop',
    initialize: async () => {},
    close: async () => {},
    getConversation: async () => null,
    saveConversation: async () => {},
    deleteConversation: async () => {},
    listConversations: async () => [],
    getMessages: async () => [],
    addMessage: async () => {},
    addMessages: async () => {},
    getMessage: async () => null,
    getState: async () => null,
    saveState: async () => {},
    deleteState: async () => {},
    getCheckpoint: async () => null,
    saveCheckpoint: async () => {},
    deleteCheckpoint: async () => {},
    cleanupExpiredCheckpoints: async () => 0,
  };
}

/**
 * Extend an existing context with additional properties
 */
export function extendContext(
  context: NodeContext,
  extensions: Partial<NodeContext>
): NodeContext {
  return {
    ...context,
    ...extensions,
    metadata: {
      ...context.metadata,
      ...extensions.metadata,
    },
  };
}

/**
 * Create a child context with a scoped logger
 */
export function createChildContext(
  context: NodeContext,
  nodeId: string
): NodeContext {
  const childLogger: Logger = {
    debug: (msg, meta) => context.logger.debug(`[${nodeId}] ${msg}`, meta),
    info: (msg, meta) => context.logger.info(`[${nodeId}] ${msg}`, meta),
    warn: (msg, meta) => context.logger.warn(`[${nodeId}] ${msg}`, meta),
    error: (msg, meta) => context.logger.error(`[${nodeId}] ${msg}`, meta),
  };

  return {
    ...context,
    logger: childLogger,
    metadata: {
      ...context.metadata,
      nodeId,
    },
  };
}

/**
 * Context builder with fluent API
 */
export class ContextBuilder {
  private agent?: Agent;
  private conversationId?: string;
  private tenantId?: string;
  private tools: Tool[] = [];
  private memory?: MemoryProvider;
  private logger: Logger = noopLogger;
  private signal?: AbortSignal;
  private metadata: Record<string, unknown> = {};

  setAgent(agent: Agent): this {
    this.agent = agent;
    return this;
  }

  setConversation(id: string, tenantId?: string): this {
    this.conversationId = id;
    if (tenantId !== undefined) {
      this.tenantId = tenantId;
    }
    return this;
  }

  setTools(tools: Tool[]): this {
    this.tools = tools;
    return this;
  }

  addTool(tool: Tool): this {
    this.tools.push(tool);
    return this;
  }

  setMemory(memory: MemoryProvider): this {
    this.memory = memory;
    return this;
  }

  setLogger(logger: Logger): this {
    this.logger = logger;
    return this;
  }

  useConsoleLogger(prefix?: string): this {
    this.logger = createConsoleLogger(prefix);
    return this;
  }

  setSignal(signal: AbortSignal): this {
    this.signal = signal;
    return this;
  }

  setMetadata(metadata: Record<string, unknown>): this {
    this.metadata = metadata;
    return this;
  }

  addMetadata(key: string, value: unknown): this {
    this.metadata[key] = value;
    return this;
  }

  build(): NodeContext {
    if (!this.agent) {
      throw new Error('Agent is required');
    }
    if (!this.conversationId) {
      throw new Error('Conversation ID is required');
    }

    // Build conversation ref
    const conversation: ConversationRef = {
      id: this.conversationId,
      metadata: {},
    };
    if (this.tenantId !== undefined) {
      conversation.tenantId = this.tenantId;
    }

    // Build context without undefined optional properties
    const context: NodeContext = {
      agent: this.agent,
      conversation,
      tools: this.tools,
      memory: this.memory ?? createNoopMemoryProvider(),
      logger: this.logger,
    };

    if (this.signal !== undefined) {
      context.signal = this.signal;
    }
    if (Object.keys(this.metadata).length > 0) {
      context.metadata = this.metadata;
    }

    return context;
  }
}

/**
 * Create a new context builder
 */
export function contextBuilder(): ContextBuilder {
  return new ContextBuilder();
}
