/**
 * Tool Router
 * Provides context-aware tool selection for intelligent agent behavior
 */

import type { ConversationState } from "../types/state.js";
import type { Tool } from "../types/tool.js";

// =============================================================================
// Tool Router Types
// =============================================================================

/**
 * Context provided to router function for tool selection
 */
export interface RouterContext {
	/** Conversation ID */
	conversationId: string;
	/** User ID */
	userId: string;
	/** Optional tenant ID for multi-tenancy */
	tenantId?: string;
	/** Communication channel */
	channel: "text" | "voice";
	/** Additional metadata */
	metadata?: Record<string, unknown>;
}

/**
 * Analytics interface for tracking tool selection
 */
export interface ToolAnalytics {
	/** Track when tools are selected */
	trackSelection(event: ToolSelectionEvent): void | Promise<void>;
}

/**
 * Tool selection event for analytics
 */
export interface ToolSelectionEvent {
	/** Conversation ID */
	conversationId: string;
	/** Timestamp of selection */
	timestamp: string;
	/** All available tools before filtering */
	allTools: string[];
	/** Tools selected by router */
	selectedTools: string[];
	/** Current state data snapshot */
	stateData: Record<string, unknown>;
	/** Router context */
	context: RouterContext;
}

/**
 * Tool router configuration
 */
export interface ToolRouterConfig<S extends ConversationState = ConversationState> {
	/** All available tools */
	tools: Tool[];
	/** Router function that filters tools based on state and context */
	router: (state: S, context: RouterContext) => Tool[];
	/** Optional analytics tracker */
	analytics?: ToolAnalytics;
}

/**
 * Tool router instance
 */
export interface ToolRouter<S extends ConversationState = ConversationState> {
	/** Get filtered tools for current state and context */
	getTools(state: S, context: RouterContext): Promise<Tool[]>;
	/** Get all available tools (unfiltered) */
	getAllTools(): Tool[];
	/** Get analytics tracker if configured */
	getAnalytics(): ToolAnalytics | undefined;
}

// =============================================================================
// Tool Router Implementation
// =============================================================================

class ToolRouterImpl<S extends ConversationState> implements ToolRouter<S> {
	constructor(private config: ToolRouterConfig<S>) {
		// Validate tools are unique by name
		const names = new Set<string>();
		for (const tool of config.tools) {
			if (names.has(tool.name)) {
				throw new Error(
					`Duplicate tool name "${tool.name}" in tool router configuration`
				);
			}
			names.add(tool.name);
		}
	}

	async getTools(state: S, context: RouterContext): Promise<Tool[]> {
		// Apply router function to filter tools
		const selectedTools = this.config.router(state, context);

		// Track selection if analytics configured
		if (this.config.analytics) {
			const event: ToolSelectionEvent = {
				conversationId: context.conversationId,
				timestamp: new Date().toISOString(),
				allTools: this.config.tools.map((t) => t.name),
				selectedTools: selectedTools.map((t) => t.name),
				stateData: { ...state.data },
				context,
			};

			// Don't await to avoid blocking tool execution
			void Promise.resolve(this.config.analytics.trackSelection(event));
		}

		return selectedTools;
	}

	getAllTools(): Tool[] {
		return [...this.config.tools];
	}

	getAnalytics(): ToolAnalytics | undefined {
		return this.config.analytics;
	}
}

// =============================================================================
// Factory Function
// =============================================================================

/**
 * Create a tool router with context-aware filtering
 *
 * @param config - Router configuration
 * @returns Tool router instance
 *
 * @example
 * ```typescript
 * import { createToolRouter } from "whatsagent";
 *
 * const router = createToolRouter({
 *   tools: [getPatientInfo, analyzeSymptoms, scheduleAppointment],
 *   router: (state, context) => {
 *     const available = [getPatientInfo]; // Always available
 *
 *     // Add symptom analysis only in symptoms flow
 *     if (state.data.activeFlow === 'symptoms') {
 *       available.push(analyzeSymptoms);
 *     }
 *
 *     // Add scheduling only when ready
 *     if (state.data.onboardingState === 'scheduling') {
 *       available.push(scheduleAppointment);
 *     }
 *
 *     return available;
 *   },
 *   analytics: analyticsTracker, // Optional
 * });
 *
 * // In node execution
 * const tools = await router.getTools(state, context);
 * // Returns filtered tools based on current state
 * ```
 */
export function createToolRouter<S extends ConversationState = ConversationState>(
	config: ToolRouterConfig<S>
): ToolRouter<S> {
	return new ToolRouterImpl(config);
}
