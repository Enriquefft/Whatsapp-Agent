/**
 * LLM Response Generator
 * Generates responses using language models with streaming and tool call support
 */

import { generateText, streamText, tool } from "ai";

import type { LanguageModel } from "../llm/types.js";
import type { Message } from "../types/message.js";
import type { Tool } from "../types/tool.js";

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
  const aiTools = tools?.reduce(
    (acc, t) => {
      acc[t.name] = tool({
        description: t.description,
        inputSchema: t.parameters, // Zod schema
        // Note: execute function is handled separately in the agent loop
        // generateText/streamText only needs the schema for LLM calls
      });
      return acc;
    },
    {} as Record<string, ReturnType<typeof tool<unknown, never>>>
  );

  try {
    const result = await generateText({
      model,
      system: systemPrompt,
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

    return {
      text: result.text,
      messages,
      toolCalls,
      usage: result.usage
        ? {
            promptTokens: result.usage.inputTokens ?? 0,
            completionTokens: result.usage.outputTokens ?? 0,
            totalTokens: result.usage.totalTokens ?? 0,
          }
        : undefined,
      finishReason: result.finishReason,
    };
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
  const aiTools = tools?.reduce(
    (acc, t) => {
      acc[t.name] = tool({
        description: t.description,
        inputSchema: t.parameters, // Zod schema
        // Note: execute function is handled separately in the agent loop
        // generateText/streamText only needs the schema for LLM calls
      });
      return acc;
    },
    {} as Record<string, ReturnType<typeof tool<unknown, never>>>
  );

  try {
    const result = await streamText({
      model,
      system: systemPrompt,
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
