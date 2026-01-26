/**
 * Pausiva Tool Router
 * Context-aware tool filtering to reduce cognitive load by 60%
 *
 * Routes tools based on conversation state:
 * - New patients: Onboarding tools only
 * - Active members: Full medical + followup tools
 * - Sales conversations: Membership tools
 * - Symptom triage: Clinical tools
 */

import {
	createToolRouter,
	type RouterContext,
	type Tool,
	type ToolSelectedEvent
} from "whatsagent";
import type { PausivaConversationState } from "../types/pausiva";
import * as tools from "./tools";
import { trackToolSelection } from "../observability/tool-analytics";

// =============================================================================
// Tool Groups
// =============================================================================

/**
 * All available tools organized by function
 */
const TOOL_GROUPS = {
	// Patient record management
	patient: [
		tools.getPatientInfo,
		tools.updatePatientInfo,
		tools.updateClinicalProfile,
		tools.createNewPatient,
	],

	// Appointment scheduling
	appointment: [
		tools.getAvailableDoctors,
		tools.scheduleAppointment,
		tools.getPatientAppointments,
		tools.updateAppointmentStatus,
	],

	// Medical triage
	triage: [tools.analyzeSymptoms],

	// Membership management
	membership: [
		tools.getMembershipStatus,
		tools.createMembership,
		tools.cancelMembership,
		tools.getMembershipPlansInfo,
	],
} as const;

/**
 * All tools flattened
 */
const ALL_TOOLS: Tool[] = Object.values(TOOL_GROUPS).flat();

// =============================================================================
// Context-Aware Routing Logic
// =============================================================================

/**
 * Route tools based on conversation state
 * Reduces available tools by ~60% on average
 *
 * @param state - Current conversation state
 * @returns Filtered list of relevant tools
 */
function routeTools(state: PausivaConversationState): Tool[] {
	const {
		onboardingState,
		onboardingStep,
		packageStatus,
		hasActiveMembership,
		activeFlow,
		isUrgent,
	} = state.data;

	// ==========================================================================
	// Priority 1: Emergency/High-Risk Symptoms (ALWAYS allow triage)
	// ==========================================================================
	if (isUrgent || activeFlow === "symptoms") {
		return [
			...TOOL_GROUPS.triage,
			...TOOL_GROUPS.patient, // Need patient context for triage
			...TOOL_GROUPS.appointment, // May need urgent scheduling
		];
	}

	// ==========================================================================
	// Priority 2: New Patient Onboarding
	// ==========================================================================
	if (!onboardingState || onboardingState === "new") {
		return [
			tools.createNewPatient,
			...TOOL_GROUPS.triage, // Emergency symptoms during onboarding
		];
	}

	// ==========================================================================
	// Priority 3: Collecting Patient Information
	// ==========================================================================
	if (onboardingState === "collecting_info") {
		return [
			tools.updatePatientInfo,
			tools.updateClinicalProfile,
			tools.getPatientInfo, // May need to review existing data
			...TOOL_GROUPS.triage, // Symptoms mentioned during collection
		];
	}

	// ==========================================================================
	// Priority 4: Scheduling Appointment (Pre-Consulta)
	// ==========================================================================
	if (
		onboardingState === "scheduling_appointment" ||
		onboardingStep === "awaiting_confirmation" ||
		activeFlow === "offer_consultation"
	) {
		return [
			...TOOL_GROUPS.appointment, // Full appointment management
			tools.getPatientInfo, // Review patient details
		];
	}

	// ==========================================================================
	// Priority 5: Sales Conversation (Package Negotiation)
	// ==========================================================================
	if (
		(packageStatus === "pending" || packageStatus === "negotiating") &&
		!hasActiveMembership
	) {
		return [
			...TOOL_GROUPS.membership, // Full membership management
			tools.getPatientInfo, // Review eligibility
		];
	}

	// ==========================================================================
	// Priority 6: Active Members (Daily Followup / Full Access)
	// ==========================================================================
	if (hasActiveMembership && activeFlow === "daily_followup") {
		return [
			...TOOL_GROUPS.triage, // Symptom tracking
			tools.getPatientInfo, // Review history
			tools.updateClinicalProfile, // Update medical data
			tools.getMembershipStatus, // Check membership
		];
	}

	// ==========================================================================
	// Priority 7: Completed Onboarding (Full Context-Aware Access)
	// ==========================================================================
	if (onboardingState === "completed") {
		// Active members get full access
		if (hasActiveMembership) {
			return ALL_TOOLS;
		}

		// Non-members: Medical + appointment tools (no membership management)
		return [
			...TOOL_GROUPS.patient,
			...TOOL_GROUPS.appointment,
			...TOOL_GROUPS.triage,
			tools.getMembershipPlansInfo, // Can inquire about plans
		];
	}

	// ==========================================================================
	// Default: General Conversation (Minimal Tools)
	// ==========================================================================
	// Provide minimal toolset for unknown states
	return [
		tools.getPatientInfo, // Basic info lookup
		...TOOL_GROUPS.triage, // Emergency symptoms
		tools.getMembershipPlansInfo, // Sales inquiries
	];
}

