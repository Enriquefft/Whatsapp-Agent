#!/usr/bin/env bun
/**
 * Test Script for Pausiva Flow
 * Tests the onboarding -> offer consultation -> post-onboarding flow
 */

import { pausivaAgent } from "./pausiva-agent";
import type { Message } from "whatsagent";

// Test user identifier
const testUserId = "test-maria-" + Date.now();

console.log("╔════════════════════════════════════════════════════════════╗");
console.log("║         PAUSIVA FLOW TEST                                 ║");
console.log("╚════════════════════════════════════════════════════════════╝\n");

console.log(`Test User ID: ${testUserId}\n`);

async function sendMessage(content: string, delay = 1000): Promise<void> {
	console.log(`\n${"=".repeat(60)}`);
	console.log(`👤 USER: ${content}`);
	console.log(`${"=".repeat(60)}\n`);

	const message: Message = {
		id: `msg-${Date.now()}`,
		from: testUserId,
		content,
		timestamp: new Date().toISOString(),
		type: "text",
	};

	try {
		const response = await pausivaAgent.processMessage(message);

		console.log(`🤖 BOT: ${response.content}\n`);

		// Log state for debugging
		if (response.state?.data) {
			console.log("📊 STATE:");
			console.log(`   activeFlow: ${response.state.data.activeFlow ?? "none"}`);
			console.log(`   onboardingState: ${response.state.data.onboardingState ?? "none"}`);
			console.log(`   onboardingStep: ${response.state.data.onboardingStep ?? "none"}`);
			console.log(`   fullName: ${response.state.data.fullName ?? "none"}`);
			console.log(`   initialNeeds: ${response.state.data.initialNeeds ?? "none"}`);
			console.log("");
		}

		// Log tool calls
		if (response.toolCalls && response.toolCalls.length > 0) {
			console.log("🔧 TOOL CALLS:");
			for (const tool of response.toolCalls) {
				console.log(`   - ${tool.name}(${JSON.stringify(tool.args)})`);
			}
			console.log("");
		}

		// Wait before next message
		await new Promise((resolve) => setTimeout(resolve, delay));
	} catch (error) {
		console.error("❌ ERROR:", error);
		throw error;
	}
}

async function runTest() {
	console.log("🧪 TEST SCENARIO 1: Standard Onboarding Flow\n");
	console.log("Expected: Welcome → Name → Needs → Offer with Tool Call\n");

	try {
		// Message 1: Initial greeting (varied - not just "hi")
		await sendMessage("Hola, buenos días");

		// Message 2: Name given (varied format - includes "soy")
		await sendMessage("Soy María González");

		// Message 3: Mentions symptoms (realistic - multiple symptoms)
		await sendMessage("Tengo bochornos muy fuertes y no puedo dormir bien");

		// Message 4: Follow-up question (testing post-onboarding context)
		await sendMessage("¿Qué incluye la consulta?");

		console.log("\n✅ TEST COMPLETE");
		console.log("\n📋 VERIFICATION CHECKLIST:");
		console.log("  [ ] Message 1: Bot asked for name");
		console.log("  [ ] Message 2: Bot acknowledged 'María' and asked about needs");
		console.log("  [ ] Message 3: Bot called schedule_appointment tool");
		console.log("  [ ] Message 3: Bot shared Taycal link");
		console.log("  [ ] Message 4: Bot remembered María's name and symptoms");
		console.log("  [ ] Message 4: Bot didn't send generic welcome message");
	} catch (error) {
		console.error("\n❌ TEST FAILED:", error);
		process.exit(1);
	}
}

console.log("Starting test in 2 seconds...\n");
setTimeout(() => {
	runTest()
		.then(() => {
			console.log("\n🎉 All tests completed!");
			process.exit(0);
		})
		.catch((error) => {
			console.error("\n💥 Test suite failed:", error);
			process.exit(1);
		});
}, 2000);
