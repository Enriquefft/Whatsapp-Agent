/**
 * Pausiva Configuration Loader
 * Centralized configuration management using WhatsAgent's config system
 */

import { loadConfiguration, type BotConfiguration, BotConfigurationSchema } from "whatsagent";
import { join } from "node:path";
import { readFileSync } from "node:fs";
import { parse as parseYAML } from "yaml";

// =============================================================================
// Configuration Cache
// =============================================================================

let cachedConfig: BotConfiguration | null = null;

/**
 * Load Pausiva configuration from YAML
 * Caches the configuration for subsequent calls
 *
 * @returns Promise<BotConfiguration>
 */
export async function loadPausivaConfig(): Promise<BotConfiguration> {
	if (cachedConfig) {
		return cachedConfig;
	}

	const configPath = join(process.cwd(), "config", "pausiva.config.yaml");

	try {
		cachedConfig = await loadConfiguration({ path: configPath });
		return cachedConfig;
	} catch (error) {
		console.error("Failed to load Pausiva configuration:", error);
		throw new Error(
			`Unable to load configuration from ${configPath}: ${error instanceof Error ? error.message : String(error)}`
		);
	}
}

/**
 * Get cached configuration synchronously
 * Auto-loads configuration on first access
 *
 * @throws Error if configuration loading fails
 */
export function getPausivaConfig(): BotConfiguration {
	if (!cachedConfig) {
		// Lazy load: Try to load config synchronously on first access
		const configPath = join(process.cwd(), "config", "pausiva.config.yaml");
		try {
			// Use synchronous file read for lazy loading
			const content = readFileSync(configPath, "utf-8");
			const parsed = parseYAML(content);
			cachedConfig = BotConfigurationSchema.parse(parsed);

			console.log("[Pausiva Config] Lazy-loaded configuration from", configPath);
		} catch (error) {
			throw new Error(
				`Failed to lazy-load configuration from ${configPath}: ${error instanceof Error ? error.message : String(error)}`
			);
		}
	}
	return cachedConfig;
}

/**
 * Reset cached configuration (useful for testing)
 */
export function resetPausivaConfig(): void {
	cachedConfig = null;
}

// =============================================================================
// Typed Config Helpers
// =============================================================================

/**
 * Get symptom keywords from config
 * Returns nested structure: { category: string[] }
 */
export function getSymptomKeywords(): Record<string, string[]> {
	const config = getPausivaConfig();
	const symptoms = config.keywords.symptoms;

	if (typeof symptoms === "object" && !Array.isArray(symptoms)) {
		// Return as-is if already nested object
		return symptoms as Record<string, string[]>;
	}

	throw new Error("Invalid symptoms configuration: expected nested object");
}

/**
 * Get high-risk keywords from config
 */
export function getHighRiskKeywords(): string[] {
	const config = getPausivaConfig();
	const highRisk = config.keywords.highRisk;

	if (Array.isArray(highRisk)) {
		return highRisk;
	}

	throw new Error("Invalid highRisk configuration: expected array");
}

/**
 * Get sales keywords from config
 */
export function getSalesKeywords(): string[] {
	const config = getPausivaConfig();
	const sales = config.keywords.sales;

	if (Array.isArray(sales)) {
		return sales;
	}

	throw new Error("Invalid sales configuration: expected array");
}

/**
 * Get system prompt from config
 */
export function getSystemPrompt(): string {
	const config = getPausivaConfig();
	return config.prompts.systemPrompt ?? "";
}

/**
 * Get severity thresholds from config
 */
export function getSeverityThresholds(): { high: number; medium: number; low: number } {
	const config = getPausivaConfig();
	const severity = config.thresholds.severity;

	if (typeof severity === "object" && !Array.isArray(severity)) {
		return {
			high: (severity as Record<string, number>).high ?? 80,
			medium: (severity as Record<string, number>).medium ?? 50,
			low: (severity as Record<string, number>).low ?? 0,
		};
	}

	throw new Error("Invalid severity configuration: expected nested object");
}

/**
 * Get negotiation thresholds from config
 */
export function getNegotiationThresholds(): { maxAttempts: number } {
	const config = getPausivaConfig();
	const negotiation = config.thresholds.negotiation;

	if (typeof negotiation === "object" && !Array.isArray(negotiation)) {
		return {
			maxAttempts: (negotiation as Record<string, number>).maxAttempts ?? 2,
		};
	}

	throw new Error("Invalid negotiation configuration: expected nested object");
}

/**
 * Get symptom recommendations from config
 */
export function getSymptomRecommendations(): Record<string, string[]> {
	const config = getPausivaConfig();
	return config.recommendations ?? {};
}

/**
 * Get regex confidence threshold from config
 */
export function getRegexConfidenceThreshold(): number {
	const config = getPausivaConfig();
	const confidence = config.thresholds.confidence;

	if (typeof confidence === "object" && !Array.isArray(confidence)) {
		return (confidence as Record<string, number>).regexThreshold ?? 0.9;
	}

	return 0.9; // Default fallback
}

/**
 * Convert keyword arrays to RegExp patterns
 * Helper for hybrid classification
 */
export function keywordsToRegexPatterns(
	keywords: Record<string, string[]>
): Record<string, RegExp[]> {
	const patterns: Record<string, RegExp[]> = {};

	for (const [category, words] of Object.entries(keywords)) {
		patterns[category] = words.map(
			(keyword) => new RegExp(`\\b${keyword}\\b`, "i")
		);
	}

	return patterns;
}