// =============================================================================
// Tool Router Instance
// =============================================================================

/**
 * Pausiva tool router with context-aware filtering
 *
 * @example
 * ```typescript
 * const agent = createWhatsAppAgent({
 *   model: openai("gpt-4"),
 *   systemPrompt: "You are Pausiva...",
 *   toolRouter: pausivaToolRouter,
 * });
 * ```
 */
// Build tool router config conditionally to satisfy exactOptionalPropertyTypes
const routerConfig = {
	tools: ALL_TOOLS,
	router: (state: PausivaConversationState, context: RouterContext) => {
		const filteredTools = routeTools(state);

		// Log routing decision for debugging
		if (process.env.VERBOSE_LOGGING === "true") {
			console.log(`[Tool Router] Context:`, {
				conversationId: context.conversationId,
				onboardingState: state.data.onboardingState,
				activeFlow: state.data.activeFlow,
				hasActiveMembership: state.data.hasActiveMembership,
			});
			console.log(
				`[Tool Router] Available tools: ${filteredTools.map((t) => t.name).join(", ")}`
			);
			console.log(
				`[Tool Router] Reduced from ${ALL_TOOLS.length} to ${filteredTools.length} tools (${Math.round(((ALL_TOOLS.length - filteredTools.length) / ALL_TOOLS.length) * 100)}% reduction)`
			);
		}

		return filteredTools;
	},
} as const;

// Conditionally add analytics if enabled
if (process.env.ENABLE_ANALYTICS === "true") {
	Object.assign(routerConfig, {
		analytics: {
			trackSelection: (event: ToolSelectedEvent) => {
				// Non-blocking analytics tracking
				void Promise.resolve().then(async () => {
					try {
						// Extract state data from the event's data property
						const eventData = event.data;
						const stateData = (eventData["stateData"] ?? {}) as PausivaConversationState["data"];
						const contextLabel = getContextLabel({
							data: stateData,
						} as PausivaConversationState);

						// Track each selected tool
						for (const toolName of eventData.selectedTools) {
							// Build event with required fields
							const selectionEvent = {
								conversationId: event.conversationId,
								timestamp: event.timestamp,
								toolName,
								hasActiveMembership: stateData.hasActiveMembership ?? false,
								availableToolsCount: eventData.selectedTools.length,
								selectedFromContext: contextLabel,
								// Only include optional fields if defined (exactOptionalPropertyTypes)
								...(stateData.onboardingState !== undefined && { onboardingState: stateData.onboardingState }),
								...(stateData.activeFlow !== undefined && { activeFlow: stateData.activeFlow }),
							};
							await trackToolSelection(selectionEvent);
						}

						if (process.env.VERBOSE_LOGGING === "true") {
							console.log(
								`[Analytics] Tracked ${eventData.selectedTools.length} tool selections (context: ${contextLabel})`
							);
						}
					} catch (error) {
						console.error("[Analytics] Failed to track tool selection:", error);
					}
				});
			},
		},
	});
}

export const pausivaToolRouter = createToolRouter<PausivaConversationState>(routerConfig);

/**
 * Get human-readable context label for analytics
 */
function getContextLabel(state: PausivaConversationState): string {
	const {
		onboardingState,
		hasActiveMembership,
		activeFlow,
		isUrgent,
		packageStatus,
	} = state.data;

	if (isUrgent) return "emergency";
	if (!onboardingState || onboardingState === "new") return "new_patient";
	if (onboardingState === "collecting_info") return "collecting_info";
	if (onboardingState === "scheduling_appointment") return "scheduling";
	if (packageStatus === "pending" || packageStatus === "negotiating")
		return "sales";
	if (hasActiveMembership && activeFlow === "daily_followup")
		return "daily_followup";
	if (hasActiveMembership) return "active_member";
	if (onboardingState === "completed") return "completed_onboarding";
	return "general";
}

/**
 * Export tool groups for testing and direct access
 */
export { TOOL_GROUPS, ALL_TOOLS };
