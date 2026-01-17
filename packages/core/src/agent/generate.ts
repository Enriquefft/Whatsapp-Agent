/**
 * LLM Response Generator
 * Generates responses using language models with streaming and tool call support
 */

import { generateText, streamText, tool } from "ai";

import type { LanguageModel } from "../llm/types.js";
import type { Message } from "../types/message.js";
import type { Tool } from "../types/tool.js";
import { createSafeSystemPrompt } from "../prompts/templates.js";

export interface GenerateOptions {
  model: LanguageModel;
  systemPrompt: string;
  messages: Message[];
  tools?: Tool[];
  maxTokens?: number;
  temperature?: number;
}

export interface ResponseMessage {
  role: "assistant" | "tool";
  content: unknown;
}

export interface GenerateResult {
  text: string;
  messages: ResponseMessage[];
  toolCalls?: Array<{
    id: string;
    name: string;
    arguments: Record<string, unknown>;
  }>;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  finishReason?: string;
}

/**
 * Generate a response from the language model
 *
 * @param options - Generation options
 * @returns Generated response
 */
export async function generateResponse(options: GenerateOptions): Promise<GenerateResult> {
  const { model, systemPrompt, messages, tools, maxTokens, temperature } = options;

  // Auto-enhance system prompt with anti-hallucination instructions if tools are provided
  const enhancedPrompt =
    tools && tools.length > 0
      ? createSafeSystemPrompt(systemPrompt, tools)
      : systemPrompt;

  // Convert messages to AI SDK format
  const aiMessages = messages.map((msg) => {
    if (msg.role === "tool") {
      const result = msg.toolResult ?? msg.content ?? "";
      // Convert toolResult to text format - serialize non-strings as JSON
      const textValue = typeof result === "string" ? result : JSON.stringify(result);

      return {
        role: "tool" as const,
        content: [
          {
            type: "tool-result" as const,
            toolCallId: msg.toolCallId || "",
            toolName: msg.toolName || "",
            output: {
              type: "text" as const,
              value: textValue,
            },
          },
        ],
      };
    }
    if (msg.role === "assistant") {
      return {
        role: "assistant" as const,
        content: msg.content || "",
      };
    }
    if (msg.role === "system") {
      return {
        role: "system" as const,
        content: msg.content || "",
      };
    }
    return {
      role: "user" as const,
      content: msg.content || "",
    };
  });

  // Convert tools to AI SDK v6 format
  // Note: The Vercel AI SDK's ToolSet type expects Tool<never|any, never|any> but our generic
  // Tool<unknown> creates Tool<unknown, never> which is incompatible with exactOptionalPropertyTypes.
  // This is a known type system limitation at the external library boundary.
  type AIToolSet = NonNullable<Parameters<typeof generateText>[0]['tools']>;
  const aiTools: AIToolSet | undefined = tools?.length
    ? tools.reduce(
        (acc, t) => {
          const aiTool = tool({
            description: t.description,
            inputSchema: t.parameters, // Zod schema
            // Note: execute function is handled separately in the agent loop
            // generateText/streamText only needs the schema for LLM calls
          });
          // @ts-expect-error - Tool<unknown, never> is runtime-compatible with ToolSet but TypeScript
          // can't verify this with exactOptionalPropertyTypes due to schema generic variance
          acc[t.name] = aiTool;
          return acc;
        },
        {} as AIToolSet
      )
    : undefined;

  try {
    const result = await generateText({
      model,
      system: enhancedPrompt,
      messages: aiMessages,
      ...(aiTools && Object.keys(aiTools).length > 0 && { tools: aiTools }),
      ...(maxTokens && { maxTokens }),
      ...(temperature && { temperature }),
    });

    // Extract tool calls if present
    const toolCalls = result.toolCalls?.map((call) => ({
      id: call.toolCallId,
      name: call.toolName,
      arguments: call.input as Record<string, unknown>,
    }));

    // Extract response messages from AI SDK v6
    const messages: ResponseMessage[] = (result.response?.messages ?? []).map((msg) => ({
      role: msg.role as "assistant" | "tool",
      content: msg.content,
    }));

    // Build result object, conditionally adding optional properties
    const generateResult: GenerateResult = {
      text: result.text,
      messages,
    };
    if (toolCalls !== undefined && toolCalls.length > 0) {
      generateResult.toolCalls = toolCalls;
    }
    if (result.usage) {
      generateResult.usage = {
        promptTokens: result.usage.inputTokens ?? 0,
        completionTokens: result.usage.outputTokens ?? 0,
        totalTokens: result.usage.totalTokens ?? 0,
      };
    }
    if (result.finishReason !== undefined) {
      generateResult.finishReason = result.finishReason;
    }
    return generateResult;
  } catch (error) {
    throw new Error(
      `Failed to generate response: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}

/**
 * Generate a streaming response from the language model
 *
 * @param options - Generation options
 * @returns Async iterable of text chunks
 */
export async function* generateStreamingResponse(
  options: GenerateOptions
): AsyncGenerator<string, void, unknown> {
  const { model, systemPrompt, messages, tools, maxTokens, temperature } = options;

  // Auto-enhance system prompt with anti-hallucination instructions if tools are provided
  const enhancedPrompt =
    tools && tools.length > 0
      ? createSafeSystemPrompt(systemPrompt, tools)
      : systemPrompt;

  // Convert messages to AI SDK format
  const aiMessages = messages.map((msg) => {
    if (msg.role === "tool") {
      const result = msg.toolResult ?? msg.content ?? "";
      // Convert toolResult to text format - serialize non-strings as JSON
      const textValue = typeof result === "string" ? result : JSON.stringify(result);

      return {
        role: "tool" as const,
        content: [
          {
            type: "tool-result" as const,
            toolCallId: msg.toolCallId || "",
            toolName: msg.toolName || "",
            output: {
              type: "text" as const,
              value: textValue,
            },
          },
        ],
      };
    }
    if (msg.role === "assistant") {
      return {
        role: "assistant" as const,
        content: msg.content || "",
      };
    }
    if (msg.role === "system") {
      return {
        role: "system" as const,
        content: msg.content || "",
      };
    }
    return {
      role: "user" as const,
      content: msg.content || "",
    };
  });

  // Convert tools to AI SDK v6 format
  // Note: The Vercel AI SDK's ToolSet type expects Tool<never|any, never|any> but our generic
  // Tool<unknown> creates Tool<unknown, never> which is incompatible with exactOptionalPropertyTypes.
  // This is a known type system limitation at the external library boundary.
  type AIToolSet = NonNullable<Parameters<typeof generateText>[0]['tools']>;
  const aiTools: AIToolSet | undefined = tools?.length
    ? tools.reduce(
        (acc, t) => {
          const aiTool = tool({
            description: t.description,
            inputSchema: t.parameters, // Zod schema
            // Note: execute function is handled separately in the agent loop
            // generateText/streamText only needs the schema for LLM calls
          });
          // @ts-expect-error - Tool<unknown, never> is runtime-compatible with ToolSet but TypeScript
          // can't verify this with exactOptionalPropertyTypes due to schema generic variance
          acc[t.name] = aiTool;
          return acc;
        },
        {} as AIToolSet
      )
    : undefined;

  try {
    const result = await streamText({
      model,
      system: enhancedPrompt,
      messages: aiMessages,
      ...(aiTools && Object.keys(aiTools).length > 0 && { tools: aiTools }),
      ...(maxTokens && { maxTokens }),
      ...(temperature && { temperature }),
    });

    // Stream text deltas
    for await (const delta of result.textStream) {
      yield delta;
    }
  } catch (error) {
    throw new Error(
      `Failed to generate streaming response: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}
