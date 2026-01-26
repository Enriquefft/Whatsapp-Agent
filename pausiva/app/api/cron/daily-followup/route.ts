/**
 * Daily Followup Cron Job
 * Sends daily check-in messages to active members
 *
 * Setup with Vercel Cron:
 * Add to vercel.json:
 * {
 *   "crons": [{
 *     "path": "/api/cron/daily-followup",
 *     "schedule": "0 9 * * *"
 *   }]
 * }
 *
 * This runs daily at 9 AM UTC (4 AM Peru time)
 */

import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "../../../../lib/db/client";
import { patients, users, memberships } from "../../../../lib/db/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Send WhatsApp message via Kapso API
 */
async function sendWhatsAppMessage(to: string, message: string) {
	const accessToken = process.env.KAPSO_ACCESS_TOKEN;
	const phoneNumberId = process.env.KAPSO_PHONE_NUMBER_ID;

	if (!accessToken || !phoneNumberId) {
		throw new Error("Kapso credentials not configured");
	}

	const response = await fetch(
		`https://api.kapso.io/v1/${phoneNumberId}/messages`,
		{
			method: "POST",
			headers: {
				Authorization: `Bearer ${accessToken}`,
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				messaging_product: "whatsapp",
				recipient_type: "individual",
				to,
				type: "text",
				text: {
					body: message,
				},
			}),
		}
	);

	if (!response.ok) {
		const error = await response.text();
		throw new Error(`Failed to send WhatsApp message: ${error}`);
	}

	return response.json();
}

/**
 * GET handler for daily followup cron
 */
export async function GET(request: NextRequest) {
	// Verify cron secret (optional but recommended)
	const authHeader = request.headers.get("authorization");
	const cronSecret = process.env.CRON_SECRET;

	if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	try {
		console.log("[Cron] Starting daily followup...");

		// Get all active memberships
		const activeMemberships = await db.query.memberships.findMany({
			where: eq(memberships.status, "active"),
			with: {
				patient: {
					with: {
						user: true,
					},
				},
			},
		});

		console.log(
			`[Cron] Found ${activeMemberships.length} active memberships`
		);

		// Send followup messages
		const results = [];
		for (const membership of activeMemberships) {
			const patient = membership.patient;
			const user = patient.user;

			// Check if daily followup is active
			const clinicalProfile = patient.clinicalProfile as {
				dailyFollowupActive?: boolean;
			};

			if (!clinicalProfile.dailyFollowupActive) {
				console.log(
					`[Cron] Skipping ${user.fullName} - daily followup not active`
				);
				continue;
			}

			// Check last checkin date to avoid duplicate messages
			const today = new Date().toISOString().split("T")[0];
			// In production, you'd check state.data.lastCheckinDate from memory provider

			try {
				const message = `¡Buenos días, ${user.fullName}! 💜

¿Cómo te sientes hoy? Cuéntame si has tenido algún síntoma o cómo ha sido tu día.

Recuerda que estoy aquí para acompañarte. 🌸`;

				await sendWhatsAppMessage(user.phone, message);

				results.push({
					success: true,
					phone: user.phone,
					name: user.fullName,
				});

				console.log(`[Cron] ✓ Sent to ${user.fullName} (${user.phone})`);
			} catch (error) {
				const errorMessage =
					error instanceof Error ? error.message : "Unknown error";
				results.push({
					success: false,
					phone: user.phone,
					name: user.fullName,
					error: errorMessage,
				});

				console.error(
					`[Cron] ✗ Failed for ${user.fullName}: ${errorMessage}`
				);
			}

			// Rate limiting - wait 1 second between messages
			await new Promise((resolve) => setTimeout(resolve, 1000));
		}

		const successCount = results.filter((r) => r.success).length;
		const failureCount = results.filter((r) => !r.success).length;

		console.log(
			`[Cron] Complete: ${successCount} sent, ${failureCount} failed`
		);

		return NextResponse.json({
			success: true,
			sent: successCount,
			failed: failureCount,
			results,
		});
	} catch (error) {
		const errorMessage = error instanceof Error ? error.message : "Unknown error";
		console.error("[Cron] Error:", errorMessage);

		return NextResponse.json(
			{
				success: false,
				error: errorMessage,
			},
			{ status: 500 }
		);
	}
}
