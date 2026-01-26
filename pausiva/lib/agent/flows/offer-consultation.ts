/**
 * Offer Consultation Flow
 * Generates personalized pre-consulta offer with Taycal booking link
 */

import { always, defineFlow, createGenerateNode } from "whatsagent";
import type { PausivaConversationState } from "../../types/pausiva";
import { FLOW_NODES } from "../../types/pausiva";

/**
 * Generate offer node - creates personalized pre-consulta offer with tool calling
 */
const generateOfferNode = createGenerateNode<PausivaConversationState>({
	id: FLOW_NODES.GENERATE_OFFER,
	name: "generate-offer",
	systemPrompt: (state) => {
		const name = state.data.fullName ?? "querida";
		const needs = state.data.initialNeeds ?? "tus necesidades";

		return `You are Pausiva, offering a free pre-consulta to ${name}.

PATIENT CONTEXT:
- Name: ${name}
- Initial needs mentioned: ${needs}

YOUR TASK:
1. **Acknowledge their needs empathetically** - Show you understand what they shared
2. **Explain pre-consulta benefits**:
   - 15-20 minutos
   - Completamente GRATIS
   - Videollamada con especialista en menopausia
   - Evaluación personalizada de sus síntomas
   - Plan de acción inicial
3. **Call the schedule_appointment tool** to generate the Taycal booking link
4. **Share the link enthusiastically** and guide them to book

AVAILABLE TOOLS:
- **schedule_appointment**: REQUIRED - Call this to generate the Taycal booking link
  Parameters: { patientName: string, symptoms: string }
  Example: schedule_appointment({ patientName: "${name}", symptoms: "${needs}" })

CRITICAL: You MUST call the schedule_appointment tool. Do not just describe the service or say you'll send a link. Actually call the tool to get the real Taycal link, then share it with the patient.

Keep your response warm, encouraging, and action-oriented (2-3 short paragraphs max).

Respond in Spanish.`;
	},
	maxTokens: 500,
	temperature: 0.7,
	timeout: 25000,
});

/**
 * Offer consultation flow definition
 */
export const offerConsultationFlow = defineFlow<PausivaConversationState>({
	id: "pausiva-offer-consultation",
	entry: FLOW_NODES.GENERATE_OFFER,
	ends: [FLOW_NODES.GENERATE_OFFER],
	nodes: [generateOfferNode],
	edges: [],
});
