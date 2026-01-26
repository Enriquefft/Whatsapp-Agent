/**
 * T109: Classification node
 *
 * A built-in node for classifying user input into categories
 * using a language model.
 */

import type { LanguageModel } from "../../llm/types.js";
import type { Message } from "../../types/message.js";
import type { ConversationState } from "../../types/state.js";
import { defineNode, type GraphNode, type NodeContext } from "../node.js";

/**
 * Configuration for the classification node
 */
export interface ClassifyNodeConfig<S = ConversationState> {
	/** Categories to classify into */
	categories: string[];
	/** Language model to use for classification */
	model?: LanguageModel;
	/** Custom prompt template (receives {input} and {categories} variables) */
	prompt?: string | ((input: string, categories: string[]) => string);
	/** Field to store the classification result (default: 'intent') */
	outputField?: keyof S | string;
	/** Field to store classification confidence (optional) */
	confidenceField?: keyof S | string;
	/** Field to get input from (default: last message content) */
	inputField?: keyof S | string;
	/** Custom input extractor */
	getInput?: (state: S) => string;
	/** Node name (default: 'classify') */
	name?: string;
	/** Node ID (default: 'classify') */
	id?: string;
	/** Whether to allow 'unknown' as a category */
	allowUnknown?: boolean;
	/** Custom retry policy */
	retryPolicy?: {
		maxAttempts: number;
		backoffMs: number;
	};
}

/**
 * Default classification prompt
 */
const DEFAULT_CLASSIFY_PROMPT = `Classify the following user input into one of these categories: {categories}.

User input: "{input}"

Respond with ONLY the category name, nothing else.`;

/**
 * Classification result
 */
export interface ClassificationResult {
	/** The classified category */
	category: string;
	/** Confidence score (0-1) if available */
	confidence?: number;
	/** Raw model response */
	raw?: string;
}

/**
 * Create a classification node
 *
 * @example
 * ```typescript
 * const classifyNode = createClassifyNode({
 *   categories: ['question', 'greeting', 'complaint', 'order'],
 *   outputField: 'intent',
 * });
 *
 * // Use in a graph
 * graph.addNode(classifyNode);
 * ```
 */
export function createClassifyNode<
	S extends ConversationState = ConversationState,
>(config: ClassifyNodeConfig<S>): GraphNode<S> {
	const {
		categories,
		model,
		prompt = DEFAULT_CLASSIFY_PROMPT,
		outputField = "intent",
		confidenceField,
		inputField,
		getInput,
		name = "classify",
		id = "classify",
		allowUnknown = true,
		retryPolicy,
	} = config;

	// Include 'unknown' in valid categories if allowed
	const validCategories = allowUnknown
		? [...categories, "unknown"]
		: categories;

	return defineNode<S>({
		async execute(state: S, context: NodeContext): Promise<Partial<S>> {
			// Extract input text
			const inputText = extractInput(state, {
				...(inputField !== undefined && { inputField }),
				...(getInput !== undefined && { getInput }),
			});

			if (!inputText) {
				context.logger?.warn?.("No input text found for classification");
				const fallback = categories[0];
				if (!fallback) {
					throw new Error("Categories array cannot be empty");
				}
				return {
					[outputField]: allowUnknown ? "unknown" : fallback,
				} as Partial<S>;
			}

			// Build the prompt
			const classificationPrompt = buildPrompt(prompt, inputText, categories);

			// Get the language model from context or config
			const llm = model ?? context.agent.config.model;

			if (!llm) {
				context.logger?.error?.(
					"No language model available for classification",
				);
				const fallback = categories[0];
				if (!fallback) {
					throw new Error("Categories array cannot be empty");
				}
				return {
					[outputField]: allowUnknown ? "unknown" : fallback,
				} as Partial<S>;
			}

			try {
				// Call the LLM
				const response = await callLLM(llm, classificationPrompt);

				// Parse the classification result
				const result = parseClassificationResult(response, validCategories);

				// Build the state update
				const update: Record<string, unknown> = {
					[outputField]: result.category,
				};

				if (confidenceField && result.confidence !== undefined) {
					update[confidenceField as string] = result.confidence;
				}

				context.logger?.debug?.(`Classified as: ${result.category}`);

				return update as Partial<S>;
			} catch (error) {
				context.logger?.error?.("Classification failed", { error });

				// Return unknown or first category on error
				const fallback = categories[0];
				if (!fallback) {
					throw new Error("Categories array cannot be empty");
				}
				return {
					[outputField]: allowUnknown ? "unknown" : fallback,
				} as Partial<S>;
			}
		},
		id,
		name,
		retryPolicy: retryPolicy ?? {
			backoffMs: 100,
			maxAttempts: 2,
		},
		timeout: 30000, // 30 second timeout
	});
}

