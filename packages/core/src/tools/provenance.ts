/**
 * Parameter Provenance System
 * Prevents LLM parameter hallucination through type-level tracking
 */

import type { z } from "zod";

/**
 * Metadata about a parameter's provenance (origin)
 */
export type ProvenanceMetadata = {
    provenance: "user_required" | "extractable" | "inferrable";
    clarificationPrompt?: string;
    extractionPatterns?: RegExp[];
    extractionHints?: string[];
    confidenceThreshold?: number;
};

/**
 * Mark a parameter as requiring explicit user input
 *
 * The LLM MUST NOT call the tool without this parameter coming from the user.
 * If not provided by the user, the parameter will be clarified before tool execution.
 *
 * @param schema - Zod schema for the parameter
 * @param options - Configuration for user input requirement
 * @returns Schema with provenance metadata attached
 *
 * @example
 * ```typescript
 * const lookupOrder = defineTool({
 *   name: "lookup_order",
 *   parameters: z.object({
 *     orderId: requireUserInput(z.string(), {
 *       clarificationPrompt: "What's your order ID?",
 *       extractionPatterns: [/ORD-\d+/i],
 *     }),
 *   }),
 *   execute: async ({ orderId }) => {
 *     // orderId is guaranteed to be user-provided
 *   },
 * });
 * ```
 */
export function requireUserInput<T extends z.ZodType>(
    schema: T,
    options?: {
        /**
         * Prompt to show user when clarification is needed.
         * Example: "What's your order ID?"
         */
        clarificationPrompt?: string;

        /**
         * RegExp patterns to extract parameter from conversation history.
         * If provided, the system will try to extract the value from previous messages.
         * Otherwise, it will use an llm-based approach.
         * Example: [/ORD-\d+/i] for order IDs
         */
        extractionPatterns?: RegExp[];
    },
): T & { _provenance: ProvenanceMetadata } {
    const metadata: ProvenanceMetadata = {
        provenance: "user_required" as const,
    };
    if (options?.clarificationPrompt !== undefined) {
        metadata.clarificationPrompt = options.clarificationPrompt;
    }
    if (options?.extractionPatterns !== undefined) {
        metadata.extractionPatterns = options.extractionPatterns;
    }
    return Object.assign(schema, { _provenance: metadata });
}

/**
 * Allow extraction of a parameter from conversation context
 *
 * The system will try to extract the value from previous messages in the conversation.
 * If extraction fails or confidence is below threshold, the user will be asked.
 * This is useful for parameters that can be inferred from context but should be confirmed.
 *
 * @param schema - Zod schema for the parameter
 * @param options - Configuration for context extraction
 * @returns Schema with provenance metadata attached
 *
 * @example
 * ```typescript
 * const bookTable = defineTool({
 *   name: "book_table",
 *   parameters: z.object({
 *     date: extractFromContext(z.string(), {
 *       clarificationPrompt: "What date? (YYYY-MM-DD)",
 *       extractionHints: ["tomorrow", "next week", "date"],
 *       confidenceThreshold: 0.8,
 *     }),
 *   }),
 *   execute: async ({ date }) => {
 *     // date was extracted from context if available
 *   },
 * });
 * ```
 */
export function extractFromContext<T extends z.ZodType>(
    schema: T,
    options?: {
        /**
         * Hints for extraction (keywords to look for in conversation).
         * Example: ["party of", "for", "people"] for party size
         */
        extractionHints?: string[];

        /**
         * Confidence threshold (0-1) for accepting extracted values.
         * Default: 0.7
         * Higher = more conservative (ask more often)
         * Lower = more aggressive (extract more often)
         */
        confidenceThreshold?: number;

        /**
         * Prompt to show user when extraction fails or confidence is too low.
         */
        clarificationPrompt?: string;
    },
): T & { _provenance: ProvenanceMetadata } {
    const metadata: ProvenanceMetadata = {
        provenance: "extractable" as const,
        confidenceThreshold: options?.confidenceThreshold ?? 0.7,
    };
    if (options?.extractionHints !== undefined) {
        metadata.extractionHints = options.extractionHints;
    }
    if (options?.clarificationPrompt !== undefined) {
        metadata.clarificationPrompt = options.clarificationPrompt;
    }
    return Object.assign(schema, { _provenance: metadata });
}

/**
 * Explicitly allow LLM inference for a parameter
 *
 * This is the default behavior (current state) - the LLM can infer and use any value.
 * Use this to explicitly opt-in to inference for parameters that don't require user input.
 *
 * @param schema - Zod schema for the parameter
 * @returns Schema with provenance metadata attached
 *
 * @example
 * ```typescript
 * const sendEmail = defineTool({
 *   name: "send_email",
 *   parameters: z.object({
 *     recipient: requireUserInput(z.string()),
 *     subject: allowInference(z.string()), // LLM can decide subject
 *   }),
 *   execute: async ({ recipient, subject }) => {
 *     // recipient must be user-provided
 *     // subject can be inferred by LLM
 *   },
 * });
 * ```
 */
export function allowInference<T extends z.ZodType>(
    schema: T,
): T & { _provenance: ProvenanceMetadata } {
    return Object.assign(schema, {
        _provenance: { provenance: "inferrable" as const },
    });
}
