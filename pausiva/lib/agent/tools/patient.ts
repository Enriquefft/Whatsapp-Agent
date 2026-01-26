/**
 * Patient Management Tools
 * Tools for querying and updating patient records
 */

import { z } from "zod";
import { defineTool } from "whatsagent";
import { eq } from "drizzle-orm";
import { db } from "../../db/client";
import { patients, users } from "../../db/schema";
import type { ClinicalProfile } from "../../db/schema";

// =============================================================================
// Get Patient Info
// =============================================================================

export const getPatientInfo = defineTool({
	name: "get_patient_info",
	description:
		"Get patient information including clinical profile and membership status. Use the phone number from the conversation context.",
	parameters: z.object({
		phone: z.string().describe("Patient's phone number with country code"),
	}),
	execute: async ({ phone }, _context) => {
		// Find user by phone
		const user = await db.query.users.findFirst({
			where: eq(users.phone, phone),
		});

		if (!user) {
			return {
				success: false,
				message: "Paciente no encontrada en el sistema",
			};
		}

		// Get patient record
		const patient = await db.query.patients.findFirst({
			where: eq(patients.id, user.id),
			with: {
				memberships: {
					where: (memberships, { eq }) => eq(memberships.status, "active"),
					orderBy: (memberships, { desc }) => [desc(memberships.createdAt)],
					limit: 1,
				},
			},
		});

		if (!patient) {
			return {
				success: false,
				message: "Registro de paciente no encontrado",
			};
		}

		return {
			success: true,
			patient: {
				id: patient.id,
				fullName: user.fullName,
				phone: user.phone,
				email: user.email,
				birthDate: user.birthDate,
				dni: patient.dni,
				clinicalProfile: patient.clinicalProfile,
				hasActiveMembership: patient.memberships.length > 0,
			},
		};
	},
});

// =============================================================================
// Update Patient Info
// =============================================================================

export const updatePatientInfo = defineTool({
	name: "update_patient_info",
	description:
		"Update patient's basic information (name, email, birthdate) or DNI. Use this after collecting information during onboarding.",
	parameters: z.object({
		phone: z.string().describe("Patient's phone number"),
		fullName: z.string().optional().describe("Patient's full name"),
		email: z.string().email().optional().describe("Patient's email"),
		birthDate: z
			.string()
			.optional()
			.describe("Patient's birth date in YYYY-MM-DD format"),
		dni: z.string().optional().describe("Patient's DNI number"),
	}),
	execute: async ({ phone, fullName, email, birthDate, dni }, _context) => {
		// Find user
		const user = await db.query.users.findFirst({
			where: eq(users.phone, phone),
		});

		if (!user) {
			return {
				success: false,
				message: "Usuario no encontrado",
			};
		}

		// Update user info
		const userUpdates: Partial<typeof users.$inferInsert> = {};
		if (fullName) userUpdates.fullName = fullName;
		if (email) userUpdates.email = email;
		if (birthDate) userUpdates.birthDate = birthDate;

		if (Object.keys(userUpdates).length > 0) {
			await db.update(users).set(userUpdates).where(eq(users.id, user.id));
		}

		// Update patient DNI if provided
		if (dni) {
			await db.update(patients).set({ dni }).where(eq(patients.id, user.id));
		}

		return {
			success: true,
			message: "Información actualizada correctamente",
		};
	},
});

// =============================================================================
// Update Clinical Profile
// =============================================================================

export const updateClinicalProfile = defineTool({
	name: "update_clinical_profile",
	description:
		"Update patient's clinical profile including onboarding state, package status, and other clinical data. This is the main tool for tracking patient progress through flows.",
	parameters: z.object({
		phone: z.string().describe("Patient's phone number"),
		onboardingState: z
			.enum(["new", "collecting_info", "scheduling_appointment", "completed"])
			.optional()
			.describe("Current onboarding state"),
		firstConsultationScheduled: z
			.boolean()
			.optional()
			.describe("Whether first consultation has been scheduled"),
		packageOfferSent: z
			.boolean()
			.optional()
			.describe("Whether package offer was sent"),
		packageStatus: z
			.enum(["pending", "accepted", "declined", "negotiating"])
			.optional()
			.describe("Status of package offer"),
		negotiationAttempts: z
			.number()
			.optional()
			.describe("Number of negotiation attempts made"),
		dailyFollowupActive: z
			.boolean()
			.optional()
			.describe("Whether daily followup is active"),
		initialNeeds: z
			.string()
			.optional()
			.describe("Patient's initial needs or symptoms mentioned"),
	}),
	execute: async ({ phone, ...updates }, _context) => {
		// Find patient
		const user = await db.query.users.findFirst({
			where: eq(users.phone, phone),
		});

		if (!user) {
			return {
				success: false,
				message: "Usuario no encontrado",
			};
		}

		const patient = await db.query.patients.findFirst({
			where: eq(patients.id, user.id),
		});

		if (!patient) {
			return {
				success: false,
				message: "Paciente no encontrado",
			};
		}

		// Merge updates with existing profile (filter out undefined values)
		const currentProfile = patient.clinicalProfile as ClinicalProfile;
		const filteredUpdates = Object.fromEntries(
			Object.entries(updates).filter(([_, v]) => v !== undefined)
		);
		const updatedProfile: ClinicalProfile = {
			...currentProfile,
			...filteredUpdates,
		};

		// Update patient
		await db
			.update(patients)
			.set({ clinicalProfile: updatedProfile })
			.where(eq(patients.id, user.id));

		return {
			success: true,
			message: "Perfil clínico actualizado",
			clinicalProfile: updatedProfile,
		};
	},
});

// =============================================================================
// Create New Patient
// =============================================================================

export const createNewPatient = defineTool({
	name: "create_new_patient",
	description:
		"Create a new patient record. Use this only when a completely new user contacts the service for the first time.",
	parameters: z.object({
		phone: z.string().describe("Patient's phone number with country code"),
		fullName: z.string().optional().describe("Patient's full name if known"),
	}),
	execute: async ({ phone, fullName }, _context) => {
		// Check if user already exists
		const existing = await db.query.users.findFirst({
			where: eq(users.phone, phone),
		});

		if (existing) {
			return {
				success: false,
				message: "Usuario ya existe",
				patientId: existing.id,
			};
		}

		// Generate user ID
		const userId = `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

		// Create user
		await db.insert(users).values({
			id: userId,
			phone,
			fullName: fullName ?? "",
		});

		// Create patient with initial profile
		const initialProfile: ClinicalProfile = {
			onboardingState: "new",
		};

		await db.insert(patients).values({
			id: userId,
			clinicalProfile: initialProfile,
		});

		return {
			success: true,
			message: "Paciente creada exitosamente",
			patientId: userId,
		};
	},
});
