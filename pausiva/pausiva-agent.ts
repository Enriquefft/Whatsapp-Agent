/**
 * Pausiva WhatsApp Agent
 * Main agent configuration for the Pausiva menopause support bot
 */

import { createOpenAI, openai } from "@ai-sdk/openai";
import {
	createWhatsAppAgent,
	createGraphConfig,
	createFlow,
	always,
} from "whatsagent";

// =============================================================================
// LLM Provider Configuration
// =============================================================================

// Ollama client for local development (OpenAI-compatible API)
const ollama = createOpenAI({
	baseURL: process.env.OLLAMA_BASE_URL ?? "http://localhost:11434/v1",
	apiKey: "ollama",
});

/**
 * Get the configured LLM model based on environment
 * - Set LLM_PROVIDER=openai to use OpenAI (requires OPENAI_API_KEY)
 * - Default: Ollama for local development
 */
function getModel() {
	const provider = process.env.LLM_PROVIDER ?? "ollama";

	if (provider === "openai") {
		const model = process.env.OPENAI_MODEL ?? "gpt-4o-mini";
		// Use .chat() for standard chat completions API
		return openai.chat(model);
	}

	// Default: Ollama
	const model = process.env.OLLAMA_MODEL ?? "llama3.2";
	return ollama.chat(model);
}
import type { PausivaConversationState } from "./lib/types/pausiva";
import { FLOW_NODES } from "./lib/types/pausiva";
import { getSystemPrompt } from "./lib/agent/prompts/system-prompt";
import { routerFlow } from "./lib/agent/flows/router";
import { onboardingFlow } from "./lib/agent/flows/onboarding";
import { offerConsultationFlow } from "./lib/agent/flows/offer-consultation";
import { postOnboardingFlow } from "./lib/agent/flows/post-onboarding";
import { symptomsFlow } from "./lib/agent/flows/symptoms";
import { salesFlow } from "./lib/agent/flows/sales";
import { dailyFollowupFlow } from "./lib/agent/flows/daily-followup";
// NOTE: Tool router disabled until core package adds support for toolRouter property
// import { pausivaToolRouter } from "./lib/agent/tool-router";

// =============================================================================
// Environment Configuration
// =============================================================================

// LLM model is configured via getModel() function above
// Set LLM_PROVIDER=openai and OPENAI_API_KEY for OpenAI
// Or use default Ollama with OLLAMA_MODEL (default: llama3.2)

// =============================================================================
// Master Flow - Combines All Sub-flows
// =============================================================================

/**
 * Master flow that orchestrates all conversation flows
 *
 * Flow structure:
 * START -> router -> [onboarding | symptoms | sales | daily_followup | general] -> END
 */
