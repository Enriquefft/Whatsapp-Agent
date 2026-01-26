/**
 * Post-Onboarding Flow
 * Handles general conversation after onboarding completes with full context maintenance
 */

import { defineFlow, createGenerateNode } from "whatsagent";
import type { PausivaConversationState } from "../../types/pausiva";
import { FLOW_NODES } from "../../types/pausiva";
import { getSystemPrompt } from "../prompts/system-prompt";

/**
 * Post-onboarding response node - maintains full context and personality
 */
const postOnboardingResponseNode = createGenerateNode<PausivaConversationState>({
	id: FLOW_NODES.POST_ONBOARDING_RESPONSE,
	name: "post-onboarding-response",
	systemPrompt: (state) => {
		const name = state.data.fullName ?? "querida";
		const initialNeeds = state.data.initialNeeds ?? "tus necesidades";
		const queuedSymptoms = state.data.queuedSymptoms ?? [];
		const hasQueuedSymptoms = queuedSymptoms.length > 0;

		// Use the full base system prompt
		const basePrompt = getSystemPrompt();

		return `${basePrompt}

=== CURRENT PATIENT CONTEXT ===
- Patient name: ${name}
- Initial needs: ${initialNeeds}
- Onboarding status: ${state.data.onboardingState ?? "unknown"}
- Has active membership: ${state.data.hasActiveMembership ? "yes" : "no"}
- Queued symptoms: ${hasQueuedSymptoms ? queuedSymptoms.join(", ") : "none"}
${state.data.firstConsultationScheduled ? "- Pre-consulta scheduled: yes" : ""}

=== AVAILABLE TOOLS ===
You have access to these tools - USE THEM when appropriate:

- **analyze_symptoms**: Analyze symptoms and provide risk assessment
  Use when: Patient mentions symptoms or health concerns

- **schedule_appointment**: Schedule appointments (pre-consulta or consulta)
  Use when: Patient wants to book an appointment

- **get_patient_info**: Retrieve detailed patient information
  Use when: You need more context about the patient

- **update_patient_info**: Update patient records
  Use when: Patient provides new information to store

- **get_membership_status**: Check membership and plan details
  Use when: Questions about subscription or benefits

=== YOUR TASK ===
Respond to the patient's message while:
1. **Maintaining personalization**: Always use ${name}'s name naturally
2. **Remembering context**: Reference their initial needs (${initialNeeds}) when relevant
3. **Processing queued items**: ${hasQueuedSymptoms ? `You have ${queuedSymptoms.length} queued symptom(s) - offer to address them if the current message is related` : "No queued symptoms"}
4. **Being proactive**: Suggest actionable next steps (tools, appointments, self-care)
5. **Calling tools**: Don't just describe what you can do - actually call the appropriate tools

Keep responses warm, concise, and action-oriented.

Respond in Spanish.`;
	},
	maxTokens: 600,
	temperature: 0.7,
	timeout: 25000,
});

/**
 * Post-onboarding flow definition
 */
export const postOnboardingFlow = defineFlow<PausivaConversationState>({
	id: "pausiva-post-onboarding",
	entry: FLOW_NODES.POST_ONBOARDING_RESPONSE,
	ends: [FLOW_NODES.POST_ONBOARDING_RESPONSE],
	nodes: [postOnboardingResponseNode],
	edges: [],
});
