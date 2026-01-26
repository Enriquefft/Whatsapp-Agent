/**
 * Feature Flags
 * Control rollout of new features with environment variables
 */

// =============================================================================
// Feature Flag Definitions
// =============================================================================

/**
 * Enable intelligent routing with hybrid classification
 * Phase 2 feature for smarter intent detection
 *
 * Rollout strategy:
 * - Week 1: 10% (ROLLOUT_PERCENTAGE=10)
 * - Week 2: 50% (ROLLOUT_PERCENTAGE=50)
 * - Week 3: 100% (ROLLOUT_PERCENTAGE=100 or flag=true)
 *
 * @default false
 */
export function isIntelligentRoutingEnabled(conversationId?: string): boolean {
	const flag = process.env.ENABLE_INTELLIGENT_ROUTING;

	// Explicit enable/disable
	if (flag === "true") return true;
	if (flag === "false") return false;

	// Percentage-based rollout
	const percentage = Number.parseInt(
		process.env.INTELLIGENT_ROUTING_ROLLOUT_PERCENTAGE ?? "0",
		10
	);

	if (percentage <= 0) return false;
	if (percentage >= 100) return true;

	// Use conversation ID for consistent assignment
	if (conversationId) {
		const hash = simpleHash(conversationId);
		return hash % 100 < percentage;
	}

	// Random fallback if no conversation ID
	return Math.random() * 100 < percentage;
}

/**
 * Enable analytics tracking for routing decisions
 * @default true (always enabled in production)
 */
export function isAnalyticsEnabled(): boolean {
	const flag = process.env.ENABLE_ANALYTICS;
	if (flag === "false") return false;
	return true; // Default enabled
}

/**
 * Enable verbose logging for debugging
 * @default false
 */
export function isVerboseLoggingEnabled(): boolean {
	const flag = process.env.VERBOSE_LOGGING;
	return flag === "true";
}

// =============================================================================
// Utilities
// =============================================================================

/**
 * Simple hash function for consistent percentage-based rollout
 * Uses djb2 algorithm
 */
function simpleHash(str: string): number {
	let hash = 5381;
	for (let i = 0; i < str.length; i++) {
		hash = (hash << 5) + hash + str.charCodeAt(i);
	}
	return Math.abs(hash);
}

/**
 * Get all active feature flags for debugging
 */
export function getActiveFeatureFlags(): Record<string, boolean | number> {
	return {
		intelligentRouting: isIntelligentRoutingEnabled(),
		intelligentRoutingRolloutPercentage: Number.parseInt(
			process.env.INTELLIGENT_ROUTING_ROLLOUT_PERCENTAGE ?? "0",
			10
		),
		analytics: isAnalyticsEnabled(),
		verboseLogging: isVerboseLoggingEnabled(),
	};
}
