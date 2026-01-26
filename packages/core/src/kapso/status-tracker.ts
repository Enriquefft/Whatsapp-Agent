/**
 * Message Status Tracker
 * Tracks the delivery lifecycle of outbound WhatsApp messages
 */

import type { ParsedStatusUpdate } from "../contracts/kapso-webhook.js";

/**
 * Message status information including history
 */
export interface MessageStatusInfo {
	messageId: string;
	recipientId: string;
	currentStatus: "sent" | "delivered" | "read" | "failed";
	statusHistory: Array<{
		status: "sent" | "delivered" | "read" | "failed";
		timestamp: Date;
	}>;
	error?: {
		code: number;
		title: string;
		message?: string;
	};
}

/**
 * Message status tracker interface
 */
export interface MessageStatusTracker {
	/**
	 * Update the status of a message
	 */
	updateStatus(update: ParsedStatusUpdate): Promise<void>;

	/**
	 * Get the current status of a message
	 */
	getStatus(messageId: string): Promise<MessageStatusInfo | null>;

	/**
	 * Handle message delivery failure
	 */
	onFailure(messageId: string, error: {
		code: number;
		title: string;
		message?: string;
	}): Promise<void>;
}

/**
 * In-memory implementation of message status tracker
 * For production, use a persistent store (Redis, PostgreSQL, etc.)
 */
export class InMemoryStatusTracker implements MessageStatusTracker {
	private statuses = new Map<string, MessageStatusInfo>();

	async updateStatus(update: ParsedStatusUpdate): Promise<void> {
		const existing = this.statuses.get(update.messageId);

		const info: MessageStatusInfo = {
			messageId: update.messageId,
			recipientId: update.recipientId,
			currentStatus: update.status,
			statusHistory: [
				...(existing?.statusHistory ?? []),
				{ status: update.status, timestamp: update.timestamp },
			],
		};

		if (update.error) {
			info.error = update.error;
			await this.onFailure(update.messageId, update.error);
		}

		this.statuses.set(update.messageId, info);

		console.log(
			`[Status Tracker] Message ${update.messageId}: ${update.status}${
				update.error ? ` (ERROR: ${update.error.title})` : ""
			}`
		);
	}

	async getStatus(messageId: string): Promise<MessageStatusInfo | null> {
		return this.statuses.get(messageId) ?? null;
	}

	async onFailure(
		messageId: string,
		error: { code: number; title: string; message?: string }
	): Promise<void> {
		console.error(
			`[Status Tracker] ❌ Message ${messageId} failed:`,
			error.title,
			error.message ? `- ${error.message}` : ""
		);
		// TODO: Implement retry logic, alerting, etc.
	}

	/**
	 * Get all tracked messages (for debugging/monitoring)
	 */
	getAllStatuses(): MessageStatusInfo[] {
		return Array.from(this.statuses.values());
	}

	/**
	 * Clear all tracked statuses (for testing)
	 */
	clear(): void {
		this.statuses.clear();
	}
}
