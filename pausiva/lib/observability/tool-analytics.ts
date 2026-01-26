/**
 * Tool Routing Analytics
 * Tracks tool selection and routing decisions for optimization
 */

import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { routingAnalytics } from "../db/schema";

/**
 * Tool selection event data
 */
export interface ToolSelectionEvent {
	conversationId: string;
	timestamp: string;
	toolName: string;
	onboardingState?: string;
	activeFlow?: string;
	hasActiveMembership: boolean;
	availableToolsCount: number;
	selectedFromContext: string; // e.g., "new_patient", "active_member"
}

/**
 * Track tool selection for analytics
 *
 * @param event - Tool selection event
 */
export async function trackToolSelection(
	event: ToolSelectionEvent
): Promise<void> {
	try {
		await db.insert(routingAnalytics).values({
			conversationId: event.conversationId,
			eventType: "tool_selected",
			timestamp: event.timestamp,
			data: {
				toolName: event.toolName,
				onboardingState: event.onboardingState,
				activeFlow: event.activeFlow,
				hasActiveMembership: event.hasActiveMembership,
				availableToolsCount: event.availableToolsCount,
				selectedFromContext: event.selectedFromContext,
			},
		});
	} catch (error) {
		// Non-blocking: Log but don't throw
		console.error("[Analytics] Failed to track tool selection:", error);
	}
}

/**
 * Get tool selection statistics
 *
 * @param options - Query options
 * @returns Tool usage statistics
 */
export async function getToolSelectionStats(options?: {
	conversationId?: string;
	fromDate?: string;
	toDate?: string;
	limit?: number;
}): Promise<
	Array<{
		toolName: string;
		count: number;
		contexts: string[];
	}>
> {
	try {
		// This would require a more complex SQL query
		// For now, return a simple aggregation
		const events = await db
			.select()
			.from(routingAnalytics)
			.where(eq(routingAnalytics.eventType, "tool_selected"))
			.limit(options?.limit ?? 1000);

		// Group by tool name
		const stats = new Map<string, { count: number; contexts: Set<string> }>();

		for (const event of events) {
			const data = event.data as {
				toolName: string;
				selectedFromContext: string;
			};
			const toolName = data.toolName;
			const context = data.selectedFromContext;

			if (!stats.has(toolName)) {
				stats.set(toolName, { count: 0, contexts: new Set() });
			}

			const stat = stats.get(toolName)!;
			stat.count += 1;
			stat.contexts.add(context);
		}

		// Convert to array
		return Array.from(stats.entries()).map(([toolName, data]) => ({
			toolName,
			count: data.count,
			contexts: Array.from(data.contexts),
		}));
	} catch (error) {
		console.error("[Analytics] Failed to get tool selection stats:", error);
		return [];
	}
}

/**
 * Get routing efficiency metrics
 *
 * @returns Metrics showing tool reduction effectiveness
 */
export async function getRoutingEfficiencyMetrics(): Promise<{
	averageToolsAvailable: number;
	maxToolsPossible: number;
	averageReductionPercentage: number;
	totalSelections: number;
}> {
	try {
		const events = await db
			.select()
			.from(routingAnalytics)
			.where(eq(routingAnalytics.eventType, "tool_selected"))
			.limit(10000);

		if (events.length === 0) {
			return {
				averageToolsAvailable: 0,
				maxToolsPossible: 12, // Total tools in system
				averageReductionPercentage: 0,
				totalSelections: 0,
			};
		}

		const maxToolsPossible = 12; // Total tools in Pausiva system
		let totalToolsAvailable = 0;

		for (const event of events) {
			const data = event.data as { availableToolsCount: number };
			totalToolsAvailable += data.availableToolsCount;
		}

		const averageToolsAvailable = totalToolsAvailable / events.length;
		const averageReductionPercentage =
			((maxToolsPossible - averageToolsAvailable) / maxToolsPossible) * 100;

		return {
			averageToolsAvailable: Math.round(averageToolsAvailable * 10) / 10,
			maxToolsPossible,
			averageReductionPercentage: Math.round(averageReductionPercentage),
			totalSelections: events.length,
		};
	} catch (error) {
		console.error("[Analytics] Failed to get routing metrics:", error);
		return {
			averageToolsAvailable: 0,
			maxToolsPossible: 12,
			averageReductionPercentage: 0,
			totalSelections: 0,
		};
	}
}
