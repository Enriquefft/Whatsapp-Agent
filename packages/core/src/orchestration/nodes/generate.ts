/**
 * T111: Generation node
 *
 * A built-in node for generating responses using a language model.
 * Supports system prompts, tools, and various output configurations.
 */

import type { LanguageModel } from '../../llm/types.js';
import type { ConversationState } from '../../types/state.js';
import type { Message } from '../../types/message.js';
import type { Tool, ToolContext } from '../../types/tool.js';
import { defineNode, type GraphNode, type NodeContext } from '../node.js';

/**
 * Configuration for the generation node
 */
export interface GenerateNodeConfig<S = ConversationState> {
  /** Language model to use for generation */
  model?: LanguageModel;
  /** System prompt (static string or function of state) */
  systemPrompt?: string | ((state: S) => string);
  /** Tools available for the generation */
  tools?: Tool[];
  /** Maximum tokens to generate (default: 1024) */
  maxTokens?: number;
  /** Temperature for generation (default: 0.7) */
  temperature?: number;
  /** Top-p sampling (default: 1.0) */
  topP?: number;
  /** Field to store the response (default: adds to messages) */
  outputField?: keyof S | string;
  /** Whether to add the response to messages array (default: true) */
  addToMessages?: boolean;
  /** Custom context builder */
  buildContext?: (state: S) => string;
  /** Maximum number of tool iterations (default: 5) */
  maxToolIterations?: number;
  /** Stop sequences */
  stopSequences?: string[];
  /** Node name (default: 'generate') */
  name?: string;
  /** Node ID (default: 'generate') */
  id?: string;
  /** Custom retry policy */
  retryPolicy?: {
    maxAttempts: number;
    backoffMs: number;
  };
  /** Timeout in milliseconds (default: 60000) */
  timeout?: number;
}

/**
 * Result of generation
 */
export interface GenerationResult {
  /** Generated text content */
  content: string;
  /** Tool calls made during generation */
  toolCalls?: Array<{
    name: string;
    arguments: Record<string, unknown>;
    result: unknown;
  }>;
  /** Token usage */
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  /** Whether generation was truncated */
  truncated?: boolean;
  /** Finish reason */
  finishReason?: 'stop' | 'length' | 'tool_calls' | 'content_filter';
}

/**
 * Create a generation node
 *
 * @example
 * ```typescript
 * const generateNode = createGenerateNode({
 *   systemPrompt: 'You are a helpful customer service agent.',
 *   maxTokens: 500,
 *   temperature: 0.7,
 * });
 *
 * // With dynamic system prompt
 * const generateNode = createGenerateNode({
 *   systemPrompt: (state) => `You are helping ${state.data.customerName}...`,
 *   tools: [lookupOrder, trackShipment],
 * });
 * ```
 */