/**
 * Extract input text from state
 */
function extractInput<S extends ConversationState>(
	state: S,
	options: {
		inputField?: keyof S | string;
		getInput?: (state: S) => string;
	},
): string {
	// Use custom extractor if provided
	if (options.getInput) {
		return options.getInput(state);
	}

	// Use specified input field
	if (options.inputField) {
		const value = state[options.inputField as keyof S];
		return typeof value === "string" ? value : "";
	}

	// Default: get last user message content
	const messages = state.messages ?? [];
	const lastUserMessage = [...messages]
		.reverse()
		.find((m: Message) => m.role === "user");

	return lastUserMessage?.content ?? "";
}

/**
 * Build the classification prompt
 */
function buildPrompt(
	template: string | ((input: string, categories: string[]) => string),
	input: string,
	categories: string[],
): string {
	if (typeof template === "function") {
		return template(input, categories);
	}

	return template
		.replace("{input}", input)
		.replace("{categories}", categories.join(", "));
}

/**
 * Call the language model
 */
async function callLLM(model: LanguageModel, prompt: string): Promise<string> {
	// The LanguageModel interface should have a generate or complete method
	// This is a simplified implementation - actual implementation depends on your LLM interface
	if (
		typeof model === "object" &&
		"generate" in model &&
		typeof model.generate === "function"
	) {
		const result = await model.generate({ prompt });
		return typeof result === "string" ? result : (result.text ?? "");
	}

	if (
		typeof model === "object" &&
		"complete" in model &&
		typeof model.complete === "function"
	) {
		const result = await model.complete(prompt);
		return typeof result === "string" ? result : (result.text ?? "");
	}

	if (
		typeof model === "object" &&
		"chat" in model &&
		typeof model.chat === "function"
	) {
		const result = await model.chat([{ content: prompt, role: "user" }]);
		return typeof result === "string" ? result : (result.content ?? "");
	}

	throw new Error(
		"Language model does not have a recognized generation method",
	);
}

/**
 * Parse the classification result from LLM response
 */
function parseClassificationResult(
	response: string,
	validCategories: string[],
): ClassificationResult {
	// Clean and normalize the response
	const cleaned = response.trim().toLowerCase();

	// Try to find an exact match
	for (const category of validCategories) {
		if (cleaned === category.toLowerCase()) {
			return { category, confidence: 1.0, raw: response };
		}
	}

	// Try to find a partial match (category contained in response)
	for (const category of validCategories) {
		if (cleaned.includes(category.toLowerCase())) {
			return { category, confidence: 0.8, raw: response };
		}
	}

	// No match found - return unknown or first category
	const defaultCategory = validCategories.includes("unknown")
		? "unknown"
		: (validCategories[0] ?? "unknown");

	return {
		category: defaultCategory,
		confidence: 0.0,
		raw: response,
	};
}

// =============================================================================
// Multi-Label Classification
// =============================================================================

/**
 * Configuration for multi-label classification
 */
export interface MultiClassifyNodeConfig<S = ConversationState>
	extends Omit<ClassifyNodeConfig<S>, "outputField"> {
	/** Field to store the classification results (array of categories) */
	outputField?: keyof S | string;
	/** Maximum number of categories to return */
	maxCategories?: number;
	/** Minimum confidence threshold */
	minConfidence?: number;
}

/**
 * Create a multi-label classification node
 *
 * @example
 * ```typescript
 * const classifyNode = createMultiClassifyNode({
 *   categories: ['urgent', 'technical', 'billing', 'feature-request'],
 *   outputField: 'labels',
 *   maxCategories: 3,
 * });
 * ```
 */
export function createMultiClassifyNode<
	S extends ConversationState = ConversationState,
