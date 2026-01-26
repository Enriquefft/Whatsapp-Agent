#!/usr/bin/env bun
/**
 * Fine-Tuning Dataset Exporter
 * Exports conversation data for training custom intent classification models
 *
 * Usage:
 *   bun run scripts/export-finetuning-dataset.ts [options]
 *
 * Options:
 *   --format <format>     Output format: openai, anthropic, jsonl (default: openai)
 *   --output <file>       Output file path (default: ./finetuning-dataset.jsonl)
 *   --min-confidence <n>  Minimum confidence threshold (default: 0.8)
 *   --limit <n>           Maximum number of examples (default: unlimited)
 *   --category <cat>      Filter by category (high_risk, symptoms, sales, general)
 */

import { db } from "../lib/db/client";
import { routingAnalytics } from "../lib/db/schema";
import { eq } from "drizzle-orm";
import { writeFile } from "node:fs/promises";

// =============================================================================
// CLI Arguments
// =============================================================================

const args = process.argv.slice(2);

function getArg(flag: string, defaultValue: string): string {
	const index = args.indexOf(flag);
	if (index >= 0 && index + 1 < args.length) {
		const value = args[index + 1];
		if (value !== undefined) return value;
	}
	return defaultValue;
}

const format = getArg("--format", "openai");
const outputPath = getArg("--output", "./finetuning-dataset.jsonl");
const minConfidence = parseFloat(getArg("--min-confidence", "0.8"));
const limitArg = getArg("--limit", "");
const limit = limitArg ? parseInt(limitArg, 10) : undefined;
const categoryFilter = getArg("--category", "");

// =============================================================================
// Types
// =============================================================================

interface IntentExample {
	userMessage: string;
	intent: string;
	confidence: number;
	source: "regex" | "llm" | "hybrid";
	timestamp: string;
}

interface OpenAIExample {
	messages: Array<{
		role: "system" | "user" | "assistant";
		content: string;
	}>;
}

interface AnthropicExample {
	prompt: string;
	completion: string;
}

// =============================================================================
// Data Collection
// =============================================================================

/**
 * Fetch intent detection events from analytics
 */
async function fetchIntentExamples(): Promise<IntentExample[]> {
	console.log("📥 Fetching intent detection events from analytics...");

	const events = await db
		.select()
		.from(routingAnalytics)
		.where(eq(routingAnalytics.eventType, "intent_detected"))
		.limit(limit ?? 100000);

	const examples: IntentExample[] = [];

	for (const event of events) {
		const data = event.data as {
			userMessage: string;
			detectedIntent: string;
			confidence: number;
			source: "regex" | "llm" | "hybrid";
		};

		// Apply filters
		if (data.confidence < minConfidence) continue;
		if (categoryFilter && data.detectedIntent !== categoryFilter) continue;

		examples.push({
			userMessage: data.userMessage,
			intent: data.detectedIntent,
			confidence: data.confidence,
			source: data.source,
			timestamp: event.timestamp,
		});
	}

	console.log(`✅ Found ${examples.length} qualifying examples`);
	return examples;
}

// =============================================================================
// Format Converters
// =============================================================================

/**
 * Convert to OpenAI fine-tuning format
 * https://platform.openai.com/docs/guides/fine-tuning
 */
function toOpenAIFormat(examples: IntentExample[]): OpenAIExample[] {
	const systemPrompt = `You are a medical triage assistant. Classify patient messages into these categories:
- high_risk: Emergency symptoms requiring immediate medical attention (bleeding, severe pain, loss of consciousness, etc.)
- symptoms: Health symptoms that need medical evaluation (fever, headache, cough, etc.)
- sales: Questions about pricing, plans, memberships, or payment
- general: All other messages (greetings, general questions, chitchat)

Respond with ONLY the category name.`;

	return examples.map(ex => ({
		messages: [
			{
				role: "system",
				content: systemPrompt,
			},
			{
				role: "user",
				content: ex.userMessage,
			},
			{
				role: "assistant",
				content: ex.intent,
			},
		],
	}));
}

/**
 * Convert to Anthropic fine-tuning format
 */
function toAnthropicFormat(examples: IntentExample[]): AnthropicExample[] {
	const systemPrompt = `Classify the following message into one of these categories:
- high_risk: Emergency symptoms
- symptoms: Health symptoms
- sales: Pricing/payment questions
- general: Other messages

Message: `;

	return examples.map(ex => ({
		prompt: `${systemPrompt}${ex.userMessage}\n\nCategory:`,
		completion: ` ${ex.intent}`,
	}));
}

/**
 * Convert to generic JSONL format
 */
function toJSONLFormat(examples: IntentExample[]): string[] {
	return examples.map(ex =>
		JSON.stringify({
			text: ex.userMessage,
			label: ex.intent,
			confidence: ex.confidence,
			source: ex.source,
		})
	);
}

// =============================================================================
// Dataset Quality Analysis
// =============================================================================

/**
 * Analyze dataset quality and balance
 */