export function createGenerateNode<S extends ConversationState = ConversationState>(
  config: GenerateNodeConfig<S>
): GraphNode<S> {
  const {
    model,
    systemPrompt,
    tools,
    maxTokens = 1024,
    temperature = 0.7,
    topP = 1.0,
    outputField,
    addToMessages = true,
    buildContext,
    maxToolIterations = 5,
    stopSequences,
    name = 'generate',
    id = 'generate',
    retryPolicy,
    timeout = 60000,
  } = config;

  return defineNode<S>({
    id,
    name,
    retryPolicy: retryPolicy ?? {
      maxAttempts: 2,
      backoffMs: 500,
    },
    timeout,

    async execute(state: S, context: NodeContext): Promise<Partial<S>> {
      // Get the language model from config or context
      const llm = model ?? context.agent.config.model;

      if (!llm) {
        context.logger?.error?.('No language model available for generation');
        throw new Error('Language model is required for generation');
      }

      // Build the system prompt
      const resolvedSystemPrompt = resolveSystemPrompt(systemPrompt, state);

      // Build the context if custom builder provided
      const additionalContext = buildContext ? buildContext(state) : undefined;

      // Prepare messages for generation
      const messagesForGeneration = prepareMessages(
        state,
        resolvedSystemPrompt,
        additionalContext
      );

      try {
        context.logger?.debug?.('Starting generation...');

        // Generate response
        const toolsToUse = tools ?? context.tools;
        const result = await generateWithTools(llm, {
          messages: messagesForGeneration,
          ...(toolsToUse.length > 0 && { tools: toolsToUse }),
          maxTokens,
          temperature,
          topP,
          ...(stopSequences !== undefined && { stopSequences }),
          maxToolIterations,
          conversationId: context.conversation?.id ?? state.conversationId,
          context,
        });

        context.logger?.debug?.(`Generated ${result.content.length} chars`);

        // Build the state update
        const update: Record<string, unknown> = {};

        // Add to messages if configured
        if (addToMessages) {
          const assistantMessage: Message = {
            id: generateMessageId(),
            conversationId: state.conversationId,
            role: 'assistant',
            content: result.content,
            channel: 'text',
            status: 'sent',
            timestamp: new Date(),
            metadata: {
              usage: result.usage,
              finishReason: result.finishReason,
            },
          };

          update['messages'] = [...(state.messages ?? []), assistantMessage];
        }

        // Set output field if specified
        if (outputField) {
          update[outputField as string] = result.content;
        }

        // Store tool calls in state if any
        if (result.toolCalls && result.toolCalls.length > 0) {
          update['lastToolCalls'] = result.toolCalls;
        }

        return update as Partial<S>;
      } catch (error) {
        context.logger?.error?.('Generation failed', { error });
        throw error;
      }
    },
  });
}

/**
 * Resolve the system prompt
 */
function resolveSystemPrompt<S>(
  systemPrompt: string | ((state: S) => string) | undefined,
  state: S
): string | undefined {
  if (!systemPrompt) return undefined;

  if (typeof systemPrompt === 'function') {
    return systemPrompt(state);
  }

  return systemPrompt;
}

/**
 * Prepare messages for generation
 */
function prepareMessages<S extends ConversationState>(
  state: S,
  systemPrompt?: string,
  additionalContext?: string
): Array<{ role: 'system' | 'user' | 'assistant'; content: string }> {
  const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [];

  // Add system prompt if provided
  if (systemPrompt) {
    let system = systemPrompt;

    // Append additional context if provided
    if (additionalContext) {
      system += `\n\nContext:\n${additionalContext}`;
    }

    messages.push({ role: 'system', content: system });
  }

  // Add conversation messages
  for (const msg of state.messages ?? []) {
    if (msg.role === 'user' || msg.role === 'assistant') {
      messages.push({
        role: msg.role,
        content: msg.content,
      });
    }
  }

  return messages;
}

/**
 * Generate response with tool support
 */
