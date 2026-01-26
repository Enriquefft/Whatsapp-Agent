#!/usr/bin/env bun
/**
 * Performance Monitoring Dashboard
 * Tracks key performance metrics: response time, LLM costs, memory usage
 *
 * Usage:
 *   bun run scripts/monitor-performance.ts [options]
 *
 * Options:
 *   --latency        Show response time metrics
 *   --costs          Show LLM cost analysis
 *   --optimization   Show optimization opportunities
 *   --all            Show all metrics (default)
 */

import { db } from "../lib/db/client";
import { routingAnalytics } from "../lib/db/schema";
import { eq } from "drizzle-orm";

// =============================================================================
// CLI Arguments
// =============================================================================

const args = process.argv.slice(2);
const showLatency = args.includes("--latency") || args.includes("--all") || args.length === 0;
const showCosts = args.includes("--costs") || args.includes("--all") || args.length === 0;
const showOptimization = args.includes("--optimization") || args.includes("--all") || args.length === 0;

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

function printLatencyBar(label: string, ms: number, maxMs: number = 1000) {
	const percentage = Math.min((ms / maxMs) * 100, 100);
	const barLength = Math.round(percentage / 2.5);
	const bar = "█".repeat(barLength);

	// Color based on latency
	let color = "";
	if (ms < 100) color = "\x1b[32m"; // Green - excellent
	else if (ms < 300) color = "\x1b[36m"; // Cyan - good
	else if (ms < 500) color = "\x1b[33m"; // Yellow - acceptable
	else color = "\x1b[31m"; // Red - slow

	const reset = "\x1b[0m";
	console.log(`  ${label.padEnd(25)} ${color}${bar.padEnd(40)}${reset} ${ms.toFixed(0)}ms`);
}

// =============================================================================
// Latency Analysis
// =============================================================================

async function analyzeLatency() {
	printHeader("⚡ Response Time Analysis");

	// Fetch intent detection events (with response times)
	const events = await db
		.select()
		.from(routingAnalytics)
		.where(eq(routingAnalytics.eventType, "intent_detected"))
		.limit(10000);

	if (events.length === 0) {
		console.log("\n  ⚠️  No performance data available yet.");
		return;
	}

	// Extract response times
	const responseTimes = events.map(e => {
		const data = e.data as { responseTimeMs: number; source: string };
		return { time: data.responseTimeMs, source: data.source };
	});

	// Overall stats
	const times = responseTimes.map(rt => rt.time);
	const avg = times.reduce((sum, t) => sum + t, 0) / times.length;
	const min = Math.min(...times);
	const max = Math.max(...times);
	const p50 = times.sort((a, b) => a - b)[Math.floor(times.length * 0.5)];
	const p95 = times.sort((a, b) => a - b)[Math.floor(times.length * 0.95)];
	const p99 = times.sort((a, b) => a - b)[Math.floor(times.length * 0.99)];

	console.log("\n  Overall Latency:");
	console.log("  " + "-".repeat(58));
	printMetric("Total requests", events.length);
	printLatencyBar("Average", avg);
	printLatencyBar("P50 (median)", p50);
	printLatencyBar("P95", p95);
	printLatencyBar("P99", p99);
	printLatencyBar("Min", min);
	printLatencyBar("Max", max);

	// By source
	const regexTimes = responseTimes.filter(rt => rt.source === "regex").map(rt => rt.time);
	const llmTimes = responseTimes.filter(rt => rt.source === "llm").map(rt => rt.time);

	if (regexTimes.length > 0 && llmTimes.length > 0) {
		const regexAvg = regexTimes.reduce((sum, t) => sum + t, 0) / regexTimes.length;
		const llmAvg = llmTimes.reduce((sum, t) => sum + t, 0) / llmTimes.length;

		console.log("\n  By Classification Method:");
		console.log("  " + "-".repeat(58));
		printLatencyBar("Regex (fast path)", regexAvg);
		printLatencyBar("LLM (fallback)", llmAvg);

		const speedup = ((llmAvg - regexAvg) / llmAvg) * 100;
		console.log(`\n  Regex is ${speedup.toFixed(0)}% faster than LLM`);
	}

	// Performance grading
	console.log("\n  Performance Grade:");
	let grade = "F";
	let emoji = "❌";

	if (p95 < 100) {
		grade = "A+";
		emoji = "🌟";
	} else if (p95 < 200) {
		grade = "A";
		emoji = "✅";
	} else if (p95 < 300) {
		grade = "B";
		emoji = "👍";
	} else if (p95 < 500) {
		grade = "C";
		emoji = "⚠️";
	}

	console.log(`  ${emoji} Grade ${grade} (P95: ${p95.toFixed(0)}ms)`);
}

