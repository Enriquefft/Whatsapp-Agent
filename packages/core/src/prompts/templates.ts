/**
 * System Prompt Templates
 * Anti-hallucination prompt generation for tools with required parameters
 */

import { type Tool, getToolParameterShape } from "../types/tool.js";
import type { ProvenanceMetadata } from "../tools/provenance.js";

/**
 * Get provenance metadata from a Zod schema
 * The metadata can be in different locations depending on whether
 * .describe() was called after requireUserInput/extractFromContext/allowInference
 */
function getProvenanceMetadata(schema: unknown): ProvenanceMetadata | undefined {
  const s = schema as {
    _provenance?: ProvenanceMetadata;
    _zod?: { parent?: { _provenance?: ProvenanceMetadata } };
    inner?: { _provenance?: ProvenanceMetadata };
  };
  // Direct property on schema
  if (s?._provenance) {
    return s._provenance;
  }
  // On parent (when .describe() wraps the schema)
  if (s?._zod?.parent?._provenance) {
    return s._zod.parent._provenance;
  }
  // On inner (Zod v4 sometimes uses this structure)
  if (s?.inner?._provenance) {
    return s.inner._provenance;
  }
  return undefined;
}

/**
 * Generate a safe system prompt with anti-hallucination instructions
 *
 * Analyzes tools to find parameters marked as requiring user input,
 * then augments the base prompt with instructions to ask for these parameters
 * rather than inferring or making up values.
 *
 * @param basePrompt - The base system prompt
 * @param tools - Array of tools available to the agent
 * @returns Enhanced system prompt with anti-hallucination instructions
 *
 * @example
 * ```typescript
 * const tools = [lookupOrderTool]; // has requireUserInput(orderId)
 * const basePrompt = "You are a customer support assistant.";
 * const safePrompt = createSafeSystemPrompt(basePrompt, tools);
 *
 * // Result will include:
 * // "IMPORTANT TOOL USAGE RULES:
 * //  When using tools, you MUST ask the user for required information...
 * //  Tools with required parameters:
 * //  - lookup_order: Look up order status
 * //    * orderId: REQUIRED - Ask: 'What's your order ID?'"
 * ```
 */
export function createSafeSystemPrompt(basePrompt: string, tools: Tool[]): string {
  // Find all tools that have parameters requiring user input
  const toolInstructions = tools
    .map((tool) => {
      // Use type-safe helper to get parameter shape
      const paramShape = getToolParameterShape(tool);
      if (!paramShape) {
        return null;
      }
      const requiredParams = Object.entries(paramShape)
        .filter(([_, schema]) => {
          const metadata = getProvenanceMetadata(schema);
          return metadata?.provenance === 'user_required';
        })
        .map(([name, schema]) => {
          const metadata = getProvenanceMetadata(schema);
          const prompt =
            metadata?.clarificationPrompt || `Ask user for ${name}`;
          return `  * ${name}: REQUIRED - ${prompt}`;
        });

      if (requiredParams.length === 0) {
        return null;
      }

      return `- ${tool.name}: ${tool.description}\n${requiredParams.join('\n')}`;
    })
    .filter(Boolean)
    .join('\n\n');

  // Build the enhanced prompt with conversational guidelines
  const conversationalGuidelines = `
CONVERSATION GUIDELINES:
- Respond naturally to greetings and casual messages. If someone says "hi", greet them and ask how you can help.
- DO NOT assume what the user wants. Wait for them to express their need.
- DO NOT proactively mention tools or their capabilities unless the user asks about them or their request clearly requires a tool.
- Keep responses conversational and relevant to what the user actually said.`;

  // If no tools with required parameters, add just conversational guidelines
  if (!toolInstructions) {
    return `${basePrompt}
${conversationalGuidelines}`;
  }

  // Append both conversational guidelines and anti-hallucination instructions
  return `${basePrompt}
${conversationalGuidelines}

TOOL USAGE RULES:
When the user DOES request something that requires a tool:
- You MUST ask for required information if not already provided in the conversation.
- NEVER use placeholder, example, or made-up values for required parameters.
- NEVER infer or guess values for parameters marked as REQUIRED.

Tools with required parameters:
${toolInstructions}

If a user's request is missing required information, ask them directly before calling the tool.
Always wait for the user to provide the information before proceeding.`;
}

/**
 * Create a system prompt for tools without any user input requirements
 *
 * Use this when all tool parameters can be safely inferred by the LLM.
 *
 * @param basePrompt - The base system prompt
 * @param tools - Array of tools available to the agent
 * @returns Enhanced system prompt with tool usage guidelines
 */
export function createGeneralToolPrompt(basePrompt: string, tools: Tool[]): string {
  if (tools.length === 0) {
    return basePrompt;
  }

  const toolList = tools
    .map((t) => `- ${t.name}: ${t.description}`)
    .join('\n');

  return `${basePrompt}

CONVERSATION GUIDELINES:
- Respond naturally to greetings and casual messages.
- DO NOT assume what the user wants. Wait for them to express their need.
- Only use tools when the user's request clearly requires them.

You have access to the following tools:
${toolList}

Use these tools when appropriate to help the user.`;
}
