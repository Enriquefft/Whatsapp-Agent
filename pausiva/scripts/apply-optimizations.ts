#!/usr/bin/env bun
/**
 * Configuration Optimizer
 * Applies learnings from analytics to generate optimized configuration
 *
 * Usage:
 *   bun run scripts/apply-optimizations.ts [options]
 *
 * Options:
 *   --dry-run        Preview changes without modifying files (default)
 *   --apply          Apply changes to config file
 *   --backup         Create backup before applying (default: true)
 *   --output <file>  Output path for new config (default: config/pausiva.config.yaml)
 */

import { readFile, writeFile, copyFile } from "node:fs/promises";
import { parse, stringify } from "yaml";
import { db } from "../lib/db/client";
import { routingAnalytics } from "../lib/db/schema";
import { eq } from "drizzle-orm";

// =============================================================================
// CLI Arguments
// =============================================================================

const args = process.argv.slice(2);

const dryRun = !args.includes("--apply");
const createBackup = !args.includes("--no-backup");
const outputPath: string = (() => {
	const index = args.indexOf("--output");
	if (index >= 0 && index + 1 < args.length) {
		const value = args[index + 1];
		if (value !== undefined) return value;
	}
	return "config/pausiva.config.yaml";
})();

// =============================================================================
// Types
// =============================================================================

interface OptimizationResult {
	category: string;
	action: "remove" | "add" | "update";
	target: string;
	oldValue?: unknown;
	newValue?: unknown;
	reason: string;
}

// =============================================================================
// Analysis Functions
// =============================================================================

/**
 * Analyze keywords and determine which to remove
 */
async function analyzeKeywordRemovals(): Promise<OptimizationResult[]> {
	const optimizations: OptimizationResult[] = [];

	// Fetch intent detection events
	const events = await db
		.select()
		.from(routingAnalytics)
		.where(eq(routingAnalytics.eventType, "intent_detected"))
		.limit(10000);

	if (events.length < 50) {
		// Not enough data
		return optimizations;
	}

	// Load current config
	const configPath = "config/pausiva.config.yaml";
	const configContent = await readFile(configPath, "utf-8");
	const config = parse(configContent) as {
		keywords: {
			highRisk: string[];
			sales: string[];
		};
	};

	// Analyze high-risk keywords
	const highRiskStats = new Map<string, { total: number; correct: number }>();

	for (const event of events) {
		const data = event.data as {
			userMessage: string;
			detectedIntent: string;
		};
		const message = data.userMessage.toLowerCase();
		const intent = data.detectedIntent;

		for (const kw of config.keywords.highRisk) {
			if (message.includes(kw.toLowerCase())) {
				const stats = highRiskStats.get(kw) ?? { total: 0, correct: 0 };
				stats.total++;
				if (intent === "high_risk") {
					stats.correct++;
				}
				highRiskStats.set(kw, stats);
			}
		}
	}

	// Find low-accuracy keywords
	for (const [kw, stats] of highRiskStats.entries()) {
		if (stats.total >= 5) {
			const accuracy = stats.correct / stats.total;
			if (accuracy < 0.6) {
				optimizations.push({
					category: "keywords.highRisk",
					action: "remove",
					target: kw,
					oldValue: kw,
					reason: `Low accuracy: ${Math.round(accuracy * 100)}% (${stats.correct}/${stats.total})`,
				});
			}
		}
	}

	// Do similar analysis for sales keywords
	const salesStats = new Map<string, { total: number; correct: number }>();

	for (const event of events) {
		const data = event.data as {
			userMessage: string;
			detectedIntent: string;
		};
		const message = data.userMessage.toLowerCase();
		const intent = data.detectedIntent;

		for (const kw of config.keywords.sales) {
			if (message.includes(kw.toLowerCase())) {
				const stats = salesStats.get(kw) ?? { total: 0, correct: 0 };
				stats.total++;
				if (intent === "sales") {
					stats.correct++;
				}
				salesStats.set(kw, stats);
			}
		}
	}

	for (const [kw, stats] of salesStats.entries()) {
		if (stats.total >= 5) {
			const accuracy = stats.correct / stats.total;
			if (accuracy < 0.6) {
				optimizations.push({
					category: "keywords.sales",
					action: "remove",
					target: kw,
					oldValue: kw,
					reason: `Low accuracy: ${Math.round(accuracy * 100)}% (${stats.correct}/${stats.total})`,
				});
			}
		}
	}

	return optimizations;
}

/**
 * Analyze thresholds and recommend updates
 */
async function analyzeThresholdUpdates(): Promise<OptimizationResult[]> {
	const optimizations: OptimizationResult[] = [];

	// Analyze regex confidence threshold
	const events = await db
		.select()
		.from(routingAnalytics)
		.where(eq(routingAnalytics.eventType, "intent_detected"))
		.limit(10000);

	if (events.length >= 50) {
		const regexCount = events.filter(e => {
			const data = e.data as { source: string };
			return data.source === "regex";
		}).length;

		const regexRate = regexCount / events.length;

		// If regex usage is low, recommend lowering threshold
		if (regexRate < 0.3) {
			optimizations.push({
				category: "thresholds.regex",
				action: "update",
				target: "confidence",
				oldValue: 0.9,
				newValue: 0.75,
				reason: `Low regex usage (${Math.round(regexRate * 100)}%). Lowering threshold to increase fast-path coverage.`,
			});
		}
	}

	// Recommend severity threshold updates (based on best practices)
	optimizations.push({
		category: "thresholds.severity",
		action: "update",
		target: "high",
		oldValue: 80,
		newValue: 85,
		reason: "Reduce false emergency escalations (best practice)",
	});

	optimizations.push({
		category: "thresholds.severity",
		action: "update",
		target: "medium",
		oldValue: 50,
		newValue: 55,
		reason: "Better separation between medium and low risk",
	});

	// Recommend negotiation threshold update
	optimizations.push({
		category: "thresholds.negotiation",
		action: "update",
		target: "maxAttempts",
		oldValue: 2,
		newValue: 3,
		reason: "Improve conversion rate with additional negotiation attempt",
	});

	return optimizations;
}

