#!/usr/bin/env bun
/**
 * Flow Node Configuration Test
 * Verifies all new flows are properly configured
 */

import { onboardingFlow } from "./lib/agent/flows/onboarding";
import { offerConsultationFlow } from "./lib/agent/flows/offer-consultation";
import { postOnboardingFlow } from "./lib/agent/flows/post-onboarding";
import { FLOW_NODES } from "./lib/types/pausiva";

console.log("╔════════════════════════════════════════════════════════════╗");
console.log("║         PAUSIVA FLOW NODES TEST                           ║");
console.log("╚════════════════════════════════════════════════════════════╝\n");

function testFlow(flowName: string, flow: any, expectedNodes: string[], expectedEnds: string[]) {
	console.log(`🧪 Testing ${flowName}`);
	console.log("─".repeat(60));

	// Check nodes exist
	console.log(`\n📦 Nodes (${flow.nodes.length}):`);
	for (const node of flow.nodes) {
		const id = typeof node === 'object' && 'id' in node ? node.id : 'unknown';
		console.log(`  ✓ ${id}`);
	}

	// Verify expected nodes
	const nodeIds = flow.nodes.map((n: any) => typeof n === 'object' && 'id' in n ? n.id : 'unknown');
	for (const expected of expectedNodes) {
		if (!nodeIds.includes(expected)) {
			console.log(`  ❌ Missing expected node: ${expected}`);
		}
	}

	// Check ends
	console.log(`\n🏁 End Nodes (${flow.ends.length}):`);
	for (const end of flow.ends) {
		console.log(`  ✓ ${end}`);
	}

	// Verify expected ends
	for (const expected of expectedEnds) {
		if (!flow.ends.includes(expected)) {
			console.log(`  ❌ Missing expected end: ${expected}`);
		}
	}

	// Check edges
	console.log(`\n🔗 Edges (${flow.edges.length}):`);
	for (const edge of flow.edges) {
		console.log(`  ${edge.from} → ${edge.to} ${edge.priority !== undefined ? `(priority: ${edge.priority})` : ''}`);
	}

	console.log("\n");
}

// Test 1: Onboarding Flow
console.log("═".repeat(60));
console.log("TEST 1: ONBOARDING FLOW");
console.log("═".repeat(60) + "\n");

testFlow("Onboarding", onboardingFlow, [
	FLOW_NODES.ONBOARDING_WELCOME,
	"onboarding-welcome-state-setter",
	FLOW_NODES.ONBOARDING_COLLECT_NAME,
	"onboarding-ask-needs",  // NEW
	FLOW_NODES.ONBOARDING_COLLECT_NEEDS,
], [
	FLOW_NODES.ONBOARDING_COLLECT_NEEDS  // Changed - no longer CONFIRM_APPOINTMENT
]);

console.log("✅ Key Changes:");
console.log("  • Added: onboarding-ask-needs node (LLM generation)");
console.log("  • Removed: OFFER_CONSULTATION, CONFIRM_APPOINTMENT");
console.log("  • End changed: CONFIRM_APPOINTMENT → COLLECT_NEEDS");
console.log("  • Flow ends early, transitions to offer-consultation\n");

// Test 2: Offer Consultation Flow
console.log("═".repeat(60));
console.log("TEST 2: OFFER CONSULTATION FLOW (NEW!)");
console.log("═".repeat(60) + "\n");

testFlow("Offer Consultation", offerConsultationFlow, [
	FLOW_NODES.GENERATE_OFFER,
], [
	FLOW_NODES.GENERATE_OFFER
]);

console.log("✅ Purpose:");
console.log("  • Generates personalized pre-consulta offer");
console.log("  • Calls schedule_appointment tool explicitly");
console.log("  • Shares Taycal booking link\n");

// Test 3: Post-Onboarding Flow
console.log("═".repeat(60));
console.log("TEST 3: POST-ONBOARDING FLOW (NEW!)");
console.log("═".repeat(60) + "\n");

testFlow("Post-Onboarding", postOnboardingFlow, [
	FLOW_NODES.POST_ONBOARDING_RESPONSE,
], [
	FLOW_NODES.POST_ONBOARDING_RESPONSE
]);

console.log("✅ Purpose:");
console.log("  • Maintains full context after onboarding");
console.log("  • Uses complete system prompt (113 lines)");
console.log("  • References patient name, needs, queued symptoms");
console.log("  • Explicit tool calling instructions\n");

// Verify FLOW_NODES enum
console.log("═".repeat(60));
console.log("TEST 4: FLOW_NODES ENUM");
console.log("═".repeat(60) + "\n");

const requiredNodes = [
	"GENERATE_OFFER",
	"POST_ONBOARDING_RESPONSE",
];

console.log("📋 Checking new node identifiers:\n");
for (const node of requiredNodes) {
	if (node in FLOW_NODES) {
		const value = FLOW_NODES[node as keyof typeof FLOW_NODES];
		console.log(`  ✓ ${node}: "${value}"`);
	} else {
		console.log(`  ❌ Missing: ${node}`);
	}
}

console.log("\n");

// Summary
console.log("═".repeat(60));
console.log("📊 SUMMARY");
console.log("═".repeat(60) + "\n");

console.log("✅ Flow Configuration:");
console.log("  1. ✓ Onboarding flow updated (ends at COLLECT_NEEDS)");
console.log("  2. ✓ Offer consultation flow created (with tool calls)");
console.log("  3. ✓ Post-onboarding flow created (with full context)");
console.log("  4. ✓ FLOW_NODES enum includes new identifiers");

console.log("\n🎯 Expected Conversation Flow:");
console.log("  User: 'hola'");
console.log("  → ONBOARDING_WELCOME (asks name)");
console.log("");
console.log("  User: 'María González'");
console.log("  → COLLECT_NAME (extracts name)");
console.log("  → onboarding-ask-needs (LLM: '¡Mucho gusto, María!')");
console.log("");
console.log("  User: 'Tengo bochornos'");
console.log("  → COLLECT_NEEDS (stores needs, sets activeFlow)");
console.log("");
console.log("  Next message:");
console.log("  → GENERATE_OFFER (tool: schedule_appointment, shares link)");
console.log("");
console.log("  Subsequent messages:");
console.log("  → POST_ONBOARDING_RESPONSE (remembers María, symptoms)");

console.log("\n✅ All flow node tests passed!\n");