>(config: MultiClassifyNodeConfig<S>): GraphNode<S> {
	const {
		categories,
		model,
		outputField = "labels",
		maxCategories = categories.length,
		minConfidence = 0.5,
		name = "multi-classify",
		id = "multi-classify",
		retryPolicy,
		...rest
	} = config;

	const multiClassifyPrompt = `Classify the following user input into one or more of these categories: {categories}.

User input: "{input}"

Respond with a comma-separated list of applicable categories. If none apply, respond with "none".`;

	return defineNode<S>({
		async execute(state: S, context: NodeContext): Promise<Partial<S>> {
			const inputText = extractInput(state, rest);

			if (!inputText) {
				return { [outputField]: [] } as Partial<S>;
			}

			const prompt = multiClassifyPrompt
				.replace("{input}", inputText)
				.replace("{categories}", categories.join(", "));

			const llm = model ?? context.agent.config.model;

			if (!llm) {
				return { [outputField]: [] } as Partial<S>;
			}

			try {
				const response = await callLLM(llm, prompt);
				const labels = parseMultiClassificationResult(
					response,
					categories,
					maxCategories,
				);

				return { [outputField]: labels } as Partial<S>;
			} catch (error) {
				context.logger?.error?.("Multi-classification failed", { error });
				return { [outputField]: [] } as Partial<S>;
			}
		},
		id,
		name,
		retryPolicy: retryPolicy ?? {
			backoffMs: 100,
			maxAttempts: 2,
		},
		timeout: 30000,
	});
}

/**
 * Parse multi-label classification result
 */
function parseMultiClassificationResult(
	response: string,
	validCategories: string[],
	maxCategories: number,
): string[] {
	const cleaned = response.trim().toLowerCase();

	if (cleaned === "none" || cleaned === "") {
		return [];
	}

	// Split by comma and filter valid categories
	const parts = cleaned.split(/[,\s]+/).map((s) => s.trim());
	const matched: string[] = [];

	for (const part of parts) {
		for (const category of validCategories) {
			if (
				part === category.toLowerCase() ||
				part.includes(category.toLowerCase())
			) {
				if (!matched.includes(category)) {
					matched.push(category);
				}
				break;
			}
		}
	}

	return matched.slice(0, maxCategories);
}

// =============================================================================
// Binary Classification
// =============================================================================

/**
 * Configuration for binary classification
 */
export interface BinaryClassifyNodeConfig<S = ConversationState>
	extends Omit<ClassifyNodeConfig<S>, "categories" | "outputField"> {
	/** The question to answer (e.g., "Is this a complaint?") */
	question: string;
	/** Field to store the boolean result */
	outputField?: keyof S | string;
}

/**
 * Create a binary (yes/no) classification node
 *
 * @example
 * ```typescript
 * const isComplaint = createBinaryClassifyNode({
 *   question: 'Is this message a complaint or expression of dissatisfaction?',
 *   outputField: 'isComplaint',
 * });
 * ```
 */
export function createBinaryClassifyNode<
	S extends ConversationState = ConversationState,
>(config: BinaryClassifyNodeConfig<S>): GraphNode<S> {
	const {
		question,
		model,
		outputField = "result",
		name = "binary-classify",
		id = "binary-classify",
		retryPolicy,
		...rest
	} = config;

	const binaryPrompt = `Answer the following question about the user input with only "yes" or "no".

Question: ${question}

User input: "{input}"

Answer (yes or no):`;

	return defineNode<S>({
		async execute(state: S, context: NodeContext): Promise<Partial<S>> {
			const inputText = extractInput(state, rest);

			if (!inputText) {
				return { [outputField]: false } as Partial<S>;
			}

			const prompt = binaryPrompt.replace("{input}", inputText);
			const llm = model ?? context.agent.config.model;

			if (!llm) {
				return { [outputField]: false } as Partial<S>;
			}

			try {
				const response = await callLLM(llm, prompt);
				const result = parseBinaryResult(response);

				return { [outputField]: result } as Partial<S>;
			} catch (error) {
				context.logger?.error?.("Binary classification failed", { error });
				return { [outputField]: false } as Partial<S>;
			}
		},
		id,
		name,
		retryPolicy: retryPolicy ?? {
			backoffMs: 100,
			maxAttempts: 2,
		},
		timeout: 30000,
	});
}

/**
 * Parse binary classification result
 */
function parseBinaryResult(response: string): boolean {
	const cleaned = response.trim().toLowerCase();
	return cleaned === "yes" || cleaned === "true" || cleaned === "1";
}