async function generateWithTools(
  model: LanguageModel,
  options: {
    messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>;
    tools?: Tool[];
    maxTokens: number;
    temperature: number;
    topP: number;
    stopSequences?: string[];
    maxToolIterations: number;
    conversationId: string;
    context: NodeContext;
  }
): Promise<GenerationResult> {
  const {
    messages,
    tools,
    maxTokens,
    temperature,
    topP,
    stopSequences,
    maxToolIterations,
    conversationId,
    context,
  } = options;

  let currentMessages = [...messages];
  let iteration = 0;
  const allToolCalls: GenerationResult['toolCalls'] = [];
  let totalUsage = { promptTokens: 0, completionTokens: 0, totalTokens: 0 };

  while (iteration < maxToolIterations) {
    iteration++;

    // Call the model
    const response = await callModel(model, {
      messages: currentMessages,
      ...(tools !== undefined && { tools }),
      maxTokens,
      temperature,
      topP,
      ...(stopSequences !== undefined && { stopSequences }),
    });

    // Accumulate usage
    if (response.usage) {
      totalUsage.promptTokens += response.usage.promptTokens;
      totalUsage.completionTokens += response.usage.completionTokens;
      totalUsage.totalTokens += response.usage.totalTokens;
    }

    // Check if there are tool calls to process
    if (response.toolCalls && response.toolCalls.length > 0) {
      // Execute tools
      for (const toolCall of response.toolCalls) {
        const tool = tools?.find((t) => t.name === toolCall.name);

        if (!tool) {
          context.logger?.warn?.(`Tool not found: ${toolCall.name}`);
          continue;
        }

        try {
          const toolContext: ToolContext = {
            conversationId,
            userId: (context.conversation?.metadata?.['userId'] as string) ?? 'unknown',
            channel: 'text',
          };

          const result = await tool.execute(toolCall.arguments, toolContext);

          allToolCalls.push({
            name: toolCall.name,
            arguments: toolCall.arguments,
            result,
          });

          // Add tool result to messages
          currentMessages.push({
            role: 'assistant',
            content: `Tool call: ${toolCall.name}`,
          });
          currentMessages.push({
            role: 'user',
            content: `Tool result: ${JSON.stringify(result)}`,
          });
        } catch (error) {
          context.logger?.error?.(`Tool execution failed: ${toolCall.name}`, { error });

          allToolCalls.push({
            name: toolCall.name,
            arguments: toolCall.arguments,
            result: { error: error instanceof Error ? error.message : 'Tool execution failed' },
          });
        }
      }

      // Continue to next iteration
      continue;
    }

    // No tool calls - return the final response
    const result: GenerationResult = {
      content: response.content,
      usage: totalUsage,
    };
    if (allToolCalls.length > 0) {
      result.toolCalls = allToolCalls;
    }
    if (response.finishReason !== undefined) {
      result.finishReason = response.finishReason;
    }
    return result;
  }

  // Max iterations reached
  context.logger?.warn?.(`Max tool iterations (${maxToolIterations}) reached`);

  const result: GenerationResult = {
    content: 'I apologize, but I was unable to complete the request after multiple attempts.',
    usage: totalUsage,
    truncated: true,
    finishReason: 'length',
  };
  if (allToolCalls.length > 0) {
    result.toolCalls = allToolCalls;
  }
  return result;
}

/**
 * Call the language model
 */
async function callModel(
  model: LanguageModel,
  options: {
    messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>;
    tools?: Tool[];
    maxTokens: number;
    temperature: number;
    topP: number;
    stopSequences?: string[];
  }
): Promise<{
  content: string;
  toolCalls?: Array<{ name: string; arguments: Record<string, unknown> }>;
  usage?: { promptTokens: number; completionTokens: number; totalTokens: number };
  finishReason?: 'stop' | 'length' | 'tool_calls' | 'content_filter';
}> {
  // This is a simplified implementation
  // The actual implementation depends on how the Vercel AI SDK model is used

  // The LanguageModel from Vercel AI SDK typically has doGenerate or doStream methods
  // For simplicity, we'll use a generic approach

  if (typeof model === 'object' && 'doGenerate' in model && typeof model.doGenerate === 'function') {
    // Convert our simple message format to LanguageModelV1Prompt format
    const prompt: Array<{ role: 'user' | 'assistant' | 'system'; content: Array<{ type: 'text'; text: string }> }> = options.messages.map((msg) => ({
      role: msg.role as 'user' | 'assistant' | 'system',
      content: [{ type: 'text' as const, text: msg.content }],
    }));

    const result = await model.doGenerate({
      prompt: prompt as any, // Type cast to avoid complex type compatibility issues
    } as any);

    // Extract text from content array (v6 returns content as array)
    let contentText = '';
    if (Array.isArray(result.content)) {
      contentText = result.content
        .filter((part: any) => part.type === 'text')
        .map((part: any) => part.text)
        .join('');
    }

    const response: {
      content: string;
      toolCalls?: Array<{ name: string; arguments: Record<string, unknown> }>;
      usage?: { promptTokens: number; completionTokens: number; totalTokens: number };
      finishReason?: 'stop' | 'length' | 'tool_calls' | 'content_filter';
    } = {
      content: contentText,
    };

    if (result.usage) {
      // Handle both V2 and V3 usage structures
      const inputTokens = typeof result.usage.inputTokens === 'number'
        ? result.usage.inputTokens
        : (result.usage.inputTokens as any)?.total ?? 0;
      const outputTokens = typeof result.usage.outputTokens === 'number'
        ? result.usage.outputTokens
        : (result.usage.outputTokens as any)?.total ?? 0;

      response.usage = {
        promptTokens: inputTokens,
        completionTokens: outputTokens,
        totalTokens: inputTokens + outputTokens,
      };
    }

    if (result.finishReason) {
      response.finishReason = result.finishReason as 'stop' | 'length' | 'tool_calls' | 'content_filter';
    }

    return response;
  }

  // Fallback for simpler model interfaces
  throw new Error('Language model does not support the expected interface');
}

