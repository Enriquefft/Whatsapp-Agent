/**
 * Membership Management Tools
 * Tools for managing patient memberships and subscriptions
 */

import { z } from "zod";
import { defineTool } from "whatsagent";
import { eq, and } from "drizzle-orm";
import { db } from "../../db/client";
import { memberships, users } from "../../db/schema";

// =============================================================================
// Get Membership Status
// =============================================================================

export const getMembershipStatus = defineTool({
	name: "get_membership_status",
	description:
		"Check if a patient has an active membership and get membership details. Use this to determine if patient should receive daily followup.",
	parameters: z.object({
		phone: z.string().describe("Patient's phone number"),
	}),
	execute: async ({ phone }, _context) => {
		// Find patient
		const user = await db.query.users.findFirst({
			where: eq(users.phone, phone),
		});

		if (!user) {
			return {
				success: false,
				message: "Paciente no encontrada",
			};
		}

		// Get active membership
		const activeMembership = await db.query.memberships.findFirst({
			where: and(
				eq(memberships.patientId, user.id),
				eq(memberships.status, "active")
			),
			orderBy: (memberships, { desc }) => [desc(memberships.createdAt)],
		});

		if (!activeMembership) {
			return {
				success: true,
				hasActiveMembership: false,
				message: "No tiene membresía activa",
			};
		}

		return {
			success: true,
			hasActiveMembership: true,
			membership: {
				id: activeMembership.id,
				tier: activeMembership.tier,
				price: activeMembership.price,
				currency: activeMembership.currency,
				autoRenew: activeMembership.autoRenew,
				startedAt: activeMembership.createdAt,
			},
		};
	},
});

// =============================================================================
// Create Membership
// =============================================================================

export const createMembership = defineTool({
	name: "create_membership",
	description:
		"Create a new membership for a patient after they accept the plan offer. Use tier='standard' for the S/50/month plan.",
	parameters: z.object({
		phone: z.string().describe("Patient's phone number"),
		tier: z
			.enum(["standard", "premium"])
			.describe("Membership tier - 'standard' is S/50/month"),
		autoRenew: z
			.boolean()
			.default(true)
			.describe("Whether membership auto-renews monthly"),
	}),
	execute: async ({ phone, tier, autoRenew }, _context) => {
		// Find patient
		const user = await db.query.users.findFirst({
			where: eq(users.phone, phone),
		});

		if (!user) {
			return {
				success: false,
				message: "Paciente no encontrada",
			};
		}

		// Check if already has active membership
		const existing = await db.query.memberships.findFirst({
			where: and(
				eq(memberships.patientId, user.id),
				eq(memberships.status, "active")
			),
		});

		if (existing) {
			return {
				success: false,
				message: "Ya tiene una membresía activa",
				membershipId: existing.id,
			};
		}

		// Determine price based on tier
		const price = tier === "standard" ? 50.0 : 80.0;

		// Create membership
		const membershipId = `mem-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

		await db.insert(memberships).values({
			id: membershipId,
			patientId: user.id,
			tier,
			status: "active",
			price,
			currency: "PEN",
			autoRenew,
		});

		return {
			success: true,
			membershipId,
			message: `Membresía ${tier} activada - S/${price}/mes`,
			tier,
			price,
		};
	},
});

// =============================================================================
// Cancel Membership
// =============================================================================

export const cancelMembership = defineTool({
	name: "cancel_membership",
	description:
		"Cancel a patient's active membership. Use this if a patient requests to cancel their subscription.",
	parameters: z.object({
		phone: z.string().describe("Patient's phone number"),
		reason: z
			.string()
			.optional()
			.describe("Optional reason for cancellation"),
	}),
	execute: async ({ phone, reason }, _context) => {
		// Find patient
		const user = await db.query.users.findFirst({
			where: eq(users.phone, phone),
		});

		if (!user) {
			return {
				success: false,
				message: "Paciente no encontrada",
			};
		}

		// Get active membership
		const activeMembership = await db.query.memberships.findFirst({
			where: and(
				eq(memberships.patientId, user.id),
				eq(memberships.status, "active")
			),
		});

		if (!activeMembership) {
			return {
				success: false,
				message: "No tiene membresía activa para cancelar",
			};
		}

		// Update status to cancelled
		await db
			.update(memberships)
			.set({
				status: "cancelled",
				...(reason && { notes: reason }),
			})
			.where(eq(memberships.id, activeMembership.id));

		return {
			success: true,
			message: "Membresía cancelada exitosamente",
			cancellationReason: reason,
		};
	},
});

// =============================================================================
// Get Membership Plans Info
// =============================================================================

export const getMembershipPlansInfo = defineTool({
	name: "get_membership_plans_info",
	description:
		"Get information about available membership plans to share with patients during sales conversations.",
	parameters: z.object({}),
	execute: async (_params, _context) => {
		return {
			success: true,
			plans: [
				{
					tier: "standard",
					name: "Plan Exclusivo Pausiva",
					price: 50,
					currency: "PEN",
					period: "mensual",
					benefits: [
						"Seguimiento diario personalizado por WhatsApp",
						"Acceso a consultas con especialistas",
						"Plan de bienestar personalizado",
						"Recomendaciones basadas en tus síntomas",
						"Comunidad de apoyo",
						"Recursos educativos sobre menopausia",
					],
				},
				{
					tier: "premium",
					name: "Plan Premium Pausiva",
					price: 80,
					currency: "PEN",
					period: "mensual",
					benefits: [
						"Todo lo del Plan Exclusivo",
						"Consultas ilimitadas con especialistas",
						"Atención prioritaria",
						"Sesiones de terapia psicológica incluidas",
						"Descuentos en tratamientos",
						"Acceso a eventos exclusivos",
					],
				},
			],
		};
	},
});