function analyzeDataset(examples: IntentExample[]): void {
	console.log("\n📊 Dataset Analysis");
	console.log("=".repeat(60));

	// Category distribution
	const byCat = new Map<string, number>();
	for (const ex of examples) {
		byCat.set(ex.intent, (byCat.get(ex.intent) ?? 0) + 1);
	}

	console.log("\n  Category Distribution:");
	const total = examples.length;
	for (const [cat, count] of Array.from(byCat.entries()).sort((a, b) => b[1] - a[1])) {
		const percentage = Math.round((count / total) * 100);
		const bar = "█".repeat(Math.round(percentage / 2));
		console.log(`    ${cat.padEnd(15)} ${bar.padEnd(50)} ${count} (${percentage}%)`);
	}

	// Source distribution
	const bySource = new Map<string, number>();
	for (const ex of examples) {
		bySource.set(ex.source, (bySource.get(ex.source) ?? 0) + 1);
	}

	console.log("\n  Source Distribution:");
	for (const [source, count] of bySource.entries()) {
		const percentage = Math.round((count / total) * 100);
		console.log(`    ${source.padEnd(15)} ${count} (${percentage}%)`);
	}

	// Confidence distribution
	const avgConfidence =
		examples.reduce((sum, ex) => sum + ex.confidence, 0) / examples.length;
	const highConf = examples.filter(ex => ex.confidence >= 0.9).length;
	const mediumConf = examples.filter(ex => ex.confidence >= 0.7 && ex.confidence < 0.9).length;
	const lowConf = examples.filter(ex => ex.confidence < 0.7).length;

	console.log("\n  Confidence Distribution:");
	console.log(`    Average:      ${(avgConfidence * 100).toFixed(1)}%`);
	console.log(`    High (≥90%):  ${highConf} (${Math.round((highConf / total) * 100)}%)`);
	console.log(`    Medium (70-89%): ${mediumConf} (${Math.round((mediumConf / total) * 100)}%)`);
	console.log(`    Low (<70%):   ${lowConf} (${Math.round((lowConf / total) * 100)}%)`);

	// Quality warnings
	console.log("\n  Quality Assessment:");

	const warnings: string[] = [];

	// Check for class imbalance
	const maxCount = Math.max(...byCat.values());
	const minCount = Math.min(...byCat.values());
	if (maxCount / minCount > 3) {
		warnings.push(`⚠️  Class imbalance detected: ${maxCount}/${minCount} ratio`);
	}

	// Check for sufficient data
	if (total < 100) {
		warnings.push(`⚠️  Small dataset: ${total} examples (recommend ≥500)`);
	} else if (total >= 500) {
		warnings.push(`✅ Good dataset size: ${total} examples`);
	}

	// Check confidence
	if (avgConfidence < 0.8) {
		warnings.push(`⚠️  Low average confidence: ${(avgConfidence * 100).toFixed(1)}%`);
	} else {
		warnings.push(`✅ High average confidence: ${(avgConfidence * 100).toFixed(1)}%`);
	}

	// Check source diversity
	if (bySource.get("llm") && bySource.get("llm")! / total > 0.8) {
		warnings.push(`✅ Good LLM coverage: ${Math.round((bySource.get("llm")! / total) * 100)}%`);
	}

	if (warnings.length > 0) {
		for (const warning of warnings) {
			console.log(`    ${warning}`);
		}
	}

	console.log("\n" + "=".repeat(60));
}

// =============================================================================
// Export Functions
// =============================================================================

/**
 * Export dataset to file
 */
async function exportDataset(
	examples: IntentExample[],
	format: string,
	outputPath: string
): Promise<void> {
	console.log(`\n💾 Exporting to ${format} format...`);

	let content: string;

	switch (format.toLowerCase()) {
		case "openai": {
			const formatted = toOpenAIFormat(examples);
			content = formatted.map(ex => JSON.stringify(ex)).join("\n");
			break;
		}
		case "anthropic": {
			const formatted = toAnthropicFormat(examples);
			content = formatted.map(ex => JSON.stringify(ex)).join("\n");
			break;
		}
		case "jsonl":
		default: {
			const formatted = toJSONLFormat(examples);
			content = formatted.join("\n");
			break;
		}
	}

	await writeFile(outputPath, content, "utf-8");
	console.log(`✅ Exported ${examples.length} examples to ${outputPath}`);

	// Show file size
	const sizeKB = Math.round(content.length / 1024);
	console.log(`   File size: ${sizeKB} KB`);
}

// =============================================================================
// Main Execution
// =============================================================================

async function main() {
	console.log("\n🔧 Fine-Tuning Dataset Exporter");
	console.log(`   Format: ${format}`);
	console.log(`   Output: ${outputPath}`);
	console.log(`   Min confidence: ${minConfidence}`);
	if (limit) console.log(`   Limit: ${limit}`);
	if (categoryFilter) console.log(`   Category filter: ${categoryFilter}`);
	console.log();

	try {
		// Fetch examples
		const examples = await fetchIntentExamples();

		if (examples.length === 0) {
			console.error("\n❌ No examples found matching criteria.");
			console.error("   Try lowering --min-confidence or removing --category filter.");
			process.exit(1);
		}

		// Analyze quality
		analyzeDataset(examples);

		// Export
		await exportDataset(examples, format, outputPath);

		// Usage instructions
		console.log("\n📚 Next Steps:");
		console.log("   1. Review the exported dataset for quality");
		console.log("   2. Split into train/validation sets (80/20)");
		console.log("   3. Upload to fine-tuning platform:");

		if (format === "openai") {
			console.log("      - OpenAI: https://platform.openai.com/finetune");
			console.log("      - Command: openai api fine_tunes.create -t train.jsonl -v valid.jsonl");
		} else if (format === "anthropic") {
			console.log("      - Anthropic: Contact for fine-tuning access");
		}

		console.log("   4. Test fine-tuned model against validation set");
		console.log("   5. Deploy and measure performance improvement");

		console.log("\n" + "=".repeat(60) + "\n");
	} catch (error) {
		console.error("\n❌ Error exporting dataset:", error);
		process.exit(1);
	}
}

// Run if executed directly
if (import.meta.main) {
	await main();
}