/**
 * Generate a unique message ID
 */
function generateMessageId(): string {
  return `msg_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

// =============================================================================
// Streaming Generation Node
// =============================================================================

/**
 * Configuration for streaming generation
 */
export interface StreamGenerateNodeConfig<S = ConversationState>
  extends GenerateNodeConfig<S> {
  /** Callback for each chunk */
  onChunk?: (chunk: string, state: S) => void;
  /** Callback when streaming completes */
  onComplete?: (fullContent: string, state: S) => void;
}

/**
 * Create a streaming generation node
 *
 * Note: This is a simplified implementation. Full streaming support
 * would require integration with the graph executor's streaming capabilities.
 */
export function createStreamGenerateNode<S extends ConversationState = ConversationState>(
  config: StreamGenerateNodeConfig<S>
): GraphNode<S> {
  // For now, use the standard generate node
  // Streaming support can be added when the executor supports it
  return createGenerateNode({
    ...config,
    name: config.name ?? 'stream-generate',
    id: config.id ?? 'stream-generate',
  });
}

// =============================================================================
// RAG Generation Node
// =============================================================================

/**
 * Configuration for RAG (Retrieval Augmented Generation) node
 */
export interface RAGGenerateNodeConfig<S = ConversationState>
  extends Omit<GenerateNodeConfig<S>, 'buildContext'> {
  /** Field containing retrieved documents */
  documentsField?: keyof S | string;
  /** Maximum context length for documents */
  maxContextLength?: number;
  /** How to format retrieved documents */
  formatDocuments?: (docs: unknown[]) => string;
}

/**
 * Create a RAG generation node
 *
 * @example
 * ```typescript
 * const ragNode = createRAGGenerateNode({
 *   systemPrompt: 'Answer based on the provided context.',
 *   documentsField: 'retrievedDocuments',
 *   maxContextLength: 3000,
 * });
 * ```
 */
export function createRAGGenerateNode<S extends ConversationState = ConversationState>(
  config: RAGGenerateNodeConfig<S>
): GraphNode<S> {
  const {
    documentsField = 'retrievedDocuments',
    maxContextLength = 4000,
    formatDocuments,
    ...generateConfig
  } = config;

  return createGenerateNode<S>({
    ...generateConfig,
    name: generateConfig.name ?? 'rag-generate',
    id: generateConfig.id ?? 'rag-generate',
    buildContext: (state: S) => {
      const docs = state[documentsField as keyof S] as unknown[];

      if (!docs || !Array.isArray(docs) || docs.length === 0) {
        return '';
      }

      if (formatDocuments) {
        return formatDocuments(docs);
      }

      // Default formatting
      let context = 'Retrieved documents:\n\n';
      let currentLength = context.length;

      for (let i = 0; i < docs.length; i++) {
        const doc = docs[i];
        const content = typeof doc === 'string'
          ? doc
          : (doc as { content?: string }).content ?? JSON.stringify(doc);

        const entry = `[${i + 1}] ${content}\n\n`;

        if (currentLength + entry.length > maxContextLength) {
          context += '...(additional documents truncated)';
          break;
        }

        context += entry;
        currentLength += entry.length;
      }

      return context;
    },
  });
}

// =============================================================================
// Structured Generation Node
// =============================================================================

/**
 * Configuration for structured output generation
 */
export interface StructuredGenerateNodeConfig<S = ConversationState, TOutput = unknown>
  extends Omit<GenerateNodeConfig<S>, 'outputField'> {
  /** Zod schema for the output */
  outputSchema: import('zod').ZodType<TOutput>;
  /** Field to store the structured output */
  outputField: keyof S | string;
  /** Custom prompt for structured output */
  structuredPrompt?: string | ((state: S) => string);
  /** Number of retries for schema validation */
  validationRetries?: number;
}

/**
 * Create a structured generation node
 *
 * @example
 * ```typescript
 * const extractNode = createStructuredGenerateNode({
 *   outputSchema: z.object({
 *     intent: z.string(),
 *     entities: z.array(z.object({
 *       type: z.string(),
 *       value: z.string(),
 *     })),
 *   }),
 *   outputField: 'extraction',
 * });
 * ```
 */
export function createStructuredGenerateNode<
  S extends ConversationState = ConversationState,
  TOutput = unknown
>(
  config: StructuredGenerateNodeConfig<S, TOutput>
): GraphNode<S> {
  const {
    outputSchema,
    outputField,
    structuredPrompt,
    validationRetries = 2,
    name = 'structured-generate',
    id = 'structured-generate',
    ...generateConfig
  } = config;

  return defineNode<S>({
    id,
    name,
    retryPolicy: generateConfig.retryPolicy ?? {
      maxAttempts: 2,
      backoffMs: 500,
    },
    timeout: generateConfig.timeout ?? 60000,

    async execute(state: S, context: NodeContext): Promise<Partial<S>> {
      const llm = generateConfig.model ?? context.agent.config.model;

      if (!llm) {
        throw new Error('Language model is required for structured generation');
      }

      // Build the prompt that requests structured output
      const baseSystemPrompt = resolveSystemPrompt(generateConfig.systemPrompt, state) ?? '';
      const structuredInstruction = resolveSystemPrompt(structuredPrompt, state) ??
        `Respond with valid JSON that matches this schema: ${JSON.stringify(zodToJsonSchema(outputSchema))}`;

      const systemPrompt = `${baseSystemPrompt}\n\n${structuredInstruction}`;
      const messages = prepareMessages(state, systemPrompt, undefined);

      let lastError: Error | undefined;

      // Try generation with retries for validation
      for (let attempt = 0; attempt <= validationRetries; attempt++) {
        try {
          const response = await callModel(llm, {
            messages,
            maxTokens: generateConfig.maxTokens ?? 1024,
            temperature: generateConfig.temperature ?? 0.3, // Lower for structured
            topP: generateConfig.topP ?? 1.0,
            ...(generateConfig.stopSequences !== undefined && { stopSequences: generateConfig.stopSequences }),
          });

          // Parse and validate the output
          const parsed = parseJsonFromResponse(response.content);
          const validated = outputSchema.parse(parsed);

          return { [outputField]: validated } as Partial<S>;
        } catch (error) {
          lastError = error instanceof Error ? error : new Error(String(error));
          context.logger?.warn?.(`Structured generation attempt ${attempt + 1} failed`, { error });
        }
      }

      throw lastError ?? new Error('Structured generation failed');
    },
  });
}

/**
 * Convert Zod schema to JSON schema (simplified)
 */
function zodToJsonSchema(_schema: import('zod').ZodType<unknown>): Record<string, unknown> {
  // This is a simplified implementation
  // A full implementation would use zod-to-json-schema
  return {
    type: 'object',
    description: 'See Zod schema for details',
  };
}

/**
 * Parse JSON from LLM response
 */
function parseJsonFromResponse(response: string): unknown {
  // Try to extract JSON from the response
  const cleanedResponse = response.trim();

  // Try direct parse first
  try {
    return JSON.parse(cleanedResponse);
  } catch {
    // Try to find JSON in code blocks
    const jsonMatch = cleanedResponse.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch && jsonMatch[1]) {
      return JSON.parse(jsonMatch[1].trim());
    }

    // Try to find JSON object/array
    const objectMatch = cleanedResponse.match(/\{[\s\S]*\}/);
    if (objectMatch) {
      return JSON.parse(objectMatch[0]);
    }

    throw new Error('Could not parse JSON from response');
  }
}
