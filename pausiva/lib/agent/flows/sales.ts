/**
 * Sales Flow
 * Handles membership plan offers and negotiations after pre-consulta
 */

import { always, defineFlow } from "whatsagent";
import type { NodeContext } from "whatsagent";
import type { PausivaConversationState } from "../../types/pausiva";
import { FLOW_NODES } from "../../types/pausiva";

/**
 * Offer plan node - presents the membership plan
 */
async function salesOfferPlanNode(
	state: PausivaConversationState,
	_context: NodeContext
): Promise<Partial<PausivaConversationState>> {
	// Mark that offer was sent
	return {
		data: {
			...state.data,
			packageOfferSent: true,
			packageStatus: "pending",
		},
	};
}

/**
 * Await response node - analyzes patient's response to offer
 * Renamed from salesHandleResponseNode for clarity
 */
async function salesAwaitResponseNode(
	state: PausivaConversationState,
	_context: NodeContext
): Promise<Partial<PausivaConversationState>> {
	const lastMessage = state.messages[state.messages.length - 1];
	const messageContent = lastMessage?.content?.toLowerCase() ?? "";

	// Acceptance keywords
	const acceptanceWords = [
		"sí",
		"si",
		"acepto",
		"ok",
		"está bien",
		"perfecto",
		"claro",
		"dale",
		"quiero",
		"me interesa",
	];

	// Rejection keywords
	const rejectionWords = [
		"no",
		"gracias",
		"ahora no",
		"más tarde",
		"no puedo",
		"caro",
		"pensarlo",
		"pensar",
	];

	// Negotiation keywords
	const negotiationWords = [
		"descuento",
		"precio",
		"costo",
		"barato",
		"económico",
		"cuota",
		"pago",
	];

	const hasAcceptance = acceptanceWords.some((word) =>
		messageContent.includes(word)
	);
	const hasRejection = rejectionWords.some((word) =>
		messageContent.includes(word)
	);
	const hasNegotiation = negotiationWords.some((word) =>
		messageContent.includes(word)
	);

	if (hasAcceptance && !hasRejection) {
		return {
			data: {
				...state.data,
				packageStatus: "accepted",
			},
		};
	} else if (hasNegotiation) {
		return {
			data: {
				...state.data,
				packageStatus: "negotiating",
				negotiationAttempts: (state.data.negotiationAttempts ?? 0) + 1,
			},
		};
	} else if (hasRejection) {
		return {
			data: {
				...state.data,
				packageStatus: "declined",
			},
		};
	}

	// Unclear response - stay pending
	return {
		data: {
			...state.data,
			packageStatus: "pending",
		},
	};
}

/**
 * Negotiate round node - presents counter-offer for current negotiation round
 * Renamed from salesNegotiateNode - handles one round of negotiation
 */
async function salesNegotiateRoundNode(
	state: PausivaConversationState,
	_context: NodeContext
): Promise<Partial<PausivaConversationState>> {
	// LLM will present counter-offer based on attempt count
	// No state changes needed - already incremented in salesAwaitResponseNode
	// This node primarily exists for LLM to generate negotiation response
	return {};
}

/**
 * Complete node - confirms membership activation
 */
async function salesCompleteNode(
	state: PausivaConversationState,
	_context: NodeContext
): Promise<Partial<PausivaConversationState>> {
	// The LLM will call createMembership tool
	// Activate daily followup
	return {
		data: {
			...state.data,
			dailyFollowupActive: true,
			hasActiveMembership: true,
		},
	};
}

/**
 * Sales flow definition
 *
 * Linear flow structure (no cycles):
 * SALES_OFFER_PLAN → SALES_AWAIT_RESPONSE → [SALES_COMPLETE | SALES_NEGOTIATE_ROUND]
 * SALES_NEGOTIATE_ROUND → SALES_AWAIT_RESPONSE (linear progression, not a cycle)
 */
export const salesFlow = defineFlow<PausivaConversationState>({
	id: "pausiva-sales",
	entry: FLOW_NODES.SALES_OFFER_PLAN,
	ends: [FLOW_NODES.SALES_COMPLETE, FLOW_NODES.SALES_AWAIT_RESPONSE],
	nodes: [
		{
			id: FLOW_NODES.SALES_OFFER_PLAN,
			execute: salesOfferPlanNode,
		},
		{
			id: FLOW_NODES.SALES_AWAIT_RESPONSE,
			execute: salesAwaitResponseNode,
		},
		{
			id: FLOW_NODES.SALES_NEGOTIATE_ROUND,
			execute: salesNegotiateRoundNode,
		},
		{
			id: FLOW_NODES.SALES_COMPLETE,
			execute: salesCompleteNode,
		},
	],
	edges: [
		// Offer Plan → Await Response (always)
		{
			from: FLOW_NODES.SALES_OFFER_PLAN,
			to: FLOW_NODES.SALES_AWAIT_RESPONSE,
			condition: always(),
		},

		// Await Response → Complete (when accepted)
		{
			from: FLOW_NODES.SALES_AWAIT_RESPONSE,
			to: FLOW_NODES.SALES_COMPLETE,
			condition: (s: PausivaConversationState) =>
				s.data.packageStatus === "accepted",
			priority: 4,
		},

		// Await Response → Negotiate Round (when negotiating AND attempts < 2)
		{
			from: FLOW_NODES.SALES_AWAIT_RESPONSE,
			to: FLOW_NODES.SALES_NEGOTIATE_ROUND,
			condition: (s: PausivaConversationState) =>
				s.data.packageStatus === "negotiating" &&
				(s.data.negotiationAttempts ?? 0) < 2,
			priority: 3,
		},

		// Negotiate Round → Await Response (linear progression)
		{
			from: FLOW_NODES.SALES_NEGOTIATE_ROUND,
			to: FLOW_NODES.SALES_AWAIT_RESPONSE,
			condition: always(),
		},

		// Can end at SALES_AWAIT_RESPONSE if declined, pending, or max attempts reached
	],
});
