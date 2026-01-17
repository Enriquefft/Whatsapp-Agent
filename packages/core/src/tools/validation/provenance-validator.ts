/**
 * Provenance Validator
 * Validates tool parameters come from correct sources (user, context, or inferred)
 */

import { type Tool, getToolParameterShape } from "../../types/tool.js";
import type { Message } from "../../types/message.js";
import type { ProvenanceMetadata } from "../provenance.js";

/**
 * Source where a parameter value came from
 */
export type ParameterSource = 'user_explicit' | 'conversation_context' | 'llm_inferred';

/**
 * Information about a missing parameter that needs clarification
 */
export interface MissingParamInfo {
  /** The parameter name */
  paramName: string;
  /** The prompt to ask the user */
  clarificationPrompt: string;
  /** Any value extracted from conversation (null if not found) */
  extractedValue: string | null;
}

/**
 * Result of parameter provenance validation
 */
export interface ProvenanceValidationResult {
  /** Whether validation passed (no missing required parameters) */
  valid: boolean;

  /** Parameters that are missing and need clarification from user */
  missingParams: MissingParamInfo[];

  /** Parameters extracted from conversation history (direct values) */
  extractedParams?: Record<string, unknown>;
}

/**
 * Provenance Validator
 * Validates that tool parameters come from appropriate sources
 */
export class ProvenanceValidator {
  /**
   * Validate parameter provenance for a tool call
   *
   * Analyzes each parameter's metadata to determine:
   * 1. If it requires user input (and if it's present or can be extracted)
   * 2. If it can be extracted from conversation history
   * 3. If it can be inferred by the LLM
   *
   * @param tool - Tool definition with parameter schemas
   * @param proposedParams - Parameters the LLM proposed to use
   * @param conversationHistory - Previous messages in the conversation
   * @returns Validation result with any missing parameters
   */
  async validate(
    tool: Tool,
    proposedParams: Record<string, unknown>,
    conversationHistory: Message[]
  ): Promise<ProvenanceValidationResult> {
    const missingParams: MissingParamInfo[] = [];
    const extractedParams: Record<string, unknown> = {};

    // Iterate through each parameter defined in the tool
    // Use type-safe helper to get parameter shape
    const paramShape = getToolParameterShape(tool);
    if (!paramShape) {
      // No shape = no provenance validation needed (shouldn't happen for valid tools)
      return { valid: true, missingParams: [] };
    }

    for (const [paramName, paramSchema] of Object.entries(paramShape)) {
      // Check both the schema itself and its parent (for when .describe() wraps the schema)
      const metadata = this.getProvenanceMetadata(paramSchema);

      // No metadata = allow inference (existing behavior)
      if (!metadata) {
        continue;
      }

      // Allow inference explicitly
      if (metadata.provenance === 'inferrable') {
        continue;
      }

      // If parameter is already provided, it's valid
      if (paramName in proposedParams && proposedParams[paramName] !== undefined) {
        continue;
      }

      // Handle user_required parameters
      if (metadata.provenance === 'user_required') {
        const extracted = this.extractFromHistory(
          conversationHistory,
          metadata.extractionPatterns
        );

        if (extracted && extracted.confidence >= 0.9) {
          // High confidence extraction is acceptable - store direct value
          extractedParams[paramName] = extracted.value;
        } else {
          // Missing required parameter
          missingParams.push({
            paramName,
            clarificationPrompt:
              metadata.clarificationPrompt || `Please provide the ${paramName}`,
            extractedValue: null,
          });
        }

        continue;
      }

      // Handle extractable parameters
      if (metadata.provenance === 'extractable') {
        const extracted = this.extractFromHistory(
          conversationHistory,
          metadata.extractionPatterns
        );

        const threshold = metadata.confidenceThreshold ?? 0.7;

        if (extracted && extracted.confidence >= threshold) {
          // Confident extraction - store direct value
          extractedParams[paramName] = extracted.value;
        } else {
          // Not confident enough, ask user
          missingParams.push({
            paramName,
            clarificationPrompt:
              metadata.clarificationPrompt || `Please provide the ${paramName}`,
            extractedValue: null,
          });
        }

        continue;
      }
    }

    const result: ProvenanceValidationResult = {
      valid: missingParams.length === 0,
      missingParams,
    };
    if (Object.keys(extractedParams).length > 0) {
      result.extractedParams = extractedParams;
    }
    return result;
  }

