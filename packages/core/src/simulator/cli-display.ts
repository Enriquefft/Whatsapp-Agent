/**
 * CLI Display Module
 * Provides conversation state visualization for the CLI simulator
 */

import type { GraphAgent } from "../agent/graph-integration.js";
import { hasGraphCapabilities } from "../agent/graph-integration.js";
import type { Agent } from "../types/agent.js";
import type { Conversation } from "../types/conversation.js";
import type { ConversationState } from "../types/state.js";

/**
 * Color codes for terminal output
 */
const colors = {
	blue: "\x1b[34m",
	bright: "\x1b[1m",
	cyan: "\x1b[36m",
	dim: "\x1b[2m",
	gray: "\x1b[90m",
	green: "\x1b[32m",
	magenta: "\x1b[35m",
	reset: "\x1b[0m",
	white: "\x1b[37m",
	yellow: "\x1b[33m",
};

/**
 * Format a state value for display
 */
function formatStateValue(value: unknown): string {
	if (value === null || value === undefined) {
		return `${colors.dim}null${colors.reset}`;
	}
	if (typeof value === "string") {
		return (
			colors.green +
			`"${value.slice(0, 50)}${value.length > 50 ? "..." : ""}"` +
			colors.reset
		);
	}
	if (typeof value === "number" || typeof value === "boolean") {
		return colors.cyan + String(value) + colors.reset;
	}
	if (Array.isArray(value)) {
		return `${colors.dim}[${value.length} items]${colors.reset}`;
	}
	if (typeof value === "object") {
		return `${colors.dim}{${Object.keys(value).length} keys}${colors.reset}`;
	}
	return String(value);
}

/**
 * Display conversation state for graph mode
 */
export function displayGraphState(state: ConversationState): void {
	console.log(`${colors.bright}\n📊 Conversation State${colors.reset}`);
	console.log(colors.gray + "━".repeat(60) + colors.reset);

	// Current node
	console.log(
		colors.yellow +
			"  Current Node: " +
			colors.reset +
			colors.bright +
			state.currentNode +
			colors.reset,
	);

	// State data (custom fields)
	const data = state.data || {};
	const dataKeys = Object.keys(data);

	if (dataKeys.length > 0) {
		console.log(`${colors.magenta}  State Data:${colors.reset}`);
		dataKeys.slice(0, 10).forEach((key) => {
			const value = data[key];
			console.log(
				colors.gray +
					"    • " +
					colors.reset +
					colors.white +
					key +
					colors.reset +
					": " +
					formatStateValue(value),
			);
		});
		if (dataKeys.length > 10) {
			console.log(
				`${colors.dim}    ... and ${dataKeys.length - 10} more${colors.reset}`,
			);
		}
	}

	// Message count
	console.log(
		colors.white +
			"  Messages: " +
			colors.reset +
			colors.cyan +
			state.messages.length +
			colors.reset,
	);

	// Timestamps
	const age = Date.now() - new Date(state.createdAt).getTime();
	const ageMin = Math.floor(age / 60000);
	console.log(
		colors.white +
			"  Age: " +
			colors.reset +
			colors.dim +
			(ageMin > 0 ? `${ageMin}m` : "<1m") +
			colors.reset,
	);

	console.log(colors.gray + "━".repeat(60) + colors.reset);
}

/**
 * Display conversation metadata
 */
export function displayConversationInfo(
	conversation: Conversation | null,
): void {
	if (!conversation) {
		console.log(`${colors.dim}\n💬 No active conversation${colors.reset}`);
		return;
	}

	console.log(`${colors.bright}\n💬 Conversation Info${colors.reset}`);
	console.log(colors.gray + "━".repeat(60) + colors.reset);

	console.log(
		colors.white +
			"  ID: " +
			colors.reset +
			colors.dim +
			conversation.id.slice(0, 12) +
			"..." +
			colors.reset,
	);

	console.log(
		colors.white +
			"  User: " +
			colors.reset +
			colors.cyan +
			conversation.userId +
			colors.reset,
	);

	if (conversation.tenantId) {
		console.log(
			colors.white +
				"  Tenant: " +
				colors.reset +
				colors.magenta +
				conversation.tenantId +
				colors.reset,
		);
	}

	console.log(
		colors.white +
			"  Channel: " +
			colors.reset +
			colors.yellow +
			conversation.channel +
			colors.reset,
	);

	console.log(
		colors.white +
			"  Status: " +
			colors.reset +
			colors.green +
			conversation.status +
			colors.reset,
	);

	const duration = Date.now() - new Date(conversation.startedAt).getTime();
	const durationMin = Math.floor(duration / 60000);
	console.log(
		colors.white +
			"  Duration: " +
			colors.reset +
			colors.dim +
			(durationMin > 0 ? `${durationMin}m` : "<1m") +
			colors.reset,
	);

	console.log(colors.gray + "━".repeat(60) + colors.reset);
}

