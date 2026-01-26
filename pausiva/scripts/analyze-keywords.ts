#!/usr/bin/env bun
/**
 * Keyword Effectiveness Analyzer
 * Analyzes keyword accuracy and generates optimization recommendations
 *
 * Usage:
 *   bun run scripts/analyze-keywords.ts [options]
 *
 * Options:
 *   --accuracy       Show keyword accuracy breakdown
 *   --effectiveness  Show effective vs ineffective keywords
 *   --recommendations Generate optimization recommendations
 *   --export-removals Export low-accuracy keywords to remove
 *   --all            Show all analytics (default)
 */

import { db } from "../lib/db/client";
import { routingAnalytics } from "../lib/db/schema";
import { eq } from "drizzle-orm";
import {
	getHighRiskKeywords,
	getSalesKeywords,
	getSymptomKeywords,
} from "../lib/config/loader";

// =============================================================================
// CLI Arguments
// =============================================================================

const args = process.argv.slice(2);
const showAccuracy = args.includes("--accuracy") || args.includes("--all") || args.length === 0;
const showEffectiveness = args.includes("--effectiveness") || args.includes("--all") || args.length === 0;
const showRecommendations = args.includes("--recommendations") || args.includes("--all") || args.length === 0;
const exportRemovals = args.includes("--export-removals");

// =============================================================================
// Types
// =============================================================================

interface KeywordStats {
	keyword: string;
	category: string;
	totalTriggers: number;
	correctClassifications: number;
	falsePositives: number;
	accuracy: number;
	missedOccurrences: number;
}

interface CategoryStats {
	category: string;
	totalKeywords: number;
	effectiveKeywords: number;
	ineffectiveKeywords: number;
	averageAccuracy: number;
	recommendedRemovals: string[];
	recommendedAdditions: string[];
}

// =============================================================================
// Console Formatting
// =============================================================================

function printHeader(title: string) {
	console.log("\n" + "=".repeat(60));
	console.log(`  ${title}`);
	console.log("=".repeat(60));
}

function printMetric(label: string, value: string | number) {
	console.log(`  ${label.padEnd(35)}: ${value}`);
}

function printAccuracyBar(label: string, accuracy: number, width: number = 40) {
	const percentage = Math.round(accuracy * 100);
	const barLength = Math.round(accuracy * width);
	const bar = "█".repeat(barLength) + "░".repeat(width - barLength);

	// Color based on accuracy
	let color = "";
	if (accuracy >= 0.8) color = "\x1b[32m"; // Green
	else if (accuracy >= 0.6) color = "\x1b[33m"; // Yellow
	else color = "\x1b[31m"; // Red

	const reset = "\x1b[0m";
	console.log(`  ${label.padEnd(25)} ${color}${bar}${reset} ${percentage}%`);
}

// =============================================================================
// Keyword Analysis
// =============================================================================

/**
 * Analyze keyword effectiveness from routing analytics
 */
async function analyzeKeywordEffectiveness(): Promise<Map<string, KeywordStats>> {
	const stats = new Map<string, KeywordStats>();

	// Get intent detection events
	const events = await db
		.select()
		.from(routingAnalytics)
		.where(eq(routingAnalytics.eventType, "intent_detected"))
		.limit(10000);

	if (events.length === 0) {
		return stats;
	}

	// Load keywords
	const highRiskKeywords = getHighRiskKeywords();
	const salesKeywords = getSalesKeywords();
	const symptomKeywords = getSymptomKeywords();

	// Initialize stats for all keywords
	for (const kw of highRiskKeywords) {
		stats.set(kw, {
			keyword: kw,
			category: "high_risk",
			totalTriggers: 0,
			correctClassifications: 0,
			falsePositives: 0,
			accuracy: 0,
			missedOccurrences: 0,
		});
	}

	for (const kw of salesKeywords) {
		stats.set(kw, {
			keyword: kw,
			category: "sales",
			totalTriggers: 0,
			correctClassifications: 0,
			falsePositives: 0,
			accuracy: 0,
			missedOccurrences: 0,
		});
	}

	// Analyze each event
	for (const event of events) {
		const data = event.data as {
			userMessage: string;
			detectedIntent: string;
			source: "regex" | "llm" | "hybrid";
		};

		const message = data.userMessage.toLowerCase();
		const intent = data.detectedIntent;

		// Check which keywords triggered
		for (const kw of highRiskKeywords) {
			if (message.includes(kw.toLowerCase())) {
				const stat = stats.get(kw)!;
				stat.totalTriggers++;

				if (intent === "high_risk") {
					stat.correctClassifications++;
				} else {
					stat.falsePositives++;
				}
			}
		}

		for (const kw of salesKeywords) {
			if (message.includes(kw.toLowerCase())) {
				const stat = stats.get(kw)!;
				stat.totalTriggers++;

				if (intent === "sales") {
					stat.correctClassifications++;
				} else {
					stat.falsePositives++;
				}
			}
		}
	}

	// Calculate accuracy
	for (const stat of stats.values()) {
		if (stat.totalTriggers > 0) {
			stat.accuracy = stat.correctClassifications / stat.totalTriggers;
		}
	}

	return stats;
}

