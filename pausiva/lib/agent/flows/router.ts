/**
 * Router Flow
 * Routes incoming messages to the appropriate flow based on patient state
 * Now uses hybrid classification (regex + LLM) instead of hardcoded keywords
 */

import { always, defineFlow, createGenerateNode, createHybridClassifyNode } from "whatsagent";
import type { NodeContext } from "whatsagent";
import type { PausivaConversationState } from "../../types/pausiva";
import { FLOW_NODES } from "../../types/pausiva";
import {
	getHighRiskKeywords,
	getSalesKeywords,
	getSymptomKeywords,
	keywordsToRegexPatterns,
	getRegexConfidenceThreshold,
} from "../../config/loader";
import { isIntelligentRoutingEnabled } from "../../utils/feature-flags";

/**
 * Intent classification node using hybrid approach
 * Detects high-risk, symptoms, and sales intents
 */
const intentClassificationNode = createHybridClassifyNode<PausivaConversationState>({
	id: "intent-classifier",
	name: "intent-classifier",
	categories: ["high_risk", "symptoms", "sales", "general"],
	regexPatterns: (() => {
		// Load patterns from config
		try {
			const highRisk = getHighRiskKeywords();
			const sales = getSalesKeywords();

			return {
				high_risk: highRisk.map(kw => new RegExp(`\\b${kw}\\b`, "i")),
				sales: sales.map(kw => new RegExp(`\\b${kw}\\b`, "i")),
				// Symptom detection handled by triage tool
			};
		} catch (error) {
			console.error("Failed to load classification patterns:", error);
			return {};
		}
	})(),
	regexConfidenceThreshold: (() => {
		try {
			return getRegexConfidenceThreshold();
		} catch {
			return 0.9; // Default
		}
	})(),
	prompt: `Classify the user's message into one of these categories:
- high_risk: Emergency symptoms requiring immediate medical attention
- symptoms: Health symptoms that need medical evaluation
- sales: Questions about pricing, plans, or payment
- general: All other messages

Focus on the primary intent of the message.`,
	getInput: (state: PausivaConversationState) => {
		const lastMessage = state.messages[state.messages.length - 1];
		return lastMessage?.content ?? "";
	},
});

/**
 * Router node - determines which flow to route to based on classification and state
 */
