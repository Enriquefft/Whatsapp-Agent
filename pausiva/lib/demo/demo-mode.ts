/**
 * Pausiva Demo Mode
 * Prepares the system for a live demo with pre-staged patients
 */

import { db } from "../db/client";
import { users, patients, appointments, memberships } from "../db/schema";
import type { ClinicalProfile } from "../db/schema";
import { eq } from "drizzle-orm";

export interface DemoPatient {
	phone: string;
	name: string;
	stage: "new" | "post_preconsulta" | "active_member";
	scenario: string;
}

/**
 * Demo patients for different scenarios
 */
export const DEMO_PATIENTS: DemoPatient[] = [
	{
		phone: "+51900000001",
		name: "María González",
		stage: "new",
		scenario: "Complete onboarding journey",
	},
	{
		phone: "+51900000002",
		name: "Ana Ramirez",
		stage: "post_preconsulta",
		scenario: "Sales conversion flow",
	},
	{
		phone: "+51900000003",
		name: "Carmen Silva",
		stage: "active_member",
		scenario: "Daily followup + symptom triage",
	},
];

/**
 * Reset demo environment
 * Clears all demo patients and recreates them in pristine state
 */
export async function resetDemoEnvironment() {
	console.log("🎬 Resetting demo environment...\n");

	// Delete existing demo patients
	for (const demoPatient of DEMO_PATIENTS) {
		const existing = await db.query.users.findFirst({
			where: eq(users.phone, demoPatient.phone),
		});

		if (existing) {
			await db.delete(users).where(eq(users.id, existing.id));
			console.log(`✓ Removed existing demo patient: ${demoPatient.name}`);
		}
	}

	// Create demo patients in specific states
	console.log("\n📝 Creating demo patients...\n");

	// Patient 1: Brand new (for onboarding demo)
	const maria = await createDemoPatient({
		phone: "+51900000001",
		name: "",
		clinicalProfile: {
			onboardingState: "new",
		},
	});
	console.log(`✓ Created María González (NEW) - ID: ${maria.id}`);
	console.log(`  Scenario: Complete onboarding + symptom triage`);

	// Patient 2: Post pre-consulta (for sales demo)
	const ana = await createDemoPatient({
		phone: "+51900000002",
		name: "Ana Ramirez",
		clinicalProfile: {
			onboardingState: "completed",
			firstConsultationScheduled: true,
			packageOfferSent: false,
		},
	});

	// Create completed pre-consulta appointment
	await db.insert(appointments).values({
		id: `demo-apt-${Date.now()}`,
		patientId: ana.id,
		doctorId: "dr-001",
		type: "pre_consulta",
		status: "completed",
		scheduledAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
		notes: "Pre-consulta completada - lista para oferta",
	});

	console.log(`✓ Created Ana Ramirez (POST PRE-CONSULTA) - ID: ${ana.id}`);
	console.log(`  Scenario: Sales flow + negotiation`);

	// Patient 3: Active member (for daily followup demo)
	const carmen = await createDemoPatient({
		phone: "+51900000003",
		name: "Carmen Silva",
		clinicalProfile: {
			onboardingState: "completed",
			firstConsultationScheduled: true,
			packageOfferSent: true,
			packageStatus: "accepted",
			dailyFollowupActive: true,
		},
	});

	// Create active membership
	await db.insert(memberships).values({
		id: `demo-mem-${Date.now()}`,
		patientId: carmen.id,
		tier: "standard",
		status: "active",
		price: 50.0,
		currency: "PEN",
		autoRenew: true,
	});

	console.log(`✓ Created Carmen Silva (ACTIVE MEMBER) - ID: ${carmen.id}`);
	console.log(`  Scenario: Daily followup + high-risk symptom`);

	console.log("\n✅ Demo environment ready!\n");
	console.log("📱 Demo Phone Numbers:");
	console.log("  María:  +51900000001 (New patient)");
	console.log("  Ana:    +51900000002 (Post pre-consulta)");
	console.log("  Carmen: +51900000003 (Active member)");
	console.log("");
}

/**
 * Helper to create a demo patient
 */
async function createDemoPatient(config: {
	phone: string;
	name: string;
	clinicalProfile: ClinicalProfile;
}) {
	const userId = `demo-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

	await db.insert(users).values({
		id: userId,
		phone: config.phone,
		fullName: config.name,
	});

	await db.insert(patients).values({
		id: userId,
		clinicalProfile: config.clinicalProfile,
	});

	return { id: userId };
}

/**
 * Get demo status
 */
export async function getDemoStatus() {
	console.log("📊 Demo Environment Status\n");

	for (const demoPatient of DEMO_PATIENTS) {
		const user = await db.query.users.findFirst({
			where: eq(users.phone, demoPatient.phone),
			with: {
				patient: {
					with: {
						memberships: {
							where: (memberships, { eq }) => eq(memberships.status, "active"),
						},
					},
				},
			},
		});

		if (!user) {
			console.log(`❌ ${demoPatient.name} - NOT CREATED`);
			continue;
		}

		const profile = user.patient?.clinicalProfile as ClinicalProfile;
		const hasMembership =
			user.patient?.memberships && user.patient.memberships.length > 0;

		console.log(`✓ ${demoPatient.name} (${demoPatient.phone})`);
		console.log(`  State: ${profile.onboardingState ?? "unknown"}`);
		console.log(
			`  Membership: ${hasMembership ? "ACTIVE" : "None"}`
		);
		console.log(`  Scenario: ${demoPatient.scenario}`);
		console.log("");
	}
}
