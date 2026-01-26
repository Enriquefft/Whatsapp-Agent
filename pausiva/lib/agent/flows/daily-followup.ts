/**
 * Daily Followup Flow
 * Handles daily check-ins with active members
 */

import { always, defineFlow } from "whatsagent";
import type { NodeContext } from "whatsagent";
import type { PausivaConversationState } from "../../types/pausiva";
import { FLOW_NODES } from "../../types/pausiva";

/**
 * Daily checkin node - initiates daily followup conversation
 */
async function dailyCheckinNode(
	state: PausivaConversationState,
	_context: NodeContext
): Promise<Partial<PausivaConversationState>> {
	// Update last checkin date
	const today = new Date().toISOString().split("T")[0];

	return {
		data: {
			...state.data,
			lastCheckinDate: today,
		},
	};
}

/**
 * Analyze response node - analyzes how patient is feeling
 */
async function dailyAnalyzeNode(
	state: PausivaConversationState,
	_context: NodeContext
): Promise<Partial<PausivaConversationState>> {
	const lastMessage = state.messages[state.messages.length - 1];
	const messageContent = lastMessage?.content?.toLowerCase() ?? "";

	// Sentiment analysis (simple keyword-based)
	const positiveWords = [
		"bien",
		"mejor",
		"genial",
		"perfecto",
		"excelente",
		"feliz",
		"tranquila",
		"relajada",
	];

	const negativeWords = [
		"mal",
		"peor",
		"terrible",
		"horrible",
		"cansada",
		"triste",
		"ansiosa",
		"dolor",
	];

	const hasPositive = positiveWords.some((word) => messageContent.includes(word));
	const hasNegative = negativeWords.some((word) => messageContent.includes(word));

	// Determine if symptoms mentioned (trigger symptoms flow)
	const symptomKeywords = [
		"bochorno",
		"calor",
		"insomnio",
		"dormir",
		"cansancio",
		"ansiedad",
		"dolor",
	];

	const hasSymptoms = symptomKeywords.some((keyword) =>
		messageContent.includes(keyword)
	);

	if (hasSymptoms) {
		return {
			data: {
				...state.data,
				activeFlow: "symptoms", // Will route to symptoms flow
			},
		};
	}

	return {};
}

/**
 * Daily respond node - provides encouragement and recommendations
 */
async function dailyRespondNode(
	state: PausivaConversationState,
	_context: NodeContext
): Promise<Partial<PausivaConversationState>> {
	// Response is handled by LLM based on sentiment
	return {};
}

/**
 * Daily followup flow definition
 */
export const dailyFollowupFlow = defineFlow<PausivaConversationState>({
	id: "pausiva-daily-followup",
	entry: FLOW_NODES.DAILY_CHECKIN,
	ends: [FLOW_NODES.DAILY_RESPOND],
	nodes: [
		{
			id: FLOW_NODES.DAILY_CHECKIN,
			execute: dailyCheckinNode,
		},
		{
			id: FLOW_NODES.DAILY_ANALYZE,
			execute: dailyAnalyzeNode,
		},
		{
			id: FLOW_NODES.DAILY_RESPOND,
			execute: dailyRespondNode,
		},
	],
	edges: [
		// Checkin -> Analyze (always)
		{
			from: FLOW_NODES.DAILY_CHECKIN,
			to: FLOW_NODES.DAILY_ANALYZE,
			condition: always(),
		},

		// Analyze -> Respond (default)
		{
			from: FLOW_NODES.DAILY_ANALYZE,
			to: FLOW_NODES.DAILY_RESPOND,
			condition: always(),
			priority: 0,
		},
	],
});
