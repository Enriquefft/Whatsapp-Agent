/**
 * Pausiva System Prompt
 * Loads the AI persona from YAML configuration
 */

import { getSystemPrompt as getConfigSystemPrompt } from "../../config/loader";

/**
 * Get base system prompt from configuration
 * This replaces the hardcoded PAUSIVA_SYSTEM_PROMPT
 */
export function getPausivaBasePrompt(): string {
	try {
		return getConfigSystemPrompt();
	} catch (error) {
		// Fallback to minimal prompt if config loading fails
		console.error("Failed to load system prompt from config:", error);
		return "Eres Pausiva, un asistente virtual médico de triaje. Habla en español de manera cálida y profesional.";
	}
}

/**
 * Get system prompt with optional patient context
 * Now uses YAML-based configuration
 */
export function getSystemPrompt(patientContext?: {
	name?: string;
	onboardingState?: string;
	hasActiveMembership?: boolean;
	lastSymptoms?: string[];
}): string {
	// Load base prompt from config
	let prompt = getPausivaBasePrompt();

	if (patientContext) {
		prompt += "\n\n## CONTEXTO DE LA PACIENTE ACTUAL\n";

		if (patientContext.name) {
			prompt += `- Nombre: ${patientContext.name}\n`;
		}

		if (patientContext.onboardingState) {
			const stateDescriptions: Record<string, string> = {
				new: "Paciente nueva, aún no ha completado onboarding",
				collecting_info: "En proceso de conocerla",
				scheduling_appointment: "Pendiente agendar pre-consulta",
				completed: "Onboarding completado",
			};
			prompt += `- Estado: ${stateDescriptions[patientContext.onboardingState] ?? patientContext.onboardingState}\n`;
		}

		if (patientContext.hasActiveMembership !== undefined) {
			prompt += patientContext.hasActiveMembership
				? "- Tiene membresía activa - hacer seguimiento diario\n"
				: "- Sin membresía activa\n";
		}

		if (patientContext.lastSymptoms && patientContext.lastSymptoms.length > 0) {
			prompt += `- Síntomas recientes: ${patientContext.lastSymptoms.join(", ")}\n`;
		}
	}

	return prompt;
}