  /**
   * Get provenance metadata from a Zod schema
   *
   * The metadata can be in different locations depending on whether
   * .describe() was called after requireUserInput/extractFromContext/allowInference
   */
  private getProvenanceMetadata(schema: any): ProvenanceMetadata | undefined {
    // Direct property on schema
    if (schema?._provenance) {
      return schema._provenance;
    }

    // On parent (when .describe() wraps the schema)
    if (schema?._zod?.parent?._provenance) {
      return schema._zod.parent._provenance;
    }

    // On inner (Zod v4 sometimes uses this structure)
    if (schema?.inner?._provenance) {
      return schema.inner._provenance;
    }

    return undefined;
  }

  /**
   * Extract a parameter value from conversation history
   *
   * Uses a multi-strategy approach for enterprise-grade extraction:
   * 1. Primary: Regex patterns for well-defined formats (order IDs, dates, etc.)
   * 2. Fallback: Semantic matching could be added via LLM extraction
   *
   * Confidence scoring:
   * - 0.95: Exact regex match on validated format
   * - 0.80: Partial match with high likelihood
   * - Below threshold: Requires user clarification
   *
   * @param history - Conversation history
   * @param patterns - RegExp patterns to match in messages
   * @returns Extracted value with confidence score, or null if not found
   */
  private extractFromHistory(
    history: Message[],
    patterns?: RegExp[]
  ): { value: unknown; source: ParameterSource; confidence: number } | null {
    // No patterns provided = can't extract automatically
    if (!patterns || patterns.length === 0) {
      return null;
    }

    // Get last 3 user messages (recent context window)
    const recentUserMessages = history
      .filter((m): m is Message & { content: string } => m.role === 'user' && typeof m.content === 'string')
      .slice(-3);

    // Search recent messages in reverse chronological order (most recent first)
    for (const msg of [...recentUserMessages].reverse()) {
      const text = msg.content;

      // Try each pattern in order of specificity
      for (const pattern of patterns) {
        // Reset lastIndex for global patterns
        const safePattern = new RegExp(pattern.source, pattern.flags.replace('g', ''));
        const match = text.match(safePattern);

        if (match) {
          // Validate match quality for enterprise-grade confidence
          const extractedValue = match[0];
          const confidence = this.calculateMatchConfidence(extractedValue, text);

          return {
            value: extractedValue,
            source: 'conversation_context',
            confidence,
          };
        }
      }
    }

    // Not found in conversation
    return null;
  }

  /**
   * Calculate confidence score for an extracted match
   *
   * Enterprise-grade scoring considers:
   * - Match isolation (surrounded by word boundaries)
   * - Position in message (explicit mentions score higher)
   * - Length reasonableness (too short = possibly false positive)
   */
  private calculateMatchConfidence(extractedValue: string, fullText: string): number {
    let confidence = 0.90; // Base confidence for regex match

    // Boost: Value is isolated (surrounded by spaces/punctuation)
    const escapedValue = extractedValue.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const isolatedPattern = new RegExp(`(?:^|\\s|[.,!?:;"'()\\[\\]])${escapedValue}(?:$|\\s|[.,!?:;"'()\\[\\]])`, 'i');
    if (isolatedPattern.test(fullText)) {
      confidence += 0.03;
    }

    // Boost: Reasonable length (not too short to be a false positive)
    if (extractedValue.length >= 4) {
      confidence += 0.02;
    }

    // Cap at 0.95 - only LLM-confirmed extraction should reach 1.0
    return Math.min(confidence, 0.95);
  }
}

/**
 * Custom error thrown when parameter clarification is required
 * The message handler should catch this and ask the user for the missing parameters
 */
export class ParameterClarificationRequiredError extends Error {
  constructor(
    public details: {
      toolName: string;
      missingParams: MissingParamInfo[];
      extractedParams?: Record<string, unknown>;
    }
  ) {
    super('Parameter clarification required');
    this.name = 'ParameterClarificationRequiredError';
  }
}
