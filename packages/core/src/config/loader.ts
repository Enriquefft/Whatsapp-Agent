/**
 * Configuration Loader
 * Loads and validates bot configuration from YAML or JSON files
 */

import { readFile } from "node:fs/promises";
import { z } from "zod";
import { parse as parseYAML } from "yaml";

// =============================================================================
// Configuration Schema
// =============================================================================

/**
 * Keyword configuration schema
 */
export const KeywordConfigSchema = z.record(
	z.string(),
	z.union([z.array(z.string()), z.record(z.string(), z.array(z.string()))])
);

/**
 * Prompt configuration schema
 */
export const PromptConfigSchema = z.record(z.string(), z.string());

/**
 * Threshold configuration schema
 */
export const ThresholdConfigSchema = z.record(
	z.string(),
	z.union([z.number(), z.record(z.string(), z.number())])
);

/**
 * Recommendation configuration schema
 */
export const RecommendationConfigSchema = z.record(
	z.string(),
	z.array(z.string())
);

/**
 * Bot configuration schema
 */
export const BotConfigurationSchema = z.object({
	keywords: KeywordConfigSchema,
	prompts: PromptConfigSchema,
	thresholds: ThresholdConfigSchema,
	recommendations: RecommendationConfigSchema.optional(),
	// Allow additional custom fields
	custom: z.record(z.string(), z.unknown()).optional(),
});

// =============================================================================
// Configuration Types
// =============================================================================

export type KeywordConfig = z.infer<typeof KeywordConfigSchema>;
export type PromptConfig = z.infer<typeof PromptConfigSchema>;
export type ThresholdConfig = z.infer<typeof ThresholdConfigSchema>;
export type RecommendationConfig = z.infer<typeof RecommendationConfigSchema>;
export type BotConfiguration = z.infer<typeof BotConfigurationSchema>;

// =============================================================================
// YAML Parser Interface
// =============================================================================

/**
 * YAML parser interface - compatible with js-yaml, yaml, or custom parsers
 */
export interface YAMLParser {
	parse(content: string): unknown;
}

/**
 * Built-in simple YAML parser for basic cases
 * For complex YAML features, use js-yaml or yaml package
 *
 * Limitations:
 * - No anchors/aliases
 * - No multi-document
 * - Basic types only (string, number, boolean, null, array, object)
 */
export class SimpleYAMLParser implements YAMLParser {
	parse(content: string): unknown {
		const lines = content.split("\n");
		const result: Record<string, unknown> = {};
		const stack: Array<{ obj: Record<string, unknown>; indent: number }> = [
			{ obj: result, indent: -1 },
		];
		let currentKey = "";
		let currentIndent = 0;
		let multilineValue = "";
		let inMultiline = false;

		// Helper to safely get top of stack (stack is never empty - initialized with result)
		const top = () => {
			const topItem = stack[stack.length - 1];
			if (!topItem) throw new Error("YAML parser stack underflow");
			return topItem;
		};

		for (let line of lines) {
			// Skip comments and empty lines
			if (line.trim().startsWith("#") || line.trim() === "") {
				continue;
			}

			// Calculate indentation
			const indent = line.search(/\S/);
			if (indent === -1) continue; // Empty line

			line = line.trim();

			// Handle multiline strings (pipe |)
			if (inMultiline) {
				if (indent > currentIndent) {
					multilineValue += (multilineValue ? "\n" : "") + line;
					continue;
				}
				// End of multiline
				top().obj[currentKey] = multilineValue;
				inMultiline = false;
				multilineValue = "";
			}

			// Pop stack if dedented
			while (stack.length > 1) {
				const stackTop = stack[stack.length - 1];
				if (!stackTop || indent > stackTop.indent) break;
				stack.pop();
			}

			// Handle key-value pairs
			const colonIdx = line.indexOf(":");
			if (colonIdx > -1) {
				const key = line.substring(0, colonIdx).trim();
				const value = line.substring(colonIdx + 1).trim();

				currentKey = key;
				currentIndent = indent;

				if (value === "") {
					// Nested object
					const newObj: Record<string, unknown> = {};
					top().obj[key] = newObj;
					stack.push({ obj: newObj, indent });
				} else if (value === "|") {
					// Multiline string
					inMultiline = true;
					multilineValue = "";
				} else {
					// Direct value
					top().obj[key] = this.parseValue(value);
				}
			} else if (line.startsWith("- ")) {
				// Array item
				const value = line.substring(2).trim();
				const parent = top().obj;

				if (!Array.isArray(parent[currentKey])) {
					parent[currentKey] = [];
				}

				(parent[currentKey] as unknown[]).push(this.parseValue(value));
			}
		}

		// Handle trailing multiline
		if (inMultiline) {
			top().obj[currentKey] = multilineValue;
		}

		return result;
	}

