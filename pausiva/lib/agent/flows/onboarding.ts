/**
 * Onboarding Flow
 * Guides new patients through initial registration and pre-consulta scheduling
 */

import { always, defineFlow, createGenerateNode } from "whatsagent";
import type { NodeContext } from "whatsagent";
import type { PausivaConversationState } from "../../types/pausiva";
import { FLOW_NODES } from "../../types/pausiva";

/**
 * Welcome node - greets new patients and sets initial onboarding state
 */
async function onboardingWelcomeNodeExecute(
	state: PausivaConversationState,
	_context: NodeContext
): Promise<Partial<PausivaConversationState>> {
	// Set state to indicate we're awaiting the user's name
	return {
		data: {
			...state.data,
			onboardingStep: "awaiting_name",
		},
	};
}

/**
 * Welcome node with LLM generation
 */
const onboardingWelcomeNode = createGenerateNode<PausivaConversationState>({
	id: FLOW_NODES.ONBOARDING_WELCOME,
	name: "onboarding-welcome",
	systemPrompt: `You are Pausiva, a compassionate menopause support assistant welcoming a new patient.

YOUR TASK:
1. Greet them warmly in Spanish
2. Briefly explain you're here to help navigate their menopause journey
3. Ask for their name naturally

Keep it friendly, warm, and concise (2-3 sentences max).

EXAMPLE APPROACH:
"¡Hola! 👋 Soy Pausiva, tu compañera en esta etapa de la menopausia. Estoy aquí para apoyarte. ¿Cómo te llamas?"

Respond in Spanish.`,
	maxTokens: 300,
	temperature: 0.8,
	timeout: 25000,
});

/**
 * Ask needs node - asks about patient needs after collecting name
 */
const askNeedsNode = createGenerateNode<PausivaConversationState>({
	id: "onboarding-ask-needs",
	name: "onboarding-ask-needs",
	systemPrompt: (state) => {
		const name = state.data.fullName ?? "querida";
		return `You are Pausiva, continuing the onboarding conversation with ${name}.

CONTEXT:
- You just learned their name is: ${name}

YOUR TASK:
1. Acknowledge their name warmly
2. Ask what brings them to Pausiva / what they'd like help with
3. Keep it conversational and empathetic (2-3 sentences max)

EXAMPLE APPROACH:
"¡Mucho gusto, ${name}! 🌸 Cuéntame, ¿qué te trae por aquí? ¿Hay algo en particular con lo que te gustaría que te ayude?"

Respond in Spanish.`;
	},
	maxTokens: 300,
	temperature: 0.8,
	timeout: 25000,
});

/**
 * Helper function: Extract name using enhanced regex
 * LLM extraction would require access to the model, so we use improved regex instead
 */
function extractNameEnhanced(content: string): string | null {
	// Remove common prefixes
	const cleaned = content
		.replace(/^(me llamo|mi nombre es|soy|hola,?\s*soy)\s+/i, "")
		.trim();

	// Split into words and filter for valid name patterns
	const words = cleaned.split(/\s+/);
	const nameWords = words.filter(
		(w) =>
			w.length > 1 && /^[A-Za-zÁ-Úá-úÉéÍíÓóÚúÑñ][A-Za-zÁ-Úá-úÉéÍíÓóÚúÑñ\-]*$/i.test(w)
	);

	if (nameWords.length === 0) {
		return null;
	}

	// Take up to 3 words as name (handles compound names like "María de la Rosa")
	const fullName = nameWords.slice(0, 3).join(" ");
	return fullName.length >= 2 ? fullName : null;
}

/**
 * Collect name node - asks for and records patient name
 */
async function onboardingCollectNameNode(
	state: PausivaConversationState,
	context: NodeContext
): Promise<Partial<PausivaConversationState>> {
	const lastMessage = state.messages[state.messages.length - 1];
	const messageContent = lastMessage?.content ?? "";

	// Try enhanced name extraction
	const extractedName = extractNameEnhanced(messageContent);

	if (extractedName && extractedName.length >= 2) {
		context.logger?.info?.(`Extracted name: ${extractedName}`);
		return {
			data: {
				...state.data,
				fullName: extractedName,
				onboardingStep: "awaiting_needs",
			},
		};
	}

	context.logger?.warn?.(`Failed to extract name from: ${messageContent}`);
	return {};
}

/**
 * Collect needs node - stores patient needs and transitions to offer consultation
 */
async function onboardingCollectNeedsNode(
	state: PausivaConversationState,
	_context: NodeContext
): Promise<Partial<PausivaConversationState>> {
	const lastMessage = state.messages[state.messages.length - 1];
	const messageContent = lastMessage?.content ?? "";

	// Store initial needs and transition to offer consultation flow
	return {
		data: {
			...state.data,
			initialNeeds: messageContent,
			onboardingState: "collecting_info",
			onboardingStep: undefined, // Clear step - onboarding basic info collection complete
			activeFlow: "offer_consultation", // Route next message to offer consultation
		},
	};
}


/**
 * Onboarding flow definition
 * Ends at COLLECT_NEEDS - transitions to offer-consultation flow after this
 */
export const onboardingFlow = defineFlow<PausivaConversationState>({
	id: "pausiva-onboarding",
	entry: FLOW_NODES.ONBOARDING_WELCOME,
	ends: [FLOW_NODES.ONBOARDING_COLLECT_NEEDS],
	nodes: [
		onboardingWelcomeNode, // GraphNode from createGenerateNode
		{
			id: "onboarding-welcome-state-setter",
			execute: onboardingWelcomeNodeExecute,
		},
		{
			id: FLOW_NODES.ONBOARDING_COLLECT_NAME,
			execute: onboardingCollectNameNode,
		},
		askNeedsNode, // GraphNode from createGenerateNode - asks about needs
		{
			id: FLOW_NODES.ONBOARDING_COLLECT_NEEDS,
			execute: onboardingCollectNeedsNode,
		},
	],
	edges: [
		// Welcome -> State Setter (always, to set onboardingStep)
		{
			from: FLOW_NODES.ONBOARDING_WELCOME,
			to: "onboarding-welcome-state-setter",
			condition: always(),
		},
		// State Setter -> Collect Name (when no name in data)
		{
			from: "onboarding-welcome-state-setter",
			to: FLOW_NODES.ONBOARDING_COLLECT_NAME,
			condition: (s: PausivaConversationState) => !s.data.fullName,
			priority: 1,
		},
		// State Setter -> Ask Needs (when name already exists)
		{
			from: "onboarding-welcome-state-setter",
			to: "onboarding-ask-needs",
			condition: (s: PausivaConversationState) => !!s.data.fullName,
			priority: 0,
		},

		// Collect Name -> Ask Needs (always)
		{
			from: FLOW_NODES.ONBOARDING_COLLECT_NAME,
			to: "onboarding-ask-needs",
			condition: always(),
		},

		// Ask Needs -> Collect Needs (always)
		{
			from: "onboarding-ask-needs",
			to: FLOW_NODES.ONBOARDING_COLLECT_NEEDS,
			condition: always(),
		},
	],
});