/**
 * Display message history summary
 */
export function displayMessageHistory(messages: unknown[], limit = 5): void {
	if (!messages || messages.length === 0) {
		console.log(`${colors.dim}\n📝 No messages yet${colors.reset}`);
		return;
	}

	console.log(`${colors.bright}\n📝 Recent Messages${colors.reset}`);
	console.log(colors.gray + "━".repeat(60) + colors.reset);

	const recentMessages = messages.slice(-limit);
	recentMessages.forEach((msg: unknown, idx) => {
		const message = msg as {
			content?: string;
			media?: { type: string };
			role: string;
			toolCalls?: Array<{ name: string }>;
		};
		const isLast = idx === recentMessages.length - 1;
		const roleIcon =
			message.role === "user"
				? "👤"
				: message.role === "assistant"
					? "🤖"
					: "⚙️";
		const roleColor = message.role === "user" ? colors.cyan : colors.green;

		console.log(
			colors.gray +
				"  " +
				roleIcon +
				" " +
				colors.reset +
				roleColor +
				message.role +
				colors.reset +
				(isLast ? "" : colors.dim) +
				": " +
				(message.content
					? message.content.slice(0, 80)
					: `${colors.dim}(no content)`) +
				(message.content && message.content.length > 80 ? "..." : "") +
				colors.reset,
		);

		// Show tool calls
		if (message.toolCalls && message.toolCalls.length > 0) {
			for (const call of message.toolCalls) {
				console.log(
					colors.gray +
						"      🔧 " +
						colors.reset +
						colors.magenta +
						call.name +
						colors.reset +
						colors.dim +
						"()" +
						colors.reset,
				);
			}
		}

		// Show media
		if (message.media) {
			console.log(
				colors.gray +
					"      📎 " +
					colors.reset +
					colors.blue +
					message.media.type +
					colors.reset,
			);
		}
	});

	if (messages.length > limit) {
		console.log(
			colors.dim +
				`  ... and ${messages.length - limit} earlier messages` +
				colors.reset,
		);
	}

	console.log(colors.gray + "━".repeat(60) + colors.reset);
}

/**
 * Display tool usage statistics
 */
export function displayToolStats(messages: unknown[]): void {
	if (!messages || messages.length === 0) {
		return;
	}

	const toolCalls: Record<string, number> = {};
	for (const msg of messages) {
		const message = msg as { toolCalls?: Array<{ name: string }> };
		if (message.toolCalls) {
			for (const call of message.toolCalls) {
				toolCalls[call.name] = (toolCalls[call.name] ?? 0) + 1;
			}
		}
	}

	const toolNames = Object.keys(toolCalls);
	if (toolNames.length === 0) {
		return;
	}

	console.log(`${colors.bright}\n🔧 Tool Usage${colors.reset}`);
	console.log(colors.gray + "━".repeat(60) + colors.reset);

	toolNames
		.sort((a, b) => (toolCalls[b] ?? 0) - (toolCalls[a] ?? 0))
		.forEach((name) => {
			const count = toolCalls[name] ?? 0;
			const bar =
				"▓".repeat(Math.min(count, 20)) + "░".repeat(Math.max(0, 20 - count));
			console.log(
				colors.gray +
					"  " +
					colors.reset +
					colors.white +
					name.padEnd(20) +
					colors.reset +
					colors.cyan +
					bar +
					colors.reset +
					colors.dim +
					` ${count}` +
					colors.reset,
			);
		});

	console.log(colors.gray + "━".repeat(60) + colors.reset);
}

/**
 * Display complete state visualization
 */
export function displayCompleteState(
	agent: Agent | GraphAgent,
	conversation: Conversation | null,
	state?: ConversationState,
	messages: unknown[] = [],
): void {
	console.clear();

	// Agent mode
	if (hasGraphCapabilities(agent)) {
		console.log(`${colors.bright}🔄 Graph Mode Agent${colors.reset}`);
	} else {
		console.log(`${colors.bright}💬 Simple Mode Agent${colors.reset}`);
	}

	// Conversation info
	displayConversationInfo(conversation);

	// Graph state (if applicable)
	if (state && hasGraphCapabilities(agent)) {
		displayGraphState(state);
	}

	// Message history
	displayMessageHistory(messages);

	// Tool stats
	displayToolStats(messages);

	console.log(""); // Spacing
}