// =============================================================================
// Hybrid Classification (Regex Fast-Path + LLM Fallback)
// =============================================================================

/**
 * Configuration for hybrid classification node
 */
export interface HybridClassifyNodeConfig<S = ConversationState>
	extends ClassifyNodeConfig<S> {
	/**
	 * Regex patterns for fast-path classification
	 * Maps category names to array of regex patterns
	 *
	 * @example
	 * {
	 *   emergency: [/sangrado/i, /hemorragia/i, /desmayo/i],
	 *   greeting: [/^hola$/i, /^hi$/i, /buenos días/i]
	 * }
	 */
	regexPatterns?: Record<string, RegExp[]>;
	/**
	 * Confidence threshold for regex matches (0-1)
	 * If regex match confidence >= threshold, skip LLM
	 * @default 0.9
	 */
	regexConfidenceThreshold?: number;
	/**
	 * Analytics tracker for recording classification decisions
	 */
	analytics?: {
		track(event: {
			conversationId: string;
			timestamp: string;
			userMessage: string;
			detectedIntent: string;
			confidence: number;
			source: "regex" | "llm" | "hybrid";
			responseTimeMs: number;
		}): void | Promise<void>;
	};
}

/**
 * Hybrid classification result
 */
export interface HybridClassificationResult extends ClassificationResult {
	/** Whether regex was used for classification */
	source: "regex" | "llm";
	/** Response time in milliseconds */
	responseTimeMs: number;
}

/**
 * Create a hybrid classification node with regex fast-path
 *
 * This node attempts regex pattern matching first (< 1ms).
 * If a high-confidence regex match is found, it returns immediately.
 * Otherwise, it falls back to LLM classification (200-500ms).
 *
 * @example
 * ```typescript
 * const classifyNode = createHybridClassifyNode({
 *   categories: ['emergency', 'symptoms', 'sales', 'general'],
 *   regexPatterns: {
 *     emergency: [
 *       /sangrado/i,
 *       /hemorragia/i,
 *       /desmayo/i,
 *       /emergencia/i
 *     ],
 *     greeting: [/^hola$/i, /^hi$/i, /buenos días/i]
 *   },
 *   outputField: 'detectedIntent',
 *   confidenceField: 'intentConfidence',
 *   analytics: analyticsTracker,
 * });
 * ```
 */
export function createHybridClassifyNode<
	S extends ConversationState = ConversationState,