const pausivaFlow = createFlow<PausivaConversationState>("pausiva-master")
	// Entry point
	.start(FLOW_NODES.ROUTER)

	// Router node (from router flow)
	.node(FLOW_NODES.ROUTER, routerFlow.nodes.get(FLOW_NODES.ROUTER)!.execute)

	// Onboarding flow nodes
	.node(
		FLOW_NODES.ONBOARDING_WELCOME,
		onboardingFlow.nodes.get(FLOW_NODES.ONBOARDING_WELCOME)!.execute
	)
	.node(
		"onboarding-welcome-state-setter",
		onboardingFlow.nodes.get("onboarding-welcome-state-setter")!.execute
	)
	.node(
		FLOW_NODES.ONBOARDING_COLLECT_NAME,
		onboardingFlow.nodes.get(FLOW_NODES.ONBOARDING_COLLECT_NAME)!.execute
	)
	.node(
		"onboarding-ask-needs",
		onboardingFlow.nodes.get("onboarding-ask-needs")!.execute
	)
	.node(
		FLOW_NODES.ONBOARDING_COLLECT_NEEDS,
		onboardingFlow.nodes.get(FLOW_NODES.ONBOARDING_COLLECT_NEEDS)!.execute
	)

	// Offer consultation flow nodes
	.node(
		FLOW_NODES.GENERATE_OFFER,
		offerConsultationFlow.nodes.get(FLOW_NODES.GENERATE_OFFER)!.execute
	)

	// Post-onboarding flow nodes
	.node(
		FLOW_NODES.POST_ONBOARDING_RESPONSE,
		postOnboardingFlow.nodes.get(FLOW_NODES.POST_ONBOARDING_RESPONSE)!.execute
	)

	// Symptoms flow nodes
	.node(
		FLOW_NODES.SYMPTOMS_TRIAGE,
		symptomsFlow.nodes.get(FLOW_NODES.SYMPTOMS_TRIAGE)!.execute
	)
	.node(
		FLOW_NODES.SYMPTOMS_HIGH_RISK,
		symptomsFlow.nodes.get(FLOW_NODES.SYMPTOMS_HIGH_RISK)!.execute
	)
	.node(
		FLOW_NODES.SYMPTOMS_MEDIUM_RISK,
		symptomsFlow.nodes.get(FLOW_NODES.SYMPTOMS_MEDIUM_RISK)!.execute
	)
	.node(
		FLOW_NODES.SYMPTOMS_LOW_RISK,
		symptomsFlow.nodes.get(FLOW_NODES.SYMPTOMS_LOW_RISK)!.execute
	)
	.node(
		FLOW_NODES.SYMPTOMS_RECOMMENDATIONS,
		symptomsFlow.nodes.get(FLOW_NODES.SYMPTOMS_RECOMMENDATIONS)!.execute
	)

	// Sales flow nodes
	.node(
		FLOW_NODES.SALES_OFFER_PLAN,
		salesFlow.nodes.get(FLOW_NODES.SALES_OFFER_PLAN)!.execute
	)
	.node(
		FLOW_NODES.SALES_AWAIT_RESPONSE,
		salesFlow.nodes.get(FLOW_NODES.SALES_AWAIT_RESPONSE)!.execute
	)
	.node(
		FLOW_NODES.SALES_NEGOTIATE_ROUND,
		salesFlow.nodes.get(FLOW_NODES.SALES_NEGOTIATE_ROUND)!.execute
	)
	.node(
		FLOW_NODES.SALES_COMPLETE,
		salesFlow.nodes.get(FLOW_NODES.SALES_COMPLETE)!.execute
	)

	// Daily followup nodes
	.node(
		FLOW_NODES.DAILY_CHECKIN,
		dailyFollowupFlow.nodes.get(FLOW_NODES.DAILY_CHECKIN)!.execute
	)
	.node(
		FLOW_NODES.DAILY_ANALYZE,
		dailyFollowupFlow.nodes.get(FLOW_NODES.DAILY_ANALYZE)!.execute
	)
	.node(
		FLOW_NODES.DAILY_RESPOND,
		dailyFollowupFlow.nodes.get(FLOW_NODES.DAILY_RESPOND)!.execute
	)

	// General response node (from router flow)
	.node(
		FLOW_NODES.GENERAL_RESPONSE,
		routerFlow.nodes.get(FLOW_NODES.GENERAL_RESPONSE)!.execute
	)

	// Router edges - route based on activeFlow and onboardingStep
	.edge(
		FLOW_NODES.ROUTER,
		FLOW_NODES.ONBOARDING_WELCOME,
		(s: PausivaConversationState) =>
			s.data.activeFlow === "onboarding" && !s.data.onboardingStep,
		{ priority: 12 }
	)
	.edge(
		FLOW_NODES.ROUTER,
		FLOW_NODES.ONBOARDING_COLLECT_NAME,
		(s: PausivaConversationState) =>
			s.data.activeFlow === "onboarding" &&
			s.data.onboardingStep === "awaiting_name",
		{ priority: 11 }
	)
	.edge(
		FLOW_NODES.ROUTER,
		FLOW_NODES.ONBOARDING_COLLECT_NEEDS,
		(s: PausivaConversationState) =>
			s.data.activeFlow === "onboarding" &&
			s.data.onboardingStep === "awaiting_needs",
		{ priority: 10 }
	)
	.edge(
		FLOW_NODES.ROUTER,
		FLOW_NODES.GENERATE_OFFER,
		(s: PausivaConversationState) => s.data.activeFlow === "offer_consultation",
		{ priority: 9 }
	)
	.edge(
		FLOW_NODES.ROUTER,
		FLOW_NODES.POST_ONBOARDING_RESPONSE,
		(s: PausivaConversationState) => s.data.activeFlow === "post_onboarding",
		{ priority: 8 }
	)
	.edge(
		FLOW_NODES.ROUTER,
		FLOW_NODES.SYMPTOMS_TRIAGE,
		(s: PausivaConversationState) => s.data.activeFlow === "symptoms",
		{ priority: 7 }
	)
	.edge(
		FLOW_NODES.ROUTER,
		FLOW_NODES.SALES_OFFER_PLAN,
		(s: PausivaConversationState) => s.data.activeFlow === "sales",
		{ priority: 6 }
	)
	.edge(
		FLOW_NODES.ROUTER,
		FLOW_NODES.DAILY_CHECKIN,
		(s: PausivaConversationState) => s.data.activeFlow === "daily_followup",
		{ priority: 5 }
	)
	.edge(FLOW_NODES.ROUTER, FLOW_NODES.GENERAL_RESPONSE, always(), { priority: 0 })

	// Onboarding flow edges
	.edge(
		FLOW_NODES.ONBOARDING_WELCOME,
		"onboarding-welcome-state-setter",
		always()
	)
	.edge(
		"onboarding-welcome-state-setter",
		FLOW_NODES.ONBOARDING_COLLECT_NAME,
		(s: PausivaConversationState) => !s.data.fullName,
		{ priority: 1 }
	)
	.edge(
		"onboarding-welcome-state-setter",
		"onboarding-ask-needs",
		(s: PausivaConversationState) => !!s.data.fullName,
		{ priority: 0 }
	)
	.edge(
		FLOW_NODES.ONBOARDING_COLLECT_NAME,
		"onboarding-ask-needs",
		always()
	)
	.edge(
		"onboarding-ask-needs",
		FLOW_NODES.ONBOARDING_COLLECT_NEEDS,
		always()
	)
	// Onboarding ends at COLLECT_NEEDS - transitions to offer-consultation flow
	.end(FLOW_NODES.ONBOARDING_COLLECT_NEEDS)

	// Offer consultation flow ends
	.end(FLOW_NODES.GENERATE_OFFER)

	// Post-onboarding flow ends
	.end(FLOW_NODES.POST_ONBOARDING_RESPONSE)

	// Symptoms flow edges
	.edge(
		FLOW_NODES.SYMPTOMS_TRIAGE,
		FLOW_NODES.SYMPTOMS_HIGH_RISK,
		(s: PausivaConversationState) =>
			s.data.riskLevel === "high" || s.data.isUrgent === true
	)
	.edge(
		FLOW_NODES.SYMPTOMS_TRIAGE,
		FLOW_NODES.SYMPTOMS_MEDIUM_RISK,
		(s: PausivaConversationState) => s.data.riskLevel === "medium"
	)
	.edge(
		FLOW_NODES.SYMPTOMS_TRIAGE,
		FLOW_NODES.SYMPTOMS_LOW_RISK,
		always()
	)
	.end(FLOW_NODES.SYMPTOMS_HIGH_RISK)
	.edge(
		FLOW_NODES.SYMPTOMS_MEDIUM_RISK,
		FLOW_NODES.SYMPTOMS_RECOMMENDATIONS,
		always()
	)
	.edge(
		FLOW_NODES.SYMPTOMS_LOW_RISK,
		FLOW_NODES.SYMPTOMS_RECOMMENDATIONS,
		always()
	)
	.end(FLOW_NODES.SYMPTOMS_RECOMMENDATIONS)

	// Sales flow edges (linear - no cycles)
	.edge(FLOW_NODES.SALES_OFFER_PLAN, FLOW_NODES.SALES_AWAIT_RESPONSE, always())
	.edge(
		FLOW_NODES.SALES_AWAIT_RESPONSE,
		FLOW_NODES.SALES_COMPLETE,
		(s: PausivaConversationState) => s.data.packageStatus === "accepted",
		{ priority: 4 }
	)
	.edge(
		FLOW_NODES.SALES_AWAIT_RESPONSE,
		FLOW_NODES.SALES_NEGOTIATE_ROUND,
		(s: PausivaConversationState) =>
			s.data.packageStatus === "negotiating" &&
			(s.data.negotiationAttempts ?? 0) < 2,
		{ priority: 3 }
	)
	.end(FLOW_NODES.SALES_AWAIT_RESPONSE) // Can end here if declined, pending, or max attempts
	.end(FLOW_NODES.SALES_NEGOTIATE_ROUND) // Ends after negotiation - next message resumes from checkpoint
	.end(FLOW_NODES.SALES_COMPLETE)

	// Daily followup edges
	.edge(FLOW_NODES.DAILY_CHECKIN, FLOW_NODES.DAILY_ANALYZE, always())
	.edge(
		FLOW_NODES.DAILY_ANALYZE,
		FLOW_NODES.SYMPTOMS_TRIAGE,
		(s: PausivaConversationState) => s.data.activeFlow === "symptoms"
	)
	.edge(FLOW_NODES.DAILY_ANALYZE, FLOW_NODES.DAILY_RESPOND, always())
	.end(FLOW_NODES.DAILY_RESPOND)

	// General response ends immediately
	.end(FLOW_NODES.GENERAL_RESPONSE)

	.build();

// =============================================================================
// Create Agent
// =============================================================================

/**
 * Create the Pausiva WhatsApp agent with graph orchestration
 */
export function createPausivaAgent() {
	return createWhatsAppAgent<PausivaConversationState>(
		createGraphConfig(
			{
				// Base agent config - uses getModel() for provider selection
				model: getModel(),
				systemPrompt: getSystemPrompt(),
				memory: {
					provider: "memory", // In production, use Redis or another persistent provider
				},
				// NOTE: Tool router disabled until core package adds toolRouter support
				// toolRouter: pausivaToolRouter,
			},
			{
				// Graph orchestration config
				graph: pausivaFlow,

				// In-memory checkpointer (for demo)
				// In production, use persistent checkpointer
				checkpointer: {
					provider: "memory",
					ttl: 7200, // 2 hours
					maxCheckpoints: 500,
				},

				// Recovery configuration
				recovery: {
					enabled: true,
					maxCheckpointAge: 14400000, // 4 hours
					validateState: true,
				},
			}
		)
	);
}

// Export for use in webhook and cron handlers
export const pausivaAgent = createPausivaAgent();