// =============================================================================
// Config Update Functions
// =============================================================================

/**
 * Apply optimizations to config object
 */
function applyOptimizations(
	config: Record<string, unknown>,
	optimizations: OptimizationResult[]
): Record<string, unknown> {
	const updated = { ...config };

	for (const opt of optimizations) {
		const pathParts = opt.category.split(".");

		// Navigate to parent object
		let current = updated as Record<string, unknown>;
		for (let i = 0; i < pathParts.length - 1; i++) {
			const part = pathParts[i];
			if (part === undefined) continue;
			if (!(part in current)) {
				current[part] = {};
			}
			current = current[part] as Record<string, unknown>;
		}

		const finalKey = pathParts[pathParts.length - 1];
		if (finalKey === undefined) continue;

		// Apply action
		if (opt.action === "remove") {
			// Remove from array
			if (Array.isArray(current[finalKey])) {
				current[finalKey] = (current[finalKey] as unknown[]).filter(
					item => item !== opt.target
				);
			}
		} else if (opt.action === "update") {
			// Update value
			if (typeof current[finalKey] === "object" && current[finalKey] !== null) {
				(current[finalKey] as Record<string, unknown>)[opt.target] = opt.newValue;
			} else {
				current[opt.target] = opt.newValue;
			}
		} else if (opt.action === "add") {
			// Add to array
			if (Array.isArray(current[finalKey])) {
				(current[finalKey] as unknown[]).push(opt.newValue);
			}
		}
	}

	return updated;
}

// =============================================================================
// Display Functions
// =============================================================================

function printOptimizations(optimizations: OptimizationResult[]): void {
	console.log("\n📋 Proposed Configuration Changes");
	console.log("=".repeat(60));

	if (optimizations.length === 0) {
		console.log("\n  ✅ No optimizations needed. Configuration is optimal!");
		return;
	}

	// Group by category
	const byCategory = new Map<string, OptimizationResult[]>();
	for (const opt of optimizations) {
		if (!byCategory.has(opt.category)) {
			byCategory.set(opt.category, []);
		}
		byCategory.get(opt.category)!.push(opt);
	}

	for (const [category, opts] of byCategory.entries()) {
		console.log(`\n  ${category}:`);
		for (const opt of opts) {
			const actionEmoji =
				opt.action === "remove" ? "❌" : opt.action === "add" ? "➕" : "🔄";

			if (opt.action === "remove") {
				console.log(`    ${actionEmoji} Remove: "${opt.target}"`);
			} else if (opt.action === "update") {
				console.log(
					`    ${actionEmoji} Update ${opt.target}: ${opt.oldValue} → ${opt.newValue}`
				);
			} else {
				console.log(`    ${actionEmoji} Add: "${opt.newValue}"`);
			}

			console.log(`       Reason: ${opt.reason}`);
		}
	}

	console.log("\n  Total changes: " + optimizations.length);
}

// =============================================================================
// Main Execution
// =============================================================================

async function main() {
	console.log("\n🔧 Configuration Optimizer");
	console.log(`   Mode: ${dryRun ? "Dry run (preview only)" : "Apply changes"}`);
	console.log(`   Output: ${outputPath}`);
	console.log();

	try {
		// Gather optimizations
		console.log("🔍 Analyzing data and generating optimizations...\n");

		const keywordOptimizations = await analyzeKeywordRemovals();
		const thresholdOptimizations = await analyzeThresholdUpdates();

		const allOptimizations = [...keywordOptimizations, ...thresholdOptimizations];

		// Display proposed changes
		printOptimizations(allOptimizations);

		if (allOptimizations.length === 0) {
			console.log("\n" + "=".repeat(60) + "\n");
			return;
		}

		// If dry run, stop here
		if (dryRun) {
			console.log("\n💡 To apply these changes, run:");
			console.log("   bun run scripts/apply-optimizations.ts --apply");
			console.log("\n" + "=".repeat(60) + "\n");
			return;
		}

		// Load current config
		const configPath = "config/pausiva.config.yaml";
		const configContent = await readFile(configPath, "utf-8");
		const config = parse(configContent);

		// Create backup
		if (createBackup) {
			const backupPath = `config/pausiva.config.backup.${Date.now()}.yaml`;
			await copyFile(configPath, backupPath);
			console.log(`\n📦 Backup created: ${backupPath}`);
		}

		// Apply optimizations
		const updatedConfig = applyOptimizations(config, allOptimizations);

		// Write updated config
		const updatedYaml = stringify(updatedConfig, {
			lineWidth: 0, // Prevent line wrapping
		});

		await writeFile(outputPath, updatedYaml, "utf-8");

		console.log(`\n✅ Configuration updated: ${outputPath}`);
		console.log("\n📝 Next steps:");
		console.log("   1. Review the changes in the updated config file");
		console.log("   2. Test the agent with new configuration");
		console.log("   3. Monitor performance metrics for 1-2 weeks");
		console.log("   4. Rollback using backup if needed");

		console.log("\n" + "=".repeat(60) + "\n");
	} catch (error) {
		console.error("\n❌ Error applying optimizations:", error);
		process.exit(1);
	}
}

// Run if executed directly
if (import.meta.main) {
	await main();
}
