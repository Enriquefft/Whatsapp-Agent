/**
 * Example 10: Error Handling and Recovery Patterns
 *
 * Demonstrates best practices for:
 * - Tool error handling
 * - Graceful fallbacks
 * - Retry logic
 * - Error logging and monitoring
 * - User-friendly error messages
 *
 * Run: npx tsx examples/10-error-handling.ts
 */

import { anthropic } from "@ai-sdk/anthropic";
import { z } from "zod";
import {
	createLogger,
	createWhatsAppAgent,
	defineTool,
	startCLISimulator,
} from "../packages/core/src/index.js";

// =============================================================================
// Logger Setup
// =============================================================================

const logger = createLogger({
	level: "debug",
});

// =============================================================================
// Tool 1: API Call with Error Handling
// =============================================================================

const fetchUserData = defineTool({
	description: "Fetch user data from external API with error handling",
	execute: async ({ userId }, _context) => {
		try {
			logger.info("Fetching user data", { userId });

			// Simulate API call with potential failures
			if (userId === "invalid") {
				throw new Error("Invalid user ID format");
			}

			if (userId === "notfound") {
				return {
					error: "USER_NOT_FOUND",
					message: "User does not exist in our system",
					success: false,
				};
			}

			if (userId === "timeout") {
				throw new Error("Request timeout after 30 seconds");
			}

			// Simulate occasional API errors (30% chance)
			if (Math.random() < 0.3) {
				throw new Error("Temporary API error: Service unavailable");
			}

			// Success case
			return {
				data: {
					email: "john@example.com",
					name: "John Doe",
					status: "active",
				},
				success: true,
				userId,
			};
		} catch (error) {
			const message = error instanceof Error ? error.message : "Unknown error";

			logger.error("Error fetching user data", undefined, {
				userId,
			});

			// Categorize error and provide appropriate response
			if (message.includes("timeout")) {
				return {
					error: "TIMEOUT",
					message: "Request timed out. Please try again.",
					retryable: true,
					success: false,
				};
			}

			if (message.includes("unavailable")) {
				return {
					error: "SERVICE_UNAVAILABLE",
					message:
						"Service is temporarily unavailable. Please try again later.",
					retryable: true,
					success: false,
				};
			}

			return {
				error: "REQUEST_FAILED",
				message: "Failed to fetch user data. Please try again.",
				retryable: true,
				success: false,
			};
		}
	},
	name: "fetch_user_data",
	parameters: z.object({
		userId: z.string(),
	}),
});

// =============================================================================
// Tool 2: Database Operation with Transaction
// =============================================================================

const updateUserProfile = defineTool({
	description: "Update user profile with transaction support",
	execute: async ({ userId, updates }, _context) => {
		try {
			logger.info("Starting user profile update", { updates, userId });

			// Validate input
			if (!userId || Object.keys(updates).length === 0) {
				throw new Error("Invalid input: userId and updates are required");
			}

			// Simulate transaction
			const startTransaction = async () => {
				logger.debug("Starting transaction", { userId });
				return { transactionId: `tx-${Date.now()}` };
			};

			const tx = await startTransaction();

			// Simulate update operation
			if (userId === "readonly") {
				throw new Error("User profile is read-only");
			}

			logger.debug("Applying updates", { ...tx, updates });

			// Simulate potential failure
			if (Math.random() < 0.1) {
				throw new Error("Database constraint violation");
			}

			logger.info("Profile updated successfully", { ...tx, userId });

			return {
				success: true,
				updatedAt: new Date().toISOString(),
				updates,
				userId,
			};
		} catch (error) {
			const message = error instanceof Error ? error.message : "Unknown error";

			logger.error("Error updating profile", undefined, { userId });

			// Determine if error is retryable
			const retryable = !message.includes("constraint");

			return {
				error: "UPDATE_FAILED",
				message: `Failed to update profile: ${message}`,
				retryable,
				success: false,
				userId,
			};
		}
	},
	name: "update_user_profile",
	parameters: z.object({
		updates: z.record(z.string(), z.any()),
		userId: z.string(),
	}),
});

