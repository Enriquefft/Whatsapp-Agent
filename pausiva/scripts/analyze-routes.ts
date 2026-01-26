#!/usr/bin/env bun
/**
 * Routing Analytics Analysis Script
 * Analyzes tool selection patterns and routing efficiency
 *
 * Usage:
 *   bun run scripts/analyze-routes.ts [options]
 *
 * Options:
 *   --summary         Show routing efficiency summary
 *   --tools           Show tool usage breakdown
 *   --contexts        Show usage by context
 *   --recommendations Generate optimization recommendations
 *   --all             Show all analytics (default)
 */

import {
	getToolSelectionStats,
	getRoutingEfficiencyMetrics,
} from "../lib/observability/tool-analytics";
import { db } from "../lib/db/client";
import { routingAnalytics } from "../lib/db/schema";
import { desc, eq } from "drizzle-orm";

// =============================================================================
// CLI Arguments Parsing
// =============================================================================

const args = process.argv.slice(2);
const shouldShowSummary = args.includes("--summary") || args.includes("--all") || args.length === 0;
const shouldShowTools = args.includes("--tools") || args.includes("--all") || args.length === 0;
const shouldShowContexts = args.includes("--contexts") || args.includes("--all") || args.length === 0;
const shouldShowRecommendations = args.includes("--recommendations") || args.includes("--all") || args.length === 0;

// =============================================================================
// Console Formatting Helpers
// =============================================================================

function printHeader(title: string) {
	console.log("\n" + "=".repeat(60));
	console.log(`  ${title}`);
	console.log("=".repeat(60));
}

function printBar(
	label: string,
	value: number,
	maxValue: number,
	width: number = 40
) {
	const percentage = Math.round((value / maxValue) * 100);
	const barLength = Math.round((value / maxValue) * width);
	const bar = "█".repeat(barLength) + "░".repeat(width - barLength);
	console.log(`  ${label.padEnd(25)} ${bar} ${value} (${percentage}%)`);
}

function printMetric(label: string, value: string | number) {
	console.log(`  ${label.padEnd(35)}: ${value}`);
}

// =============================================================================
// Analysis Functions
// =============================================================================

async function showRoutingSummary() {
	printHeader("📊 Routing Efficiency Summary");

	const metrics = await getRoutingEfficiencyMetrics();

	printMetric("Total tool selections tracked", metrics.totalSelections);
	printMetric("Maximum tools possible", metrics.maxToolsPossible);
	printMetric(
		"Average tools available per context",
		metrics.averageToolsAvailable
	);
	printMetric(
		"Average cognitive load reduction",
		`${metrics.averageReductionPercentage}%`
	);

	// Visual representation
	console.log("\n  Cognitive Load Reduction:");
	printBar(
		"Reduction",
		metrics.averageReductionPercentage,
		100,
		50
	);

	// Goal comparison
	const goal = 60; // 60% reduction goal
	const status =
		metrics.averageReductionPercentage >= goal ? "✅ ON TARGET" : "⚠️  BELOW TARGET";
	console.log(
		`\n  Goal: ${goal}% reduction | Current: ${metrics.averageReductionPercentage}% | Status: ${status}`
	);
}

async function showToolUsageBreakdown() {
	printHeader("🔧 Tool Usage Breakdown");

	const stats = await getToolSelectionStats();

	if (stats.length === 0) {
		console.log("  No tool usage data available yet.");
		return;
	}

	// Sort by count descending
	stats.sort((a, b) => b.count - a.count);

	const maxCount = Math.max(...stats.map((s) => s.count));

	console.log("\n  Tool Name                     Usage");
	console.log("  " + "-".repeat(58));

	for (const stat of stats) {
		printBar(stat.toolName, stat.count, maxCount);
	}

	// Top 3 most used
	console.log("\n  Top 3 Most Used Tools:");
	for (let i = 0; i < Math.min(3, stats.length); i++) {
		const stat = stats[i];
		if (stat) {
			console.log(
				`    ${i + 1}. ${stat.toolName} (${stat.count} selections, used in ${stat.contexts.length} context${stat.contexts.length === 1 ? "" : "s"})`
			);
		}
	}
}

