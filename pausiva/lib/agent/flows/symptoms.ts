/**
 * Symptoms Flow
 * Handles symptom reporting, triage, and recommendations
 */

import { always, defineFlow } from "whatsagent";
import type { NodeContext } from "whatsagent";
import type { PausivaConversationState } from "../../types/pausiva";
import { FLOW_NODES } from "../../types/pausiva";

/**
 * Triage node - analyzes symptoms and determines risk level
 * The actual triage logic is in the analyzeSymptoms tool
 */
async function symptomsTriageNode(
	state: PausivaConversationState,
	_context: NodeContext
): Promise<Partial<PausivaConversationState>> {
	// The LLM will call the analyzeSymptoms tool
	// This node just tracks that we're in symptoms flow
	return {
		data: {
			...state.data,
			lastSymptomReport: new Date().toISOString(),
		},
	};
}

/**
 * High risk node - handles high-risk symptoms
 */
async function symptomsHighRiskNode(
	state: PausivaConversationState,
	_context: NodeContext
): Promise<Partial<PausivaConversationState>> {
	// Emergency guidance is provided by LLM
	// Mark as urgent in state
	return {
		data: {
			...state.data,
			isUrgent: true,
			riskLevel: "high",
		},
	};
}

/**
 * Medium risk node - handles medium-risk symptoms
 */
async function symptomsMediumRiskNode(
	state: PausivaConversationState,
	_context: NodeContext
): Promise<Partial<PausivaConversationState>> {
	return {
		data: {
			...state.data,
			riskLevel: "medium",
		},
	};
}

/**
 * Low risk node - handles low-risk symptoms
 */
async function symptomsLowRiskNode(
	state: PausivaConversationState,
	_context: NodeContext
): Promise<Partial<PausivaConversationState>> {
	return {
		data: {
			...state.data,
			riskLevel: "low",
		},
	};
}

/**
 * Recommendations node - provides self-care recommendations
 */
async function symptomsRecommendationsNode(
	state: PausivaConversationState,
	_context: NodeContext
): Promise<Partial<PausivaConversationState>> {
	// Recommendations are provided by LLM based on analyzeSymptoms tool output
	return {};
}

/**
 * Symptoms flow definition
 */
export const symptomsFlow = defineFlow<PausivaConversationState>({
	id: "pausiva-symptoms",
	entry: FLOW_NODES.SYMPTOMS_TRIAGE,
	ends: [
		FLOW_NODES.SYMPTOMS_HIGH_RISK,
		FLOW_NODES.SYMPTOMS_RECOMMENDATIONS,
	],
	nodes: [
		{
			id: FLOW_NODES.SYMPTOMS_TRIAGE,
			execute: symptomsTriageNode,
		},
		{
			id: FLOW_NODES.SYMPTOMS_HIGH_RISK,
			execute: symptomsHighRiskNode,
		},
		{
			id: FLOW_NODES.SYMPTOMS_MEDIUM_RISK,
			execute: symptomsMediumRiskNode,
		},
		{
			id: FLOW_NODES.SYMPTOMS_LOW_RISK,
			execute: symptomsLowRiskNode,
		},
		{
			id: FLOW_NODES.SYMPTOMS_RECOMMENDATIONS,
			execute: symptomsRecommendationsNode,
		},
	],
	edges: [
		// Triage -> High Risk (when risk level is high)
		{
			from: FLOW_NODES.SYMPTOMS_TRIAGE,
			to: FLOW_NODES.SYMPTOMS_HIGH_RISK,
			condition: (s: PausivaConversationState) =>
				s.data.riskLevel === "high" || s.data.isUrgent === true,
			priority: 3,
		},
		// Triage -> Medium Risk
		{
			from: FLOW_NODES.SYMPTOMS_TRIAGE,
			to: FLOW_NODES.SYMPTOMS_MEDIUM_RISK,
			condition: (s: PausivaConversationState) => s.data.riskLevel === "medium",
			priority: 2,
		},
		// Triage -> Low Risk
		{
			from: FLOW_NODES.SYMPTOMS_TRIAGE,
			to: FLOW_NODES.SYMPTOMS_LOW_RISK,
			condition: (s: PausivaConversationState) => s.data.riskLevel === "low",
			priority: 1,
		},
		// Default: treat as low risk
		{
			from: FLOW_NODES.SYMPTOMS_TRIAGE,
			to: FLOW_NODES.SYMPTOMS_LOW_RISK,
			condition: always(),
			priority: 0,
		},

		// Medium/Low Risk -> Recommendations
		{
			from: FLOW_NODES.SYMPTOMS_MEDIUM_RISK,
			to: FLOW_NODES.SYMPTOMS_RECOMMENDATIONS,
			condition: always(),
		},
		{
			from: FLOW_NODES.SYMPTOMS_LOW_RISK,
			to: FLOW_NODES.SYMPTOMS_RECOMMENDATIONS,
			condition: always(),
		},
	],
});
