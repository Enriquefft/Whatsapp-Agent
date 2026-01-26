/**
 * Pausiva Domain Types
 * Type definitions for the Pausiva WhatsApp bot
 */

import { z } from "zod";
import type { ConversationState } from "whatsagent";

// =============================================================================
// Onboarding States
// =============================================================================

export const OnboardingState = z.enum([
	"new",
	"collecting_info",
	"scheduling_appointment",
	"completed",
]);
export type OnboardingState = z.infer<typeof OnboardingState>;

// =============================================================================
// Package/Sales States
// =============================================================================

export const PackageStatus = z.enum([
	"pending",
	"accepted",
	"declined",
	"negotiating",
]);
export type PackageStatus = z.infer<typeof PackageStatus>;

// =============================================================================
// Symptom Types
// =============================================================================

export const SymptomType = z.enum([
	"bochornos", // Hot flashes
	"insomnio", // Insomnia
	"cansancio", // Fatigue
	"ansiedad", // Anxiety
	"dolores", // Pain
	"cambios_humor", // Mood changes
	"sequedad", // Vaginal dryness
	"otros", // Other
]);
export type SymptomType = z.infer<typeof SymptomType>;

export const RiskLevel = z.enum(["low", "medium", "high"]);
export type RiskLevel = z.infer<typeof RiskLevel>;

// =============================================================================
// Flow State Data
// =============================================================================

/**
 * Pausiva-specific conversation flow data
 * This extends the base ConversationState.data
 */
export const PausivaFlowDataSchema = z.object({
	// Patient identification
	patientId: z.string().optional(),
	fullName: z.string().optional(),
	phone: z.string().optional(),

	// Onboarding state
	onboardingState: OnboardingState.optional(),
	onboardingStep: z
		.enum([
			"welcome",
			"awaiting_name",
			"awaiting_needs",
			"offer_consultation",
			"awaiting_confirmation",
		])
		.optional(),
	initialNeeds: z.string().optional(),
	queuedSymptoms: z.array(z.string()).optional(),

	// Sales state
	packageOfferSent: z.boolean().optional(),
	packageStatus: PackageStatus.optional(),
	negotiationAttempts: z.number().optional(),
	hasActiveMembership: z.boolean().optional(),

	// Symptom tracking
	currentSymptoms: z.array(SymptomType).optional(),
	severityScore: z.number().min(0).max(100).optional(),
	riskLevel: RiskLevel.optional(),
	isUrgent: z.boolean().optional(),
	lastSymptomReport: z.string().optional(), // ISO datetime

	// Daily followup
	dailyFollowupActive: z.boolean().optional(),
	lastCheckinDate: z.string().optional(), // ISO date

	// Active flow tracking
	activeFlow: z
		.enum([
			"onboarding",
			"offer_consultation",
			"post_onboarding",
			"symptoms",
			"sales",
			"daily_followup",
			"general",
		])
		.optional(),
	flowEnteredAt: z.string().optional(), // ISO datetime

	// Appointment tracking
	pendingAppointmentId: z.string().optional(),
	lastAppointmentType: z.enum(["pre_consulta", "consulta"]).optional(),
	firstConsultationScheduled: z.boolean().optional(),

	// Intent classification (Phase 2: Intelligent Routing)
	detectedIntent: z.enum(["high_risk", "symptoms", "sales", "general"]).optional(),
	intentConfidence: z.number().min(0).max(1).optional(),
	intentSource: z.enum(["regex", "llm", "hybrid"]).optional(),
});

export type PausivaFlowData = z.infer<typeof PausivaFlowDataSchema>;

// =============================================================================
// Extended Conversation State
// =============================================================================

/**
 * Pausiva conversation state with typed data
 */
export interface PausivaConversationState
	extends Omit<ConversationState, "data"> {
	data: PausivaFlowData;
}

// =============================================================================
// Triage Result
// =============================================================================

export const TriageResultSchema = z.object({
	severityScore: z.number().min(0).max(100),
	riskLevel: RiskLevel,
	isUrgent: z.boolean(),
	detectedSymptoms: z.array(SymptomType),
	recommendations: z.array(z.string()),
	requiresConsultation: z.boolean(),
	emergencyGuidance: z.string().optional(),
});

export type TriageResult = z.infer<typeof TriageResultSchema>;

// =============================================================================
// Symptom Keywords Mapping
// =============================================================================

export const SYMPTOM_KEYWORDS: Record<SymptomType, string[]> = {
	bochornos: [
		"bochorno",
		"bochornos",
		"calor",
		"sofoco",
		"sofocos",
		"sudor",
		"sudores",
		"sudoración",
		"caliente",
	],
	insomnio: [
		"insomnio",
		"dormir",
		"sueño",
		"despertar",
		"despierta",
		"noche",
		"descansar",
		"descanso",
		"desvelo",
	],
	cansancio: [
		"cansancio",
		"cansada",
		"fatiga",
		"agotada",
		"agotamiento",
		"energía",
		"débil",
		"debilidad",
		"exhausta",
	],
	ansiedad: [
		"ansiedad",
		"ansiosa",
		"nervios",
		"nerviosa",
		"preocupación",
		"preocupada",
		"estrés",
		"estresada",
		"angustia",
	],
	dolores: [
		"dolor",
		"dolores",
		"duele",
		"molestia",
		"molestias",
		"articulaciones",
		"cabeza",
		"espalda",
		"muscular",
	],
	cambios_humor: [
		"humor",
		"ánimo",
		"irritable",
		"irritada",
		"lloro",
		"llorar",
		"triste",
		"tristeza",
		"enojada",
		"emociones",
	],
	sequedad: [
		"sequedad",
		"seca",
		"vaginal",
		"íntima",
		"intimidad",
		"relaciones",
		"lubricación",
	],
	otros: [],
};

