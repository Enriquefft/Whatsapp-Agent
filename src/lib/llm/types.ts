/**
 * LLM Types and Interfaces
 * Provides abstractions for different LLM providers
 */

/**
 * Message role types
 */
export type MessageRole = 'system' | 'user' | 'assistant' | 'tool';

/**
 * Chat message structure
 */
export interface ChatMessage {
  role: MessageRole;
  content: string;
  name?: string;
  toolCallId?: string;
}

/**
 * Tool definition for function calling
 */
export interface ToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

/**
 * LLM generation options
 */
export interface GenerationOptions {
  temperature?: number;
  maxTokens?: number;
  topP?: number;
  topK?: number;
  stop?: string[];
  presencePenalty?: number;
  frequencyPenalty?: number;
  stream?: boolean;
  tools?: ToolDefinition[];
}

/**
 * LLM response structure
 */
export interface LLMResponse {
  content: string;
  finishReason: 'stop' | 'length' | 'tool_calls' | 'error';
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  toolCalls?: Array<{
    id: string;
    name: string;
    arguments: Record<string, unknown>;
  }>;
}

/**
 * Streaming chunk from LLM
 */
export interface StreamChunk {
  content: string;
  delta: string;
  done: boolean;
  finishReason?: 'stop' | 'length' | 'tool_calls';
}

/**
 * LLM Provider configuration
 */
export interface LLMConfig {
  provider: 'ollama' | 'openai' | 'anthropic';
  model: string;
  baseURL?: string;
  apiKey?: string;
  timeout?: number;
  retryAttempts?: number;
  retryDelay?: number;
}

/**
 * LLM Provider interface that all implementations must follow
 */
export interface LLMProvider {
  /**
   * Generate a completion
   */
  generate(
    messages: ChatMessage[],
    options?: GenerationOptions
  ): Promise<LLMResponse>;

  /**
   * Generate a streaming completion
   */
  generateStream(
    messages: ChatMessage[],
    options?: GenerationOptions
  ): AsyncGenerator<StreamChunk>;

  /**
   * Check if provider is available/healthy
   */
  healthCheck(): Promise<boolean>;

  /**
   * Get available models
   */
  getAvailableModels(): Promise<string[]>;
}

/**
 * Error types for LLM operations
 */
export class LLMError extends Error {
  constructor(
    message: string,
    public code: string,
    public provider: string,
    public originalError?: Error
  ) {
    super(message);
    this.name = 'LLMError';
  }
}

export class LLMConnectionError extends LLMError {
  constructor(provider: string, originalError?: Error) {
    super(
      `Failed to connect to ${provider}`,
      'CONNECTION_ERROR',
      provider,
      originalError
    );
    this.name = 'LLMConnectionError';
  }
}

export class LLMTimeoutError extends LLMError {
  constructor(provider: string, timeout: number) {
    super(
      `Request to ${provider} timed out after ${timeout}ms`,
      'TIMEOUT_ERROR',
      provider
    );
    this.name = 'LLMTimeoutError';
  }
}

export class LLMValidationError extends LLMError {
  constructor(provider: string, message: string) {
    super(message, 'VALIDATION_ERROR', provider);
    this.name = 'LLMValidationError';
  }
}
