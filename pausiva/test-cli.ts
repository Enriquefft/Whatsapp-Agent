/**
 * CLI Test for Refactored Pausiva Agent
 * Tests the new YAML-based configuration and hybrid classification
 */

import { createWhatsAppAgent, startCLISimulator } from "whatsagent";
import { createOpenAI, openai } from "@ai-sdk/openai";
import type { PausivaConversationState } from "./lib/types/pausiva";
import { getSystemPrompt } from "./lib/agent/prompts/system-prompt";
import { pausivaToolRouter } from "./lib/agent/tool-router";
import { loadPausivaConfig } from "./lib/config/loader";
import { getActiveFeatureFlags } from "./lib/utils/feature-flags";

// =============================================================================
// Configuration Loading
// =============================================================================

console.log("🔧 Loading Pausiva configuration...");

try {
	await loadPausivaConfig();
	console.log("✅ Configuration loaded successfully!");
} catch (error) {
	console.error("❌ Failed to load configuration:", error);
	console.log("Make sure config/pausiva.config.yaml exists");
	process.exit(1);
}

// Display active feature flags
console.log("\n🚩 Feature Flags:");
const flags = getActiveFeatureFlags();
for (const [flag, value] of Object.entries(flags)) {
	console.log(`  ${flag}: ${value}`);
}

// =============================================================================
// LLM Configuration
// =============================================================================

const ollama = createOpenAI({
	baseURL: process.env.OLLAMA_BASE_URL ?? "http://localhost:11434/v1",
	apiKey: "ollama",
});

function getModel() {
	const provider = process.env.LLM_PROVIDER ?? "ollama";

	if (provider === "openai") {
		const model = process.env.OPENAI_MODEL ?? "gpt-4o-mini";
		return openai.chat(model);
	}

	const model = process.env.OLLAMA_MODEL ?? "llama3.2";
	return ollama.chat(model);
}

// =============================================================================
// Agent Creation
// =============================================================================

console.log("\n🤖 Creating Pausiva agent...");

const agent = createWhatsAppAgent<PausivaConversationState>({
	name: "Pausiva CLI Test",
	model: getModel(),
	systemPrompt: () => {
		try {
			return getSystemPrompt();
		} catch (error) {
			console.error("Failed to load system prompt:", error);
			return "Eres Pausiva, un asistente virtual médico.";
		}
	},
	// Phase 3: Context-aware tool routing
	toolRouter: pausivaToolRouter,
	initialState: () => ({
		conversationId: `cli-${Date.now()}`,
		metadata: {},
		messages: [],
		data: {
			onboardingState: "new",
		},
	}),
});

console.log("✅ Agent created!");

// =============================================================================
// Start CLI Simulator
// =============================================================================

console.log("\n" + "=".repeat(60));
console.log("🎭 Pausiva CLI Simulator - Testing Refactored Agent");
console.log("=".repeat(60));
console.log("\nTest the following:");
console.log("  1. Emergency symptoms: 'tengo sangrado' (should detect high_risk)");
console.log("  2. Regular symptoms: 'tengo fiebre y dolor de cabeza'");
console.log("  3. Sales intent: 'cuanto cuesta el plan?'");
console.log("  4. General message: 'hola, buenos días'");
console.log("\nType 'exit' to quit\n");

await startCLISimulator({
	agent,
	welcomeMessage: "¡Hola! 💜 Bienvenida a Pausiva. ¿Cómo puedo ayudarte hoy?",
});