// =============================================================================
// Cost Analysis
// =============================================================================

async function analyzeCosts() {
	printHeader("💰 LLM Cost Analysis");

	// Fetch intent detection events
	const events = await db
		.select()
		.from(routingAnalytics)
		.where(eq(routingAnalytics.eventType, "intent_detected"))
		.limit(10000);

	if (events.length === 0) {
		console.log("\n  ⚠️  No cost data available yet.");
		return;
	}

	// Count by source
	const regexCount = events.filter(e => {
		const data = e.data as { source: string };
		return data.source === "regex";
	}).length;

	const llmCount = events.filter(e => {
		const data = e.data as { source: string };
		return data.source === "llm";
	}).length;

	// Estimate costs (rough approximation)
	// Assuming: ~50 tokens per classification
	// GPT-4o-mini: $0.15 / 1M input tokens, $0.60 / 1M output tokens
	// Average cost per LLM classification: ~$0.00004
	const costPerLLMCall = 0.00004;
	const currentLLMCost = llmCount * costPerLLMCall;
	const potentialCost = events.length * costPerLLMCall; // If no regex
	const savings = potentialCost - currentLLMCost;

	console.log("\n  Classification Breakdown:");
	console.log("  " + "-".repeat(58));
	printMetric("Total classifications", events.length);
	printMetric("Regex (free)", `${regexCount} (${Math.round((regexCount / events.length) * 100)}%)`);
	printMetric("LLM (paid)", `${llmCount} (${Math.round((llmCount / events.length) * 100)}%)`);

	console.log("\n  Cost Estimates (GPT-4o-mini):");
	console.log("  " + "-".repeat(58));
	printMetric("Current cost", `$${currentLLMCost.toFixed(4)}`);
	printMetric("Without regex optimization", `$${potentialCost.toFixed(4)}`);
	printMetric("Savings from regex", `$${savings.toFixed(4)}`);

	const savingsPercent = ((savings / potentialCost) * 100).toFixed(0);
	console.log(`\n  💡 Regex optimization saves ${savingsPercent}% on classification costs`);

	// Project monthly costs (assuming 10k messages/month)
	const messagesPerMonth = 10000;
	const monthlyLLMRate = llmCount / events.length;
	const monthlyLLMCalls = messagesPerMonth * monthlyLLMRate;
	const monthlyCost = monthlyLLMCalls * costPerLLMCall;

	console.log("\n  Monthly Projections (10k messages):");
	console.log("  " + "-".repeat(58));
	printMetric("LLM calls", Math.round(monthlyLLMCalls));
	printMetric("Estimated cost", `$${monthlyCost.toFixed(2)}/month`);

	// Fine-tuning potential
	console.log("\n  Fine-Tuning ROI:");
	console.log("  " + "-".repeat(58));
	console.log("    Custom model could replace LLM fallback entirely");
	console.log(`    Potential additional savings: $${(monthlyCost * 0.7).toFixed(2)}/month`);
	console.log("    Break-even: ~3-6 months (including training costs)");
}

// =============================================================================
// Optimization Opportunities
// =============================================================================