async function showContextBreakdown() {
	printHeader("📍 Usage by Context");

	const events = await db
		.select()
		.from(routingAnalytics)
		.where(eq(routingAnalytics.eventType, "tool_selected"))
		.limit(10000);

	if (events.length === 0) {
		console.log("  No context data available yet.");
		return;
	}

	// Group by context
	const contextCounts = new Map<string, number>();
	const contextTools = new Map<string, Set<string>>();

	for (const event of events) {
		const data = event.data as {
			selectedFromContext: string;
			toolName: string;
		};
		const context = data.selectedFromContext;
		const tool = data.toolName;

		contextCounts.set(context, (contextCounts.get(context) ?? 0) + 1);

		if (!contextTools.has(context)) {
			contextTools.set(context, new Set());
		}
		contextTools.get(context)!.add(tool);
	}

	// Sort by count
	const sortedContexts = Array.from(contextCounts.entries()).sort(
		(a, b) => b[1] - a[1]
	);

	const maxCount = Math.max(...Array.from(contextCounts.values()));

	console.log("\n  Context                   Selections   Unique Tools");
	console.log("  " + "-".repeat(58));

	for (const [context, count] of sortedContexts) {
		const uniqueTools = contextTools.get(context)!.size;
		const bar = "█".repeat(Math.round((count / maxCount) * 30));
		console.log(
			`  ${context.padEnd(24)} ${bar.padEnd(30)} ${count.toString().padStart(4)}      ${uniqueTools}`
		);
	}
}

async function showRecommendations() {
	printHeader("💡 Optimization Recommendations");

	const metrics = await getRoutingEfficiencyMetrics();
	const stats = await getToolSelectionStats();

	const recommendations: string[] = [];

	// Check if we're meeting the 60% reduction goal
	if (metrics.averageReductionPercentage < 60) {
		recommendations.push(
			`⚠️  Cognitive load reduction is ${metrics.averageReductionPercentage}% (goal: 60%).\n   Consider tightening context-based filtering in tool-router.ts`
		);
	} else {
		recommendations.push(
			`✅ Cognitive load reduction of ${metrics.averageReductionPercentage}% exceeds goal (60%)`
		);
	}

	// Find rarely used tools
	const totalUsage = stats.reduce((sum, s) => sum + s.count, 0);
	const rarelyUsed = stats.filter(
		(s) => s.count < totalUsage * 0.05 && s.count > 0
	);

	if (rarelyUsed.length > 0) {
		recommendations.push(
			`📊 ${rarelyUsed.length} tool${rarelyUsed.length === 1 ? "" : "s"} used in <5% of selections:\n   ${rarelyUsed.map((t) => t.toolName).join(", ")}\n   Consider reviewing if these tools are correctly routed.`
		);
	}

	// Find tools used in many contexts (might indicate poor filtering)
	const broadTools = stats.filter((s) => s.contexts.length > 5);
	if (broadTools.length > 0) {
		recommendations.push(
			`🎯 ${broadTools.length} tool${broadTools.length === 1 ? "" : "s"} used in >5 contexts:\n   ${broadTools.map((t) => `${t.toolName} (${t.contexts.length})`).join(", ")}\n   This is expected for critical tools like analyzeSymptoms.`
		);
	}

	// Check data volume
	if (metrics.totalSelections < 100) {
		recommendations.push(
			`📈 Only ${metrics.totalSelections} selections tracked. Collect more data (>1000) for reliable insights.`
		);
	}

	// Print recommendations
	if (recommendations.length === 0) {
		console.log("  No specific recommendations at this time.");
		console.log("  System is operating optimally!");
	} else {
		for (let i = 0; i < recommendations.length; i++) {
			console.log(`\n  ${i + 1}. ${recommendations[i]}`);
		}
	}

	// Next steps
	console.log("\n  Next Steps for Phase 4:");
	console.log("    1. Continue collecting data for 1-2 weeks");
	console.log("    2. Export fine-tuning dataset for custom intent model");
	console.log("    3. Adjust context filtering based on usage patterns");
	console.log("    4. Review and remove low-accuracy keywords");
}

// =============================================================================
// Main Execution
// =============================================================================

async function main() {
	console.log("\n🔍 Pausiva Routing Analytics");
	console.log(`   Generated: ${new Date().toLocaleString()}\n`);

	try {
		if (shouldShowSummary) {
			await showRoutingSummary();
		}

		if (shouldShowTools) {
			await showToolUsageBreakdown();
		}

		if (shouldShowContexts) {
			await showContextBreakdown();
		}

		if (shouldShowRecommendations) {
			await showRecommendations();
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