/**
 * Analyze category-level effectiveness
 */
async function analyzeCategoryEffectiveness(
	keywordStats: Map<string, KeywordStats>
): Promise<Map<string, CategoryStats>> {
	const categories = new Map<string, CategoryStats>();

	// Group by category
	const grouped = new Map<string, KeywordStats[]>();
	for (const stat of keywordStats.values()) {
		if (!grouped.has(stat.category)) {
			grouped.set(stat.category, []);
		}
		grouped.get(stat.category)!.push(stat);
	}

	// Analyze each category
	for (const [category, keywords] of grouped.entries()) {
		const effective = keywords.filter(k => k.accuracy >= 0.6 && k.totalTriggers > 0);
		const ineffective = keywords.filter(k => k.accuracy < 0.6 && k.totalTriggers > 0);
		const unused = keywords.filter(k => k.totalTriggers === 0);

		const totalAccuracy = keywords.reduce((sum, k) => sum + k.accuracy, 0);
		const averageAccuracy = keywords.length > 0 ? totalAccuracy / keywords.length : 0;

		categories.set(category, {
			category,
			totalKeywords: keywords.length,
			effectiveKeywords: effective.length,
			ineffectiveKeywords: ineffective.length,
			averageAccuracy,
			recommendedRemovals: ineffective.map(k => k.keyword),
			recommendedAdditions: [], // TODO: Analyze LLM fallbacks to find patterns
		});
	}

	return categories;
}

// =============================================================================
// Display Functions
// =============================================================================

async function showKeywordAccuracy() {
	printHeader("📊 Keyword Accuracy Analysis");

	const stats = await analyzeKeywordEffectiveness();

	if (stats.size === 0) {
		console.log("  No keyword data available yet.");
		console.log("  Run the agent with ENABLE_ANALYTICS=true to collect data.");
		return;
	}

	// Filter to only keywords that were triggered
	const triggered = Array.from(stats.values()).filter(s => s.totalTriggers > 0);

	if (triggered.length === 0) {
		console.log("  No keywords have been triggered yet.");
		return;
	}

	// Sort by accuracy (ascending to show problems first)
	triggered.sort((a, b) => a.accuracy - b.accuracy);

	console.log("\n  Keyword Accuracy (sorted by accuracy):");
	console.log("  " + "-".repeat(58));

	for (const stat of triggered) {
		const label = `${stat.keyword} (${stat.category})`;
		printAccuracyBar(label, stat.accuracy);
		console.log(
			`    Triggers: ${stat.totalTriggers} | Correct: ${stat.correctClassifications} | False: ${stat.falsePositives}`
		);
	}

	// Summary stats
	const lowAccuracy = triggered.filter(s => s.accuracy < 0.6);
	const mediumAccuracy = triggered.filter(s => s.accuracy >= 0.6 && s.accuracy < 0.8);
	const highAccuracy = triggered.filter(s => s.accuracy >= 0.8);

	console.log("\n  Summary:");
	printMetric("High accuracy (≥80%)", `${highAccuracy.length} keywords ✅`);
	printMetric("Medium accuracy (60-79%)", `${mediumAccuracy.length} keywords ⚠️`);
	printMetric("Low accuracy (<60%)", `${lowAccuracy.length} keywords ❌`);
}

async function showEffectivenessBreakdown() {
	printHeader("🎯 Keyword Effectiveness Breakdown");

	const keywordStats = await analyzeKeywordEffectiveness();
	const categoryStats = await analyzeCategoryEffectiveness(keywordStats);

	if (categoryStats.size === 0) {
		console.log("  No data available yet.");
		return;
	}

	for (const [category, stats] of categoryStats.entries()) {
		console.log(`\n  ${category.toUpperCase()}`);
		console.log("  " + "-".repeat(58));

		printMetric("Total keywords", stats.totalKeywords);
		printMetric("Effective (≥60% accuracy)", `${stats.effectiveKeywords} ✅`);
		printMetric("Ineffective (<60% accuracy)", `${stats.ineffectiveKeywords} ❌`);
		printMetric("Average accuracy", `${Math.round(stats.averageAccuracy * 100)}%`);

		if (stats.recommendedRemovals.length > 0) {
			console.log(`\n  Recommended removals (${stats.recommendedRemovals.length}):`);
			for (const kw of stats.recommendedRemovals.slice(0, 5)) {
				console.log(`    ❌ "${kw}"`);
			}
			if (stats.recommendedRemovals.length > 5) {
				console.log(`    ... and ${stats.recommendedRemovals.length - 5} more`);
			}
		}
	}
}