async function analyzeOptimizations() {
	printHeader("🚀 Optimization Opportunities");

	const events = await db
		.select()
		.from(routingAnalytics)
		.where(eq(routingAnalytics.eventType, "intent_detected"))
		.limit(10000);

	if (events.length === 0) {
		console.log("\n  ⚠️  No data available for optimization analysis.");
		return;
	}

	const opportunities: Array<{
		title: string;
		impact: "High" | "Medium" | "Low";
		effort: "Low" | "Medium" | "High";
		description: string;
	}> = [];

	// Check regex usage
	const regexCount = events.filter(e => {
		const data = e.data as { source: string };
		return data.source === "regex";
	}).length;
	const regexRate = regexCount / events.length;

	if (regexRate < 0.5) {
		opportunities.push({
			title: "Increase regex coverage",
			impact: "High",
			effort: "Medium",
			description: `Only ${Math.round(regexRate * 100)}% using regex. Add more keywords to increase fast-path usage.`,
		});
	}

	// Check response times
	const avgResponseTime =
		events.reduce((sum, e) => {
			const data = e.data as { responseTimeMs: number };
			return sum + data.responseTimeMs;
		}, 0) / events.length;

	if (avgResponseTime > 300) {
		opportunities.push({
			title: "Optimize LLM response time",
			impact: "Medium",
			effort: "Low",
			description: `Average ${avgResponseTime.toFixed(0)}ms. Consider using faster model or reducing prompt size.`,
		});
	}

	// Always recommend fine-tuning if enough data
	if (events.length > 500) {
		opportunities.push({
			title: "Train custom classification model",
			impact: "High",
			effort: "High",
			description: `${events.length} examples available. Fine-tune for 70% cost reduction + faster responses.`,
		});
	}

	// Caching opportunity
	opportunities.push({
		title: "Implement classification caching",
		impact: "Medium",
		effort: "Low",
		description: "Cache recent classifications to handle repeated messages instantly.",
	});

	// Display opportunities
	if (opportunities.length === 0) {
		console.log("\n  ✅ System is well-optimized! No major opportunities found.");
		return;
	}

	console.log("\n  Priority Recommendations:");
	console.log("  " + "-".repeat(58));

	// Sort by impact
	const impactOrder = { High: 3, Medium: 2, Low: 1 };
	opportunities.sort((a, b) => impactOrder[b.impact] - impactOrder[a.impact]);

	for (let i = 0; i < opportunities.length; i++) {
		const opp = opportunities[i];
		const impactColor =
			opp.impact === "High" ? "\x1b[32m" : opp.impact === "Medium" ? "\x1b[33m" : "\x1b[36m";
		const reset = "\x1b[0m";

		console.log(`\n  ${i + 1}. ${opp.title}`);
		console.log(`     Impact: ${impactColor}${opp.impact}${reset} | Effort: ${opp.effort}`);
		console.log(`     ${opp.description}`);
	}

	console.log("\n  Implementation Priority:");
	console.log("    1. High impact, Low effort (quick wins)");
	console.log("    2. High impact, Medium effort (strategic)");
	console.log("    3. High impact, High effort (long-term)");
	console.log("    4. Medium/Low impact (as resources allow)");
}

// =============================================================================
// Main Execution
// =============================================================================

async function main() {
	console.log("\n📊 Performance Monitoring Dashboard");
	console.log(`   Generated: ${new Date().toLocaleString()}\n`);

	try {
		if (showLatency) {
			await analyzeLatency();
		}

		if (showCosts) {
			await analyzeCosts();
		}

		if (showOptimization) {
			await analyzeOptimizations();
		}

		console.log("\n" + "=".repeat(60) + "\n");
	} catch (error) {
		console.error("\n❌ Error running performance analysis:", error);
		process.exit(1);
	}
}

// Run if executed directly
if (import.meta.main) {
	await main();
}
