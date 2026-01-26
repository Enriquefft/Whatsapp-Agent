/**
 * Pausiva Database Seed
 * Sample data for demo purposes
 */

import { db } from "./client";
import {
	doctors,
	users,
	patients,
	appointments,
	memberships,
	patientTimelineEvents,
	type ClinicalProfile,
} from "./schema";

async function seed() {
	console.log("🌱 Seeding Pausiva database...\n");

	// Clear existing data (in reverse order of dependencies)
	console.log("Clearing existing data...");
	await db.delete(patientTimelineEvents);
	await db.delete(memberships);
	await db.delete(appointments);
	await db.delete(patients);
	await db.delete(users);
	await db.delete(doctors);

	// Seed doctors
	console.log("Creating doctors...");
	const doctorData = [
		{
			id: "dr-001",
			name: "Dra. María García",
			specialty: "Ginecología y Menopausia",
			email: "maria.garcia@pausiva.pe",
		},
		{
			id: "dr-002",
			name: "Dra. Ana Rodríguez",
			specialty: "Endocrinología",
			email: "ana.rodriguez@pausiva.pe",
		},
		{
			id: "dr-003",
			name: "Dra. Carmen López",
			specialty: "Nutrición Clínica",
			email: "carmen.lopez@pausiva.pe",
		},
	];
	await db.insert(doctors).values(doctorData);
	console.log(`  ✓ Created ${doctorData.length} doctors`);

	// Seed sample users and patients
	console.log("Creating sample patients...");

	// Patient 1: Active member with completed onboarding
	const user1Id = "user-demo-001";
	await db.insert(users).values({
		id: user1Id,
		fullName: "Rosa Mendoza",
		phone: "+51999111222",
		email: "rosa.mendoza@email.com",
		birthDate: "1978-03-15",
	});

	const patient1Profile: ClinicalProfile = {
		onboardingState: "completed",
		firstConsultationScheduled: true,
		packageOfferSent: true,
		packageStatus: "accepted",
		dailyFollowupActive: true,
		initialNeeds: "Bochornos frecuentes y problemas para dormir",
	};

	await db.insert(patients).values({
		id: user1Id,
		dni: "12345678",
		clinicalProfile: patient1Profile,
	});

	// Create membership for patient 1
	await db.insert(memberships).values({
		id: "mem-001",
		patientId: user1Id,
		tier: "standard",
		status: "active",
		price: 50.0,
		currency: "PEN",
		autoRenew: true,
	});

	// Create appointments for patient 1
	const appointmentDate = new Date();
	appointmentDate.setDate(appointmentDate.getDate() - 7); // 7 days ago

	await db.insert(appointments).values({
		id: "apt-001",
		patientId: user1Id,
		doctorId: "dr-001",
		type: "pre_consulta",
		status: "completed",
		scheduledAt: appointmentDate.toISOString(),
		notes: "Primera consulta - Evaluación inicial de síntomas menopáusicos",
	});

	// Timeline events for patient 1
	await db.insert(patientTimelineEvents).values([
		{
			id: "evt-001",
			patientId: user1Id,
			eventType: "appointment",
			occurredAt: appointmentDate.toISOString(),
			summary: "Pre-consulta completada con Dra. María García",
			payload: { appointmentId: "apt-001", appointmentType: "pre_consulta" },
		},
		{
			id: "evt-002",
			patientId: user1Id,
			eventType: "payment",
			occurredAt: new Date(
				appointmentDate.getTime() + 24 * 60 * 60 * 1000
			).toISOString(),
			summary: "Membresía Standard activada - S/50",
			payload: { membershipId: "mem-001", amount: 50 },
		},
	]);

	console.log(`  ✓ Created Rosa Mendoza (active member)`);

	// Patient 2: New patient in onboarding
	const user2Id = "user-demo-002";
	await db.insert(users).values({
		id: user2Id,
		fullName: "Patricia Flores",
		phone: "+51999333444",
		email: "patricia.flores@email.com",
		birthDate: "1975-08-22",
	});

	const patient2Profile: ClinicalProfile = {
		onboardingState: "scheduling_appointment",
		firstConsultationScheduled: false,
		initialNeeds: "Cambios de humor y cansancio constante",
	};

	await db.insert(patients).values({
		id: user2Id,
		dni: "87654321",
		clinicalProfile: patient2Profile,
	});

	console.log(`  ✓ Created Patricia Flores (in onboarding)`);

	// Patient 3: Post pre-consulta, pending sales
	const user3Id = "user-demo-003";
	await db.insert(users).values({
		id: user3Id,
		fullName: "Lucía Vargas",
		phone: "+51999555666",
		email: "lucia.vargas@email.com",
		birthDate: "1980-11-10",
	});

	const patient3Profile: ClinicalProfile = {
		onboardingState: "completed",
		firstConsultationScheduled: true,
		packageOfferSent: true,
		packageStatus: "pending",
		negotiationAttempts: 0,
		initialNeeds: "Sequedad vaginal y bochornos nocturnos",
	};

	await db.insert(patients).values({
		id: user3Id,
		clinicalProfile: patient3Profile,
	});

	const apt3Date = new Date();
	apt3Date.setDate(apt3Date.getDate() - 2); // 2 days ago

	await db.insert(appointments).values({
		id: "apt-002",
		patientId: user3Id,
		doctorId: "dr-002",
		type: "pre_consulta",
		status: "completed",
		scheduledAt: apt3Date.toISOString(),
		notes: "Consulta completada - Pendiente ofrecer plan",
	});

	await db.insert(patientTimelineEvents).values({
		id: "evt-003",
		patientId: user3Id,
		eventType: "appointment",
		occurredAt: apt3Date.toISOString(),
		summary: "Pre-consulta completada con Dra. Ana Rodríguez",
		payload: { appointmentId: "apt-002", appointmentType: "pre_consulta" },
	});

	console.log(`  ✓ Created Lucía Vargas (pending sales)`);

	// Patient 4: Brand new (for testing onboarding flow)
	const user4Id = "user-demo-004";
	await db.insert(users).values({
		id: user4Id,
		fullName: "",
		phone: "+51999777888",
	});

	const patient4Profile: ClinicalProfile = {
		onboardingState: "new",
	};

	await db.insert(patients).values({
		id: user4Id,
		clinicalProfile: patient4Profile,
	});

	console.log(`  ✓ Created new patient (+51999777888) for onboarding test`);

	console.log("\n✅ Database seeded successfully!");
	console.log("\nSample data summary:");
	console.log("  - 3 doctors");
	console.log("  - 4 patients at different stages:");
	console.log("    • Rosa Mendoza: Active member with daily followup");
	console.log("    • Patricia Flores: In onboarding (scheduling appointment)");
	console.log("    • Lucía Vargas: Post pre-consulta (pending sales)");
	console.log("    • +51999777888: Brand new patient");
}

// Run seed
seed().catch((error) => {
	console.error("❌ Seed failed:", error);
	process.exit(1);
});