// =============================================================================
// Symptom Recommendations
// =============================================================================

export const SYMPTOM_RECOMMENDATIONS: Record<SymptomType, string[]> = {
	bochornos: [
		"Mantén tu habitación bien ventilada",
		"Usa ropa de algodón y telas transpirables",
		"Evita el café, alcohol y comidas picantes",
		"Practica respiración profunda cuando sientas que viene un bochorno",
		"Considera tener un abanico a mano",
	],
	insomnio: [
		"Establece una rutina de sueño regular",
		"Evita pantallas 1 hora antes de dormir",
		"Un té de manzanilla puede ayudarte a relajar",
		"Mantén tu habitación oscura y fresca",
		"Practica técnicas de relajación antes de acostarte",
	],
	cansancio: [
		"Duerme entre 7-8 horas diarias",
		"Realiza caminatas cortas de 20-30 minutos",
		"Incluye alimentos ricos en hierro en tu dieta",
		"Mantente hidratada durante el día",
		"Evita comidas pesadas que te den sueño",
	],
	ansiedad: [
		"Practica respiración profunda (inhala 4 seg, mantén 4 seg, exhala 4 seg)",
		"El ejercicio regular ayuda a reducir la ansiedad",
		"Incluye alimentos ricos en magnesio: nueces, chocolate oscuro, espinacas",
		"Considera técnicas de meditación o mindfulness",
		"Habla con alguien de confianza sobre cómo te sientes",
	],
	dolores: [
		"Realiza ejercicios de bajo impacto como yoga o natación",
		"Mantente bien hidratada",
		"Incluye alimentos antiinflamatorios: pescado, verduras verdes, frutas",
		"Aplica compresas tibias en las zonas de dolor",
		"Estira suavemente tus músculos cada mañana",
	],
	cambios_humor: [
		"Es normal sentirse así - tus emociones son válidas",
		"El ejercicio libera endorfinas que mejoran el ánimo",
		"Mantén conexión con personas que te apoyan",
		"Descansa cuando lo necesites, sin culpa",
		"Considera escribir un diario de emociones",
	],
	sequedad: [
		"Usa lubricantes a base de agua",
		"Mantente bien hidratada durante el día",
		"Evita jabones perfumados en la zona íntima",
		"Consulta con tu médica sobre opciones de tratamiento",
		"La intimidad regular puede ayudar a mantener la salud vaginal",
	],
	otros: [
		"Cada cuerpo es diferente, escucha lo que el tuyo te dice",
		"Llevar un registro de tus síntomas puede ser muy útil",
		"No dudes en consultar con tu médica para síntomas persistentes",
	],
};

// =============================================================================
// High-Risk Keywords (require immediate attention)
// =============================================================================

export const HIGH_RISK_KEYWORDS = [
	"sangrado",
	"hemorragia",
	"desmayo",
	"desmayé",
	"pecho",
	"corazón",
	"respirar",
	"presión",
	"emergencia",
	"urgente",
	"grave",
	"hospital",
	"ambulancia",
	"suicidio",
	"morir",
	"muerte",
];

// =============================================================================
// Flow Node Names
// =============================================================================

export const FLOW_NODES = {
	// Graph entry/exit
	START: "START",
	END: "END",

	// Router
	ROUTER: "router",

	// Onboarding flow
	ONBOARDING_WELCOME: "onboarding_welcome",
	ONBOARDING_COLLECT_NAME: "onboarding_collect_name",
	ONBOARDING_COLLECT_NEEDS: "onboarding_collect_needs",
	ONBOARDING_OFFER_CONSULTATION: "onboarding_offer_consultation",
	ONBOARDING_CONFIRM_APPOINTMENT: "onboarding_confirm_appointment",

	// Offer consultation flow (separate from onboarding)
	GENERATE_OFFER: "generate_offer",

	// Post-onboarding flow
	POST_ONBOARDING_RESPONSE: "post_onboarding_response",

	// Symptoms flow
	SYMPTOMS_TRIAGE: "symptoms_triage",
	SYMPTOMS_HIGH_RISK: "symptoms_high_risk",
	SYMPTOMS_MEDIUM_RISK: "symptoms_medium_risk",
	SYMPTOMS_LOW_RISK: "symptoms_low_risk",
	SYMPTOMS_RECOMMENDATIONS: "symptoms_recommendations",

	// Sales flow
	SALES_OFFER_PLAN: "sales_offer_plan",
	SALES_AWAIT_RESPONSE: "sales_await_response",
	SALES_NEGOTIATE_ROUND: "sales_negotiate_round",
	SALES_COMPLETE: "sales_complete",

	// Daily followup flow
	DAILY_CHECKIN: "daily_checkin",
	DAILY_ANALYZE: "daily_analyze",
	DAILY_RESPOND: "daily_respond",

	// General conversation
	GENERAL_RESPONSE: "general_response",
} as const;

export type FlowNode = (typeof FLOW_NODES)[keyof typeof FLOW_NODES];
