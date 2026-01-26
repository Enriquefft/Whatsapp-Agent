/**
 * Symptom Triage Tool
 * Analyzes patient messages for symptoms and determines risk level
 * Now uses YAML-based configuration instead of hardcoded keywords
 */

import { z } from "zod";
import { defineTool } from "whatsagent";
import type { SymptomType, RiskLevel } from "../../types/pausiva";
import {
	getHighRiskKeywords,
	getSymptomKeywords,
	getSymptomRecommendations,
	getSeverityThresholds,
} from "../../config/loader";

// =============================================================================
// Analyze Symptoms
// =============================================================================

export const analyzeSymptoms = defineTool({
	name: "analyze_symptoms",
	description:
		"Analyze a patient's message to detect menopause symptoms, assess risk level, and provide recommendations. Use this when a patient describes how they're feeling or mentions symptoms.",
	parameters: z.object({
		message: z
			.string()
			.describe("The patient's message describing their symptoms"),
	}),
	execute: async ({ message }, _context) => {
		const lowerMessage = message.toLowerCase();

		// Load config-based keywords and thresholds
		const highRiskKeywords = getHighRiskKeywords();
		const symptomKeywords = getSymptomKeywords();
		const symptomRecommendations = getSymptomRecommendations();
		const thresholds = getSeverityThresholds();

		// Check for high-risk keywords first
		const hasHighRiskKeywords = highRiskKeywords.some((keyword) =>
			lowerMessage.includes(keyword.toLowerCase())
		);

		// Detect symptoms from config-driven keywords
		const detectedSymptoms: string[] = [];
		for (const [symptom, keywords] of Object.entries(symptomKeywords)) {
			const hasSymptom = keywords.some((keyword) =>
				lowerMessage.includes(keyword.toLowerCase())
			);
			if (hasSymptom && symptom !== "otros") {
				detectedSymptoms.push(symptom);
			}
		}

		// If no specific symptoms detected, mark as "otros"
		if (detectedSymptoms.length === 0) {
			detectedSymptoms.push("otros");
		}

		// Calculate severity score (0-100)
		let severityScore = 0;

		if (hasHighRiskKeywords) {
			severityScore = 95; // Very high
		} else {
			// Base score on number and type of symptoms
			// Weight different symptoms (can be moved to config in future)
			const weights: Record<string, number> = {
				fiebre: 15,
				dolor: 16,
				respiratorio: 18,
				digestivo: 14,
				piel: 12,
				neurologico: 20,
				muscular: 12,
				infeccion: 18,
				otros: 10,
			};

			for (const symptom of detectedSymptoms) {
				severityScore += weights[symptom] ?? 10;
			}

			// Cap at 90 for non-emergency
			severityScore = Math.min(90, severityScore);

			// Check for intensity words
			const intensityWords = [
				"muy",
				"mucho",
				"bastante",
				"extremo",
				"terrible",
				"insoportable",
				"horrible",
				"fuerte",
			];
			const hasIntensity = intensityWords.some((word) =>
				lowerMessage.includes(word)
			);
			if (hasIntensity) {
				severityScore += 10;
			}

			// Check for frequency words
			const frequencyWords = [
				"siempre",
				"constantemente",
				"todos los días",
				"cada día",
				"frecuente",
			];
			const hasFrequency = frequencyWords.some((word) =>
				lowerMessage.includes(word)
			);
			if (hasFrequency) {
				severityScore += 5;
			}
		}

		// Determine risk level using config thresholds
		let riskLevel: RiskLevel;
		let isUrgent = false;
		let emergencyGuidance: string | undefined;

		if (hasHighRiskKeywords || severityScore >= thresholds.high) {
			riskLevel = "high";
			isUrgent = true;
			emergencyGuidance =
				"🚨 Lo que me describes suena importante. Te recomiendo buscar atención médica pronto para que puedan evaluarte adecuadamente. Si es muy urgente o el síntoma es grave, acude a emergencias.";
		} else if (severityScore >= thresholds.medium) {
			riskLevel = "medium";
		} else {
			riskLevel = "low";
		}

		// Get recommendations from config
		const recommendations: string[] = [];
		for (const symptom of detectedSymptoms) {
			const symptomRecs = symptomRecommendations[symptom];
			if (symptomRecs) {
				// Add up to 3 recommendations per symptom
				recommendations.push(...symptomRecs.slice(0, 3));
			}
		}

		// Deduplicate and limit to 5 recommendations
		const uniqueRecs = [...new Set(recommendations)].slice(0, 5);

		// Determine if requires consultation
		const requiresConsultation =
			riskLevel === "high" ||
			(riskLevel === "medium" && detectedSymptoms.length >= 3);

		return {
			success: true,
			severityScore: Math.round(severityScore),
			riskLevel,
			isUrgent,
			detectedSymptoms: detectedSymptoms as SymptomType[],
			recommendations: uniqueRecs,
			requiresConsultation,
			emergencyGuidance,
			summary: `${detectedSymptoms.length} síntoma${detectedSymptoms.length !== 1 ? "s" : ""} detectado${detectedSymptoms.length !== 1 ? "s" : ""} - Riesgo ${riskLevel === "high" ? "alto" : riskLevel === "medium" ? "medio" : "bajo"}`,
		};
	},
});
