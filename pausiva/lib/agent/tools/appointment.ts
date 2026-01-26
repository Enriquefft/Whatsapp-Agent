/**
 * Appointment Management Tools
 * Tools for scheduling and managing appointments
 */

import { z } from "zod";
import { defineTool } from "whatsagent";
import { eq } from "drizzle-orm";
import { db } from "../../db/client";
import { appointments, users, doctors } from "../../db/schema";

// =============================================================================
// Get Available Doctors
// =============================================================================

export const getAvailableDoctors = defineTool({
	name: "get_available_doctors",
	description:
		"Get list of available doctors with their specialties. Use this to show patients who they can book appointments with.",
	parameters: z.object({
		specialty: z
			.string()
			.optional()
			.describe("Filter by specialty (e.g., 'Ginecología', 'Nutrición')"),
	}),
	execute: async ({ specialty }, _context) => {
		const allDoctors = await db.query.doctors.findMany();

		const filtered = specialty
			? allDoctors.filter((d) =>
					d.specialty.toLowerCase().includes(specialty.toLowerCase())
				)
			: allDoctors;

		return {
			success: true,
			doctors: filtered.map((d) => ({
				id: d.id,
				name: d.name,
				specialty: d.specialty,
			})),
			count: filtered.length,
		};
	},
});

// =============================================================================
// Schedule Appointment
// =============================================================================

export const scheduleAppointment = defineTool({
	name: "schedule_appointment",
	description:
		"Schedule an appointment for a patient. For pre-consulta (free initial consultation), use type='pre_consulta'. Returns a Taycal scheduling link.",
	parameters: z.object({
		phone: z.string().describe("Patient's phone number"),
		type: z
			.enum(["pre_consulta", "consulta"])
			.describe(
				"Type of appointment - 'pre_consulta' for free initial consultation, 'consulta' for paid consultation"
			),
		preferredDoctorId: z
			.string()
			.optional()
			.describe("Preferred doctor ID if patient has a preference"),
	}),
	execute: async ({ phone, type, preferredDoctorId }, _context) => {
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

		// Get doctor (use preferred or default to first available)
		let doctorId = preferredDoctorId;
		if (!doctorId) {
			const defaultDoctor = await db.query.doctors.findFirst();
			if (!defaultDoctor) {
				return {
					success: false,
					message: "No hay médicas disponibles",
				};
			}
			doctorId = defaultDoctor.id;
		}

		// In a real implementation, this would integrate with Taycal API
		// For demo, we'll generate a mock link
		const taycalLink = `https://taycal.com/pausiva/${type}?patient=${user.id}&doctor=${doctorId}`;

		// Create pending appointment record
		const appointmentId = `apt-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

		await db.insert(appointments).values({
			id: appointmentId,
			patientId: user.id,
			doctorId,
			type,
			status: "scheduled",
			// In real implementation, scheduledAt would come from Taycal
			scheduledAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days from now
		});

		const doctor = await db.query.doctors.findFirst({
			where: eq(doctors.id, doctorId),
		});

		return {
			success: true,
			appointmentId,
			taycalLink,
			message: `Cita agendada con ${doctor?.name ?? "médica"}`,
			appointmentType: type,
			doctorName: doctor?.name,
		};
	},
});

// =============================================================================
// Get Patient Appointments
// =============================================================================

export const getPatientAppointments = defineTool({
	name: "get_patient_appointments",
	description:
		"Get all appointments for a patient, both past and upcoming. Useful to check if patient has already had pre-consulta.",
	parameters: z.object({
		phone: z.string().describe("Patient's phone number"),
		status: z
			.enum(["scheduled", "completed", "cancelled", "no_show"])
			.optional()
			.describe("Filter by appointment status"),
	}),
	execute: async ({ phone, status }, _context) => {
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

		// Get appointments
		const allAppointments = await db.query.appointments.findMany({
			where: eq(appointments.patientId, user.id),
			with: {
				doctor: true,
			},
			orderBy: (appointments, { desc }) => [desc(appointments.scheduledAt)],
		});

		const filtered = status
			? allAppointments.filter((a) => a.status === status)
			: allAppointments;

		return {
			success: true,
			appointments: filtered.map((a) => ({
				id: a.id,
				type: a.type,
				status: a.status,
				scheduledAt: a.scheduledAt,
				doctorName: a.doctor?.name ?? "No asignado",
				notes: a.notes,
			})),
			count: filtered.length,
			hasCompletedPreConsulta: allAppointments.some(
				(a) => a.type === "pre_consulta" && a.status === "completed"
			),
		};
	},
});

// =============================================================================
// Update Appointment Status
// =============================================================================

export const updateAppointmentStatus = defineTool({
	name: "update_appointment_status",
	description:
		"Update the status of an appointment (e.g., mark as completed, cancelled). Use this after a patient confirms they attended.",
	parameters: z.object({
		appointmentId: z.string().describe("Appointment ID"),
		status: z
			.enum(["scheduled", "completed", "cancelled", "no_show"])
			.describe("New status"),
		notes: z.string().optional().describe("Optional notes about the appointment"),
	}),
	execute: async ({ appointmentId, status, notes }, _context) => {
		const appointment = await db.query.appointments.findFirst({
			where: eq(appointments.id, appointmentId),
		});

		if (!appointment) {
			return {
				success: false,
				message: "Cita no encontrada",
			};
		}

		await db
			.update(appointments)
			.set({
				status,
				...(notes && { notes }),
			})
			.where(eq(appointments.id, appointmentId));

		return {
			success: true,
			message: `Cita ${status === "completed" ? "completada" : "actualizada"}`,
		};
	},
});