async function routerNode(
	state: PausivaConversationState,
	context: NodeContext
): Promise<Partial<PausivaConversationState>> {
	context.logger?.info?.("Routing message to appropriate flow");

	// Get patient state from data
	const {
		onboardingState,
		onboardingStep,
		packageStatus,
		dailyFollowupActive,
		hasActiveMembership,
		queuedSymptoms,
	} = state.data;

	// Check if intelligent routing is enabled
	const useIntelligentRouting = isIntelligentRoutingEnabled(state.conversationId);

	let hasHighRiskSymptom = false;
	let hasSymptomMention = false;
	let hasSalesMention = false;

	// HIGH-RISK: Always use keyword matching as safety fallback (regardless of intelligent routing)
	// Emergency symptoms should NEVER rely solely on LLM confidence
	const lastMessage = state.messages[state.messages.length - 1];
	const content = lastMessage?.content?.toLowerCase() ?? "";

	let keywordHighRisk = false;
	let keywordSymptom = false;
	try {
		const highRiskKeywords = getHighRiskKeywords();
		keywordHighRisk = highRiskKeywords.some((kw) =>
			content.includes(kw.toLowerCase())
		);

		// Also check for general symptom keywords
		const symptomCategories = getSymptomKeywords();
		const allSymptomKeywords = Object.values(symptomCategories).flat();
		keywordSymptom = allSymptomKeywords.some((kw) =>
			content.includes(kw.toLowerCase())
		);
	} catch (error) {
		context.logger?.error?.("Failed to load keywords:", { error });
	}

	if (useIntelligentRouting) {
		// Use hybrid classification results
		const detectedIntent = state.data.detectedIntent;
		const intentConfidence = state.data.intentConfidence;

		// Either LLM OR keyword detection triggers high-risk (safety-critical)
		const llmHighRisk = detectedIntent === "high_risk" && (intentConfidence ?? 0) > 0.7;
		hasHighRiskSymptom = llmHighRisk || keywordHighRisk;

		// For symptoms: use LLM or keyword fallback
		const llmSymptom = detectedIntent === "symptoms" && (intentConfidence ?? 0) > 0.6;
		hasSymptomMention = llmSymptom || keywordSymptom;
		hasSalesMention = detectedIntent === "sales" && (intentConfidence ?? 0) > 0.6;

		context.logger?.info?.(
			`Intelligent routing: intent=${detectedIntent}, confidence=${intentConfidence?.toFixed(2)}, keywordHighRisk=${keywordHighRisk}, keywordSymptom=${keywordSymptom}`
		);
	} else {
		// Legacy: Simple keyword matching
		hasHighRiskSymptom = keywordHighRisk;
		hasSymptomMention = keywordSymptom;

		try {
			const salesKeywords = getSalesKeywords();
			hasSalesMention = salesKeywords.some((kw) =>
				content.includes(kw.toLowerCase())
			);
		} catch (error) {
			context.logger?.error?.("Failed to load sales keywords for legacy routing:", { error });
		}

		context.logger?.info?.(`Using legacy keyword-based routing: keywordSymptom=${keywordSymptom}`);
	}

	// Determine active flow based on state and message content
	let activeFlow: PausivaConversationState["data"]["activeFlow"] = "general";
	let flowEnteredAt = state.data.flowEnteredAt;

	// Priority 1: High-risk symptoms ALWAYS interrupt (even during onboarding)
	if (hasHighRiskSymptom) {
		activeFlow = "symptoms";
		flowEnteredAt = new Date().toISOString();
		context.logger?.warn?.("High-risk symptom detected - interrupting flow");

		return {
			data: {
				...state.data,
				activeFlow,
				flowEnteredAt,
			},
		};
	}

	// Priority 2: New user needs welcome
	if (!onboardingState && !onboardingStep) {
		activeFlow = "onboarding";
		flowEnteredAt = flowEnteredAt ?? new Date().toISOString();
	}
	// Priority 3: Continue in-progress onboarding (queue low-risk symptoms)
	else if (onboardingState !== "completed" && onboardingStep) {
		activeFlow = "onboarding";

		// Queue non-urgent symptoms for later
		if (hasSymptomMention) {
			const lastMessage = state.messages[state.messages.length - 1];
			const messageContent = lastMessage?.content ?? "";
			const updatedQueue = [...(queuedSymptoms ?? []), messageContent];
			context.logger?.info?.(`Queuing symptom during onboarding: ${messageContent}`);

			return {
				data: {
					...state.data,
					activeFlow,
					flowEnteredAt,
					queuedSymptoms: updatedQueue,
				},
			};
		}
	}
	// Priority 4: Symptoms interrupt offer_consultation and post_onboarding flows
	// This MUST be checked BEFORE offer_consultation to allow symptoms to take priority
	else if (hasSymptomMention && (
		onboardingState === "completed" ||
		onboardingState === "collecting_info" ||
		state.data.activeFlow === "offer_consultation" ||
		state.data.activeFlow === "post_onboarding"
	)) {
		activeFlow = "symptoms";
		flowEnteredAt = new Date().toISOString();
		context.logger?.info?.("Symptom mention detected - routing to symptoms flow");
	}
	// Priority 5: Offer consultation (right after onboarding needs collected, no symptoms)
	else if (onboardingState === "collecting_info" && state.data.initialNeeds) {
		activeFlow = "offer_consultation";
		flowEnteredAt = new Date().toISOString();
		context.logger?.info?.("Routing to offer consultation after collecting needs");
	}
	// Priority 6: Process queued symptoms after onboarding complete
	else if (onboardingState === "completed" && queuedSymptoms && queuedSymptoms.length > 0) {
		activeFlow = "symptoms";
		flowEnteredAt = new Date().toISOString();
		context.logger?.info?.(`Processing ${queuedSymptoms.length} queued symptoms`);
	}
	// Priority 7: Sales conversation (post pre-consulta, package pending)
	else if (
		(packageStatus === "pending" || packageStatus === "negotiating") &&
		!hasActiveMembership
	) {
		activeFlow = "sales";
		flowEnteredAt = flowEnteredAt ?? new Date().toISOString();
	}
	// Priority 8: Sales mention in message
	else if (hasSalesMention && !hasActiveMembership) {
		activeFlow = "sales";
		flowEnteredAt = new Date().toISOString();
	}
	// Priority 9: Daily followup (active members)
	else if (dailyFollowupActive && hasActiveMembership) {
		activeFlow = "daily_followup";
		flowEnteredAt = flowEnteredAt ?? new Date().toISOString();
	}
	// Priority 10: Post-onboarding (completed onboarding, general conversation)
	else if (onboardingState === "completed") {
		activeFlow = "post_onboarding";
		flowEnteredAt = new Date().toISOString();
		context.logger?.info?.("Routing to post-onboarding flow with full context");
	}
	// Default: General conversation (for new/unknown users)
	else {
		activeFlow = "general";
		flowEnteredAt = new Date().toISOString();
	}

	context.logger?.info?.(`Routing to flow: ${activeFlow}`);

	return {
		data: {
			...state.data,
			activeFlow,
			flowEnteredAt,
		},
	};
}

/**
 * General response node - uses LLM to generate context-aware responses
 */
const generalResponseNode = createGenerateNode<PausivaConversationState>({
	id: FLOW_NODES.GENERAL_RESPONSE,
	name: "general-response",
	systemPrompt: (state) => {
		return `You are Pausiva, a compassionate menopause support assistant. Respond naturally to the user's message. Keep responses concise and helpful.

Patient context:
- Onboarding status: ${state.data.onboardingState ?? "new"}
- Has active membership: ${state.data.hasActiveMembership ? "yes" : "no"}

Respond in Spanish.`;
	},
	maxTokens: 500,
	temperature: 0.7,
	timeout: 25000,
});

/**
 * Router flow definition with hybrid classification
 */
export const routerFlow = defineFlow<PausivaConversationState>({
	id: "pausiva-router",
	entry: "intent-classifier",
	ends: [
		FLOW_NODES.GENERAL_RESPONSE,
	],
	nodes: [
		intentClassificationNode, // Hybrid classification (regex + LLM)
		{
			id: FLOW_NODES.ROUTER,
			execute: routerNode,
		},
		generalResponseNode, // GraphNode from createGenerateNode
	],
	edges: [
		// Step 1: Classify intent
		{
			from: "intent-classifier",
			to: FLOW_NODES.ROUTER,
			condition: always(),
			priority: 0,
		},
		// Step 2: Route based on classification + state
		// Note: Routing to other flows (onboarding, symptoms, sales, daily_followup)
		// is handled in the master pausivaFlow, not here
		{
			from: FLOW_NODES.ROUTER,
			to: FLOW_NODES.GENERAL_RESPONSE,
			condition: always(),
			priority: 0,
		},
	],
});
