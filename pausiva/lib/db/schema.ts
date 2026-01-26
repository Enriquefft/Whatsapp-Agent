/**
 * Pausiva Database Schema
 * Using Drizzle ORM with SQLite and typesafe JSON columns
 */

import { sql } from "drizzle-orm";
import { index, integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

// =============================================================================
// Type Definitions for JSON Columns
// =============================================================================

export interface ClinicalProfile {
	onboardingState:
		| "new"
		| "collecting_info"
		| "scheduling_appointment"
		| "completed";
	firstConsultationScheduled?: boolean | undefined;
	packageOfferSent?: boolean | undefined;
	packageStatus?:
		| "pending"
		| "accepted"
		| "declined"
		| "negotiating"
		| undefined;
	negotiationAttempts?: number | undefined;
	appointmentRemindersSent?:
		| Record<string, { twoDays?: boolean; sameDay?: boolean }>
		| undefined;
	dailyFollowupActive?: boolean | undefined;
	initialNeeds?: string | undefined;
}

export interface TreatmentPlan {
	prescriptions: string[];
	nextSteps: string;
}

export interface TimelineEventPayload {
	appointmentId?: string | undefined;
	appointmentType?: string | undefined;
	followingId?: string | undefined;
	planId?: string | undefined;
	membershipId?: string | undefined;
	amount?: number | undefined;
	details?: string | undefined;
}

// =============================================================================
// Tables
// =============================================================================

/**
 * Users - Basic user information
 */
export const users = sqliteTable("users", {
	id: text("id")
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	fullName: text("full_name"),
	phone: text("phone").notNull().unique(),
	email: text("email"),
	birthDate: text("birth_date"), // ISO date string
	createdAt: text("created_at")
		.notNull()
		.default(sql`(datetime('now'))`),
});

/**
 * Patients - Extended patient profile with clinical data
 */
export const patients = sqliteTable("patients", {
	id: text("id")
		.primaryKey()
		.references(() => users.id, { onDelete: "cascade" }),
	dni: text("dni"),
	clinicalProfile: text("clinical_profile", { mode: "json" })
		.$type<ClinicalProfile>()
		.notNull()
		.default({ onboardingState: "new" }),
	createdAt: text("created_at")
		.notNull()
		.default(sql`(datetime('now'))`),
	updatedAt: text("updated_at")
		.notNull()
		.default(sql`(datetime('now'))`),
});

/**
 * Doctors - Medical professionals (seeded for demo)
 */
export const doctors = sqliteTable("doctors", {
	id: text("id")
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	name: text("name").notNull(),
	specialty: text("specialty").notNull(),
	email: text("email"),
	createdAt: text("created_at")
		.notNull()
		.default(sql`(datetime('now'))`),
});

/**
 * Appointments - Citas (pre_consulta and consulta)
 */
export const appointments = sqliteTable("appointments", {
	id: text("id")
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	patientId: text("patient_id")
		.notNull()
		.references(() => patients.id, { onDelete: "cascade" }),
	doctorId: text("doctor_id").references(() => doctors.id, {
		onDelete: "set null",
	}),
	type: text("type", { enum: ["pre_consulta", "consulta"] }).notNull(),
	status: text("status", {
		enum: ["scheduled", "completed", "cancelled", "no_show", "rescheduled"],
	})
		.notNull()
		.default("scheduled"),
	scheduledAt: text("scheduled_at").notNull(), // ISO datetime
	notes: text("notes"),
	createdAt: text("created_at")
		.notNull()
		.default(sql`(datetime('now'))`),
	updatedAt: text("updated_at")
		.notNull()
		.default(sql`(datetime('now'))`),
});

/**
 * Plans - Treatment plans created after appointments
 */
export const plans = sqliteTable("plans", {
	id: text("id")
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	appointmentId: text("appointment_id")
		.notNull()
		.references(() => appointments.id, { onDelete: "cascade" }),
	plan: text("plan", { mode: "json" }).$type<TreatmentPlan>().notNull(),
	startDate: text("start_date"), // ISO date
	endDate: text("end_date"), // ISO date
	createdAt: text("created_at")
		.notNull()
		.default(sql`(datetime('now'))`),
});

/**
 * Followings - Conversation tracking and symptom reports
 */
export const followings = sqliteTable("followings", {
	id: text("id")
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	patientId: text("patient_id")
		.notNull()
		.references(() => patients.id, { onDelete: "cascade" }),
	appointmentId: text("appointment_id").references(() => appointments.id, {
		onDelete: "set null",
	}),
	type: text("type", {
		enum: ["emotional", "symptoms", "medications", "business", "other"],
	}).notNull(),
	severityScore: integer("severity_score"), // 0-10
	isUrgent: integer("is_urgent", { mode: "boolean" }).default(false),
	summary: text("summary"),
	contactedAt: text("contacted_at")
		.notNull()
		.default(sql`(datetime('now'))`),
	messageCount: integer("message_count").default(1),
	transcriptUrl: text("transcript_url"),
	createdAt: text("created_at")
		.notNull()
		.default(sql`(datetime('now'))`),
});

/**
 * Memberships - Subscription plans
 */
export const memberships = sqliteTable("memberships", {
	id: text("id")
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	patientId: text("patient_id")
		.notNull()
		.references(() => patients.id, { onDelete: "cascade" }),
	tier: text("tier", { enum: ["basic", "standard", "premium"] })
		.notNull()
		.default("standard"),
	status: text("status", {
		enum: ["active", "paused", "cancelled", "expired"],
	})
		.notNull()
		.default("active"),
	price: real("price").notNull().default(50.0), // S/50 default
	currency: text("currency").notNull().default("PEN"),
	startDate: text("start_date")
		.notNull()
		.default(sql`(datetime('now'))`),
	endDate: text("end_date"),
	autoRenew: integer("auto_renew", { mode: "boolean" }).default(true),
	createdAt: text("created_at")
		.notNull()
		.default(sql`(datetime('now'))`),
});

/**
 * Patient Timeline Events - Journey tracking for dashboard
 */
export const patientTimelineEvents = sqliteTable("patient_timeline_events", {
	id: text("id")
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	patientId: text("patient_id")
		.notNull()
		.references(() => patients.id, { onDelete: "cascade" }),
	eventType: text("event_type", {
		enum: ["appointment", "paraclinic", "plan", "followup", "payment"],
	}).notNull(),
	occurredAt: text("occurred_at")
		.notNull()
		.default(sql`(datetime('now'))`),
	summary: text("summary").notNull(),
	payload: text("payload", { mode: "json" }).$type<TimelineEventPayload>(),
	createdAt: text("created_at")
		.notNull()
		.default(sql`(datetime('now'))`),
});

/**
 * Routing Analytics - Track agent routing decisions for learning and optimization
 */
export const routingAnalytics = sqliteTable(
	"routing_analytics",
	{
		id: text("id")
			.primaryKey()
			.$defaultFn(() => crypto.randomUUID()),
		conversationId: text("conversation_id").notNull(),
		eventType: text("event_type", {
			enum: ["intent_detected", "tool_selected", "flow_routed"],
		}).notNull(),
		timestamp: text("timestamp")
			.notNull()
			.default(sql`(datetime('now'))`),
		data: text("data", { mode: "json" }).notNull(),
		createdAt: text("created_at")
			.notNull()
			.default(sql`(datetime('now'))`),
	},
	(table) => ({
		conversationIdIdx: index("routing_analytics_conversation_id_idx").on(
			table.conversationId
		),
		eventTypeIdx: index("routing_analytics_event_type_idx").on(
			table.eventType
		),
		timestampIdx: index("routing_analytics_timestamp_idx").on(table.timestamp),
	})
);

// =============================================================================
// Relations
// =============================================================================

import { relations } from "drizzle-orm";

export const usersRelations = relations(users, ({ one }) => ({
	patient: one(patients, {
		fields: [users.id],
		references: [patients.id],
	}),
}));

export const patientsRelations = relations(patients, ({ one, many }) => ({
	user: one(users, {
		fields: [patients.id],
		references: [users.id],
	}),
	appointments: many(appointments),
	plans: many(plans),
	followings: many(followings),
	memberships: many(memberships),
	timelineEvents: many(patientTimelineEvents),
}));

export const doctorsRelations = relations(doctors, ({ many }) => ({
	appointments: many(appointments),
}));

export const appointmentsRelations = relations(appointments, ({ one, many }) => ({
	patient: one(patients, {
		fields: [appointments.patientId],
		references: [patients.id],
	}),
	doctor: one(doctors, {
		fields: [appointments.doctorId],
		references: [doctors.id],
	}),
	plans: many(plans),
	followings: many(followings),
}));

export const plansRelations = relations(plans, ({ one }) => ({
	appointment: one(appointments, {
		fields: [plans.appointmentId],
		references: [appointments.id],
	}),
}));

export const followingsRelations = relations(followings, ({ one }) => ({
	patient: one(patients, {
		fields: [followings.patientId],
		references: [patients.id],
	}),
	appointment: one(appointments, {
		fields: [followings.appointmentId],
		references: [appointments.id],
	}),
}));

export const membershipsRelations = relations(memberships, ({ one }) => ({
	patient: one(patients, {
		fields: [memberships.patientId],
		references: [patients.id],
	}),
}));

export const patientTimelineEventsRelations = relations(
	patientTimelineEvents,
	({ one }) => ({
		patient: one(patients, {
			fields: [patientTimelineEvents.patientId],
			references: [patients.id],
		}),
	})
);

// =============================================================================
// Type Exports for Drizzle Infer
// =============================================================================

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

export type Patient = typeof patients.$inferSelect;
export type NewPatient = typeof patients.$inferInsert;

export type Doctor = typeof doctors.$inferSelect;
export type NewDoctor = typeof doctors.$inferInsert;

export type Appointment = typeof appointments.$inferSelect;
export type NewAppointment = typeof appointments.$inferInsert;

export type Plan = typeof plans.$inferSelect;
export type NewPlan = typeof plans.$inferInsert;

export type Following = typeof followings.$inferSelect;
export type NewFollowing = typeof followings.$inferInsert;

export type Membership = typeof memberships.$inferSelect;
export type NewMembership = typeof memberships.$inferInsert;

export type PatientTimelineEvent = typeof patientTimelineEvents.$inferSelect;
export type NewPatientTimelineEvent = typeof patientTimelineEvents.$inferInsert;

export type RoutingAnalytic = typeof routingAnalytics.$inferSelect;
export type NewRoutingAnalytic = typeof routingAnalytics.$inferInsert;