>(config: HybridClassifyNodeConfig<S>): GraphNode<S> {
	const {
		categories,
		model,
		prompt = DEFAULT_CLASSIFY_PROMPT,
		outputField = "intent",
		confidenceField,
		inputField,
		getInput,
		name = "hybrid-classify",
		id = "hybrid-classify",
		allowUnknown = true,
		retryPolicy,
		regexPatterns = {},
		regexConfidenceThreshold = 0.9,
		analytics,
	} = config;

	const validCategories = allowUnknown
		? [...categories, "unknown"]
		: categories;

	return defineNode<S>({
		async execute(state: S, context: NodeContext): Promise<Partial<S>> {
			const startTime = Date.now();

			// Extract input text
			const inputText = extractInput(state, {
				...(inputField !== undefined && { inputField }),
				...(getInput !== undefined && { getInput }),
			});

			if (!inputText) {
				context.logger?.warn?.("No input text found for classification");
				const fallback = categories[0];
				if (!fallback) {
					throw new Error("Categories array cannot be empty");
				}
				return buildStateUpdate(
					outputField as string,
					confidenceField as string | undefined,
					allowUnknown ? "unknown" : fallback,
					0.0
				) as Partial<S>;
			}

			// PHASE 1: Try regex fast-path
			const regexResult = tryRegexClassification(
				inputText,
				regexPatterns,
				validCategories
			);

			if (regexResult && regexResult.confidence !== undefined && regexResult.confidence >= regexConfidenceThreshold) {
				const responseTimeMs = Date.now() - startTime;

				context.logger?.debug?.(
					`Hybrid classification (regex): ${regexResult.category} (${responseTimeMs}ms)`
				);

				// Track analytics
				if (analytics) {
					void trackAnalytics(analytics, {
						conversationId: state.conversationId,
						timestamp: new Date().toISOString(),
						userMessage: inputText,
						detectedIntent: regexResult.category,
						confidence: regexResult.confidence,
						source: "regex",
						responseTimeMs,
					});
				}

				return buildStateUpdate(
					outputField as string,
					confidenceField as string | undefined,
					regexResult.category,
					regexResult.confidence
				) as Partial<S>;
			}

			// PHASE 2: Fall back to LLM classification
			const classificationPrompt = buildPrompt(prompt, inputText, categories);
			const llm = model ?? context.agent.config.model;

			if (!llm) {
				context.logger?.error?.(
					"No language model available for classification"
				);
				const fallback = categories[0];
				if (!fallback) {
					throw new Error("Categories array cannot be empty");
				}
				const fallbackCategory = allowUnknown ? "unknown" : fallback;
				return buildStateUpdate(
					outputField as string,
					confidenceField as string | undefined,
					fallbackCategory,
					0.0
				) as Partial<S>;
			}

			try {
				const response = await callLLM(llm, classificationPrompt);
				const llmResult = parseClassificationResult(response, validCategories);
				const responseTimeMs = Date.now() - startTime;

				context.logger?.debug?.(
					`Hybrid classification (llm): ${llmResult.category} (${responseTimeMs}ms)`
				);

				// Track analytics
				if (analytics) {
					void trackAnalytics(analytics, {
						conversationId: state.conversationId,
						timestamp: new Date().toISOString(),
						userMessage: inputText,
						detectedIntent: llmResult.category,
						confidence: llmResult.confidence ?? 0.0,
						source: "llm",
						responseTimeMs,
					});
				}

				return buildStateUpdate(
					outputField as string,
					confidenceField as string | undefined,
					llmResult.category,
					llmResult.confidence
				) as Partial<S>;
			} catch (error) {
				context.logger?.error?.("Hybrid classification failed", { error });

				const fallback = categories[0];
				if (!fallback) {
					throw new Error("Categories array cannot be empty");
				}
				const fallbackCategory = allowUnknown ? "unknown" : fallback;
				return buildStateUpdate(
					outputField as string,
					confidenceField as string | undefined,
					fallbackCategory,
					0.0
				) as Partial<S>;
			}
		},
		id,
		name,
		retryPolicy: retryPolicy ?? {
			backoffMs: 100,
			maxAttempts: 2,
		},
		timeout: 30000,
	});
}

/**
 * Try regex classification
 */
function tryRegexClassification(
	input: string,
	patterns: Record<string, RegExp[]>,
	validCategories: string[]
): ClassificationResult | null {
	const lowerInput = input.toLowerCase();

	// Track matches and their confidence
	const matches: Array<{ category: string; confidence: number }> = [];

	for (const [category, regexList] of Object.entries(patterns)) {
		// Skip if category not in valid list
		if (!validCategories.includes(category)) {
			continue;
		}

		// Check each pattern for this category
		let matchCount = 0;
		for (const regex of regexList) {
			if (regex.test(lowerInput)) {
				matchCount++;
			}
		}

		if (matchCount > 0) {
			// Calculate confidence based on match ratio
			const confidence = Math.min(matchCount / regexList.length, 1.0);
			matches.push({ category, confidence });
		}
	}

	// No matches found
	if (matches.length === 0) {
		return null;
	}

	// Return highest confidence match
	matches.sort((a, b) => b.confidence - a.confidence);
	const best = matches[0];

	if (!best) {
		return null; // Should never happen after length check, but satisfies TS
	}

	return {
		category: best.category,
		confidence: best.confidence,
		raw: input,
	};
}

/**
 * Build state update object
 */
function buildStateUpdate(
	outputField: string,
	confidenceField: string | undefined,
	category: string,
	confidence: number | undefined
): Record<string, unknown> {
	const update: Record<string, unknown> = {
		[outputField]: category,
	};

	if (confidenceField && confidence !== undefined) {
		update[confidenceField] = confidence;
	}

	return update;
}

/**
 * Track analytics event
 */
async function trackAnalytics(
	analytics: NonNullable<HybridClassifyNodeConfig["analytics"]>,
	event: {
		conversationId: string;
		timestamp: string;
		userMessage: string;
		detectedIntent: string;
		confidence: number;
		source: "regex" | "llm";
		responseTimeMs: number;
	}
): Promise<void> {
	try {
		await analytics.track(event);
	} catch (error) {
		// Silently fail analytics - don't block classification
		console.error("Analytics tracking failed:", error);
	}
}