	private parseValue(value: string): unknown {
		// Remove quotes
		if (
			(value.startsWith('"') && value.endsWith('"')) ||
			(value.startsWith("'") && value.endsWith("'"))
		) {
			return value.slice(1, -1);
		}

		// Boolean
		if (value === "true") return true;
		if (value === "false") return false;

		// Null
		if (value === "null") return null;

		// Number
		if (/^-?\d+\.?\d*$/.test(value)) {
			return Number.parseFloat(value);
		}

		// String
		return value;
	}
}

// =============================================================================
// Configuration Loader
// =============================================================================

/**
 * Configuration loader options
 */
export interface LoadConfigurationOptions {
	/** File path to configuration */
	path: string;
	/** Format (auto-detected from extension if not provided) */
	format?: "yaml" | "json";
	/** Custom YAML parser (defaults to SimpleYAMLParser) */
	yamlParser?: YAMLParser;
	/** Custom validation schema (defaults to BotConfigurationSchema) */
	schema?: z.ZodType<BotConfiguration>;
}

/**
 * Load and validate bot configuration from file
 *
 * @param options - Loader options
 * @returns Validated bot configuration
 * @throws Error if file not found, parse error, or validation error
 *
 * @example
 * ```typescript
 * import { loadConfiguration } from "whatsagent";
 *
 * // Auto-detect format from extension
 * const config = await loadConfiguration({
 *   path: "./config/bot.yaml"
 * });
 *
 * // Explicit format
 * const config = await loadConfiguration({
 *   path: "./config/bot.json",
 *   format: "json"
 * });
 *
 * // Custom YAML parser (for complex features)
 * import yaml from "js-yaml";
 * const config = await loadConfiguration({
 *   path: "./config/bot.yaml",
 *   yamlParser: { parse: (s) => yaml.load(s) }
 * });
 * ```
 */
export async function loadConfiguration(
	options: LoadConfigurationOptions
): Promise<BotConfiguration> {
	// Read file
	let content: string;
	try {
		content = await readFile(options.path, "utf-8");
	} catch (error) {
		throw new Error(
			`Failed to read configuration file at ${options.path}: ${error instanceof Error ? error.message : String(error)}`
		);
	}

	// Determine format
	const format =
		options.format ??
		(options.path.endsWith(".yaml") || options.path.endsWith(".yml")
			? "yaml"
			: "json");

	// Parse content
	let parsed: unknown;
	try {
		if (format === "yaml") {
			// Use proper YAML parser by default, fallback to custom parser if provided
			if (options.yamlParser) {
				parsed = options.yamlParser.parse(content);
			} else {
				parsed = parseYAML(content);
			}
		} else {
			parsed = JSON.parse(content);
		}
	} catch (error) {
		throw new Error(
			`Failed to parse ${format.toUpperCase()} configuration: ${error instanceof Error ? error.message : String(error)}`
		);
	}

	// Validate with schema
	const schema = options.schema ?? BotConfigurationSchema;
	try {
		return schema.parse(parsed);
	} catch (error) {
		if (error instanceof z.ZodError) {
			const issues = error.issues
				.map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
				.join("\n");
			throw new Error(
				`Configuration validation failed:\n${issues}\n\nFile: ${options.path}`
			);
		}
		throw error;
	}
}

/**
 * Synchronous configuration loader (for environments without async fs)
 * Requires providing raw configuration object
 *
 * @param config - Raw configuration object
 * @param schema - Optional custom validation schema
 * @returns Validated bot configuration
 *
 * @example
 * ```typescript
 * import { loadConfigurationSync } from "whatsagent";
 * import { readFileSync } from "fs";
 * import yaml from "js-yaml";
 *
 * const raw = yaml.load(readFileSync("./config/bot.yaml", "utf-8"));
 * const config = loadConfigurationSync(raw);
 * ```
 */
export function loadConfigurationSync(
	config: unknown,
	schema?: z.ZodType<BotConfiguration>
): BotConfiguration {
	const validationSchema = schema ?? BotConfigurationSchema;

	try {
		return validationSchema.parse(config);
	} catch (error) {
		if (error instanceof z.ZodError) {
			const issues = error.issues
				.map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
				.join("\n");
			throw new Error(`Configuration validation failed:\n${issues}`);
		}
		throw error;
	}
}