async function showOptimizationRecommendations() {
	printHeader("💡 Optimization Recommendations");

	const keywordStats = await analyzeKeywordEffectiveness();
	const categoryStats = await analyzeCategoryEffectiveness(keywordStats);

	const recommendations: string[] = [];

	// Check if we have enough data
	const totalTriggers = Array.from(keywordStats.values()).reduce(
		(sum, s) => sum + s.totalTriggers,
		0
	);

	if (totalTriggers < 100) {
		recommendations.push(
			`📈 Only ${totalTriggers} keyword triggers recorded. Collect more data (>500) for reliable insights.`
		);
	}

	// Analyze each category
	for (const [category, stats] of categoryStats.entries()) {
		if (stats.ineffectiveKeywords > 0) {
			recommendations.push(
				`⚠️  ${category}: ${stats.ineffectiveKeywords} keyword${stats.ineffectiveKeywords === 1 ? "" : "s"} with <60% accuracy.\n   Remove: ${stats.recommendedRemovals.slice(0, 3).map(k => `"${k}"`).join(", ")}`
			);
		}

		if (stats.averageAccuracy < 0.7) {
			recommendations.push(
				`📉 ${category}: Average accuracy is ${Math.round(stats.averageAccuracy * 100)}% (goal: 70%+).\n   Review and refine keyword list.`
			);
		}

		if (stats.effectiveKeywords / stats.totalKeywords > 0.8) {
			recommendations.push(
				`✅ ${category}: ${Math.round((stats.effectiveKeywords / stats.totalKeywords) * 100)}% of keywords are effective. Well optimized!`
			);
		}
	}

	// General recommendations
	const lowAccuracyKeywords = Array.from(keywordStats.values()).filter(
		s => s.accuracy < 0.6 && s.totalTriggers >= 5
	);

	if (lowAccuracyKeywords.length > 0) {
		recommendations.push(
			`🔧 ${lowAccuracyKeywords.length} keyword${lowAccuracyKeywords.length === 1 ? "" : "s"} triggered ≥5 times with <60% accuracy.\n   High-priority removal candidates: ${lowAccuracyKeywords.slice(0, 3).map(k => `"${k.keyword}"`).join(", ")}`
		);
	}

	// Print recommendations
	if (recommendations.length === 0) {
		console.log("  No specific recommendations at this time.");
		console.log("  All keywords are performing well!");
	} else {
		for (let i = 0; i < recommendations.length; i++) {
			console.log(`\n  ${i + 1}. ${recommendations[i]}`);
		}
	}

	// Next steps
	console.log("\n  Next Steps:");
	console.log("    1. Export low-accuracy keywords: --export-removals");
	console.log("    2. Update config/pausiva.config.yaml with changes");
	console.log("    3. Run for another week and re-analyze");
	console.log("    4. Consider fine-tuning LLM with collected data");
}

async function exportRemovalList() {
	const keywordStats = await analyzeKeywordEffectiveness();

	const toRemove = Array.from(keywordStats.values()).filter(
		s => s.accuracy < 0.6 && s.totalTriggers >= 3
	);

	if (toRemove.length === 0) {
		console.log("\n✅ No keywords meet removal criteria (<60% accuracy, ≥3 triggers)");
		return;
	}

	console.log("\n📋 Keywords to Remove:");
	console.log("=" + "=".repeat(59));

	// Group by category
	const byCategory = new Map<string, KeywordStats[]>();
	for (const stat of toRemove) {
		if (!byCategory.has(stat.category)) {
			byCategory.set(stat.category, []);
		}
		byCategory.get(stat.category)!.push(stat);
	}

	for (const [category, keywords] of byCategory.entries()) {
		console.log(`\n${category}:`);
		for (const kw of keywords) {
			console.log(`  - "${kw.keyword}" (accuracy: ${Math.round(kw.accuracy * 100)}%, triggers: ${kw.totalTriggers})`);
		}
	}

	console.log("\n" + "=".repeat(60));
	console.log(`\nTotal: ${toRemove.length} keyword${toRemove.length === 1 ? "" : "s"} to remove`);
}

// =============================================================================
// Main Execution
// =============================================================================

async function main() {
	console.log("\n🔍 Pausiva Keyword Effectiveness Analysis");
	console.log(`   Generated: ${new Date().toLocaleString()}\n`);

	try {
		if (showAccuracy) {
			await showKeywordAccuracy();
		}

		if (showEffectiveness) {
			await showEffectivenessBreakdown();
		}

		if (showRecommendations) {
			await showOptimizationRecommendations();
		}

		if (exportRemovals) {
			await exportRemovalList();
		}

		console.log("\n" + "=".repeat(60) + "\n");
	} catch (error) {
		console.error("\n❌ Error running analysis:", error);
		process.exit(1);
	}
}

// Run if executed directly
if (import.meta.main) {
	await main();
}
