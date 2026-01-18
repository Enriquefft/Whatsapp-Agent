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
  createWhatsAppAgent,
  defineTool,
  startCLISimulator,
  createLogger,
} from "../packages/core/src/index.js";

// =============================================================================
// Logger Setup
// =============================================================================

const logger = createLogger({
  level: "debug",
  context: "error-handling-example",
});

// =============================================================================
// Tool 1: API Call with Error Handling
// =============================================================================

const fetchUserData = defineTool({
  name: "fetch_user_data",
  description: "Fetch user data from external API with error handling",
  parameters: z.object({
    userId: z.string(),
  }),
  execute: async ({ userId }, context) => {
    try {
      logger.info("Fetching user data", { userId });

      // Simulate API call with potential failures
      if (userId === "invalid") {
        throw new Error("Invalid user ID format");
      }

      if (userId === "notfound") {
        return {
          success: false,
          error: "USER_NOT_FOUND",
          message: "User does not exist in our system",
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
        success: true,
        userId,
        data: {
          name: "John Doe",
          email: "john@example.com",
          status: "active",
        },
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";

      logger.error("Error fetching user data", {
        userId,
        error: message,
      });

      // Categorize error and provide appropriate response
      if (message.includes("timeout")) {
        return {
          success: false,
          error: "TIMEOUT",
          message: "Request timed out. Please try again.",
          retryable: true,
        };
      }

      if (message.includes("unavailable")) {
        return {
          success: false,
          error: "SERVICE_UNAVAILABLE",
          message: "Service is temporarily unavailable. Please try again later.",
          retryable: true,
        };
      }

      return {
        success: false,
        error: "REQUEST_FAILED",
        message: "Failed to fetch user data. Please try again.",
        retryable: true,
      };
    }
  },
});

// =============================================================================
// Tool 2: Database Operation with Transaction
// =============================================================================

const updateUserProfile = defineTool({
  name: "update_user_profile",
  description: "Update user profile with transaction support",
  parameters: z.object({
    userId: z.string(),
    updates: z.record(z.string(), z.any()),
  }),
  execute: async ({ userId, updates }, context) => {
    try {
      logger.info("Starting user profile update", { userId, updates });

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
        userId,
        updates,
        updatedAt: new Date().toISOString(),
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";

      logger.error("Error updating profile", { userId, error: message });

      // Determine if error is retryable
      const retryable = message.includes("constraint")
        ? false
        : true;

      return {
        success: false,
        error: "UPDATE_FAILED",
        message: `Failed to update profile: ${message}`,
        retryable,
        userId,
      };
    }
  },
});

// =============================================================================
// Tool 3: Complex Operation with Validation
// =============================================================================

const processPayment = defineTool({
  name: "process_payment",
  description: "Process payment with comprehensive error handling",
  parameters: z.object({
    orderId: z.string(),
    amount: z.number().positive(),
    currency: z.string().default("USD"),
  }),
  execute: async ({ orderId, amount, currency }, context) => {
    try {
      logger.info("Processing payment", { orderId, amount, currency });

      // Input validation
      if (amount < 0.01) {
        return {
          success: false,
          error: "INVALID_AMOUNT",
          message: "Amount must be at least $0.01",
        };
      }

      if (!["USD", "EUR", "GBP"].includes(currency)) {
        return {
          success: false,
          error: "UNSUPPORTED_CURRENCY",
          message: `Currency ${currency} is not supported`,
        };
      }

      // Simulate fraud check
      if (amount > 10000 && Math.random() < 0.5) {
        logger.warn("Payment flagged for manual review", { orderId, amount });
        return {
          success: false,
          error: "MANUAL_REVIEW_REQUIRED",
          message: "Payment flagged for manual review. Please wait.",
          retryable: false,
        };
      }

      // Simulate payment processing
      if (Math.random() < 0.05) {
        throw new Error("Payment gateway timeout");
      }

      logger.info("Payment processed successfully", { orderId });

      return {
        success: true,
        orderId,
        amount,
        currency,
        transactionId: `txn-${Date.now()}`,
        status: "completed",
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";

      logger.error("Payment processing error", {
        orderId,
        amount,
        error: message,
      });

      return {
        success: false,
        error: "PAYMENT_FAILED",
        message: "Payment could not be processed. Please try again.",
        retryable: true,
        orderId,
      };
    }
  },
});

// =============================================================================
// Tool 4: Batch Operation with Partial Failure Handling
// =============================================================================

const sendBulkNotifications = defineTool({
  name: "send_bulk_notifications",
  description: "Send notifications to multiple users with partial failure support",
  parameters: z.object({
    userIds: z.array(z.string()),
    message: z.string(),
  }),
  execute: async ({ userIds, message }, context) => {
    logger.info("Starting bulk notification", {
      count: userIds.length,
      message: message.substring(0, 50),
    });

    const results = {
      sent: [] as string[],
      failed: [] as { userId: string; error: string }[],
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
        results.failed.push({ userId, error: errorMsg });
        logger.warn("Notification failed", { userId, error: errorMsg });
      }
    }

    return {
      success: results.failed.length === 0,
      total: userIds.length,
      sent: results.sent.length,
      failed: results.failed.length,
      details: results,
    };
  },
});

// =============================================================================
// Main Setup
// =============================================================================

console.log("🚨 Error Handling and Recovery Example");
console.log("=" .repeat(50));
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