// =============================================================================
// Tool 3: Complex Operation with Validation
// =============================================================================

const processPayment = defineTool({
	description: "Process payment with comprehensive error handling",
	execute: async ({ orderId, amount, currency }, _context) => {
		try {
			logger.info("Processing payment", { amount, currency, orderId });

			// Input validation
			if (amount < 0.01) {
				return {
					error: "INVALID_AMOUNT",
					message: "Amount must be at least $0.01",
					success: false,
				};
			}

			if (!["USD", "EUR", "GBP"].includes(currency)) {
				return {
					error: "UNSUPPORTED_CURRENCY",
					message: `Currency ${currency} is not supported`,
					success: false,
				};
			}

			// Simulate fraud check
			if (amount > 10000 && Math.random() < 0.5) {
				logger.warn("Payment flagged for manual review", { amount, orderId });
				return {
					error: "MANUAL_REVIEW_REQUIRED",
					message: "Payment flagged for manual review. Please wait.",
					retryable: false,
					success: false,
				};
			}

			// Simulate payment processing
			if (Math.random() < 0.05) {
				throw new Error("Payment gateway timeout");
			}

			logger.info("Payment processed successfully", { orderId });

			return {
				amount,
				currency,
				orderId,
				status: "completed",
				success: true,
				transactionId: `txn-${Date.now()}`,
			};
		} catch (error) {
			logger.error(
				"Payment processing error",
				error instanceof Error ? error : undefined,
				{ orderId },
			);

			return {
				error: "PAYMENT_FAILED",
				message: "Payment could not be processed. Please try again.",
				orderId,
				retryable: true,
				success: false,
			};
		}
	},
	name: "process_payment",
	parameters: z.object({
		amount: z.number().positive(),
		currency: z.string().default("USD"),
		orderId: z.string(),
	}),
});

// =============================================================================
// Tool 4: Batch Operation with Partial Failure Handling
// =============================================================================

const sendBulkNotifications = defineTool({
	description:
		"Send notifications to multiple users with partial failure support",
	execute: async ({ userIds, message }, _context) => {
		logger.info("Starting bulk notification", {
			count: userIds.length,
			message: message.substring(0, 50),
		});

		const results = {
			failed: [] as { userId: string; error: string }[],
			sent: [] as string[],
		};

		for (const userId of userIds) {
			try {
				// Simulate sending notification
				if (Math.random() < 0.2) {
					throw new Error("Delivery failed");
				}

				results.sent.push(userId);
				logger.debug("Notification sent", { userId });
			} catch (error) {
				const errorMsg = error instanceof Error ? error.message : "Unknown";
				results.failed.push({ error: errorMsg, userId });
				logger.warn("Notification failed", { error: errorMsg, userId });
			}
		}

		return {
			details: results,
			failed: results.failed.length,
			sent: results.sent.length,
			success: results.failed.length === 0,
			total: userIds.length,
		};
	},
	name: "send_bulk_notifications",
	parameters: z.object({
		message: z.string(),
		userIds: z.array(z.string()),
	}),
});

// =============================================================================
// Main Setup
// =============================================================================

console.log("🚨 Error Handling and Recovery Example");
console.log("=".repeat(50));
console.log("");
console.log("This agent demonstrates:");
console.log("✓ Tool error handling");
console.log("✓ Retry logic");
console.log("✓ User-friendly error messages");
console.log("✓ Graceful degradation");
console.log("✓ Transaction support");
console.log("");

const agent = createWhatsAppAgent({
	model: anthropic("claude-3-5-sonnet-20241022"),
	systemPrompt: `You are a helpful support assistant.

When using tools:
1. If a tool returns an error, explain the issue clearly
2. If an error is retryable, offer to retry
3. Provide helpful next steps when operations fail
4. Never expose internal error details to users
5. Suggest alternatives when operations can't be completed

Tools available:
- Fetch user data
- Update user profile
- Process payments
- Send notifications

Handle errors gracefully and provide excellent user experience.`,
	tools: [
		fetchUserData,
		updateUserProfile,
		processPayment,
		sendBulkNotifications,
	],
});

// Start interactive session
await startCLISimulator(agent);
