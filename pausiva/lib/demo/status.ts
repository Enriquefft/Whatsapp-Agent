#!/usr/bin/env bun

/**
 * Demo Status Checker
 * Quick check that everything is ready for the demo
 */

import { getDemoStatus } from "./demo-mode";

async function checkEnvironment() {
	console.log("╔════════════════════════════════════════════════════════════╗");
	console.log("║         PAUSIVA LIVE DEMO - STATUS CHECK                 ║");
	console.log("╚════════════════════════════════════════════════════════════╝");
	console.log("");

	// Check environment variables
	console.log("🔐 Environment Variables");
	console.log("─────────────────────────────────────────────────────────\n");

	const checks = {
		OPENAI_API_KEY: !!process.env.OPENAI_API_KEY,
		KAPSO_ACCESS_TOKEN: !!process.env.KAPSO_ACCESS_TOKEN,
		KAPSO_PHONE_NUMBER_ID: !!process.env.KAPSO_PHONE_NUMBER_ID,
		KAPSO_VERIFY_TOKEN: !!process.env.KAPSO_VERIFY_TOKEN,
	};

	for (const [key, exists] of Object.entries(checks)) {
		console.log(`${exists ? "✓" : "✗"} ${key}: ${exists ? "Set" : "MISSING"}`);
	}

	const allSet = Object.values(checks).every((v) => v);
	if (!allSet) {
		console.log("\n❌ Missing required environment variables!");
		console.log("Check your .env.local file\n");
	} else {
		console.log("\n✅ All environment variables set\n");
	}

	// Check demo patients
	console.log("═══════════════════════════════════════════════════════════");
	await getDemoStatus();

	// Checklist
	console.log("═══════════════════════════════════════════════════════════");
	console.log("📋 PRE-DEMO CHECKLIST");
	console.log("═══════════════════════════════════════════════════════════\n");
	console.log("Ready to present? Verify:");
	console.log("");
	console.log("  □ Dev server running (bun run dev)");
	console.log("  □ Ngrok running (ngrok http 3000)");
	console.log("  □ Kapso webhook configured with ngrok URL");
	console.log("  □ Test message sent and received");
	console.log("  □ WhatsApp Web open and logged in");
	console.log("  □ Demo messages file open (lib/demo/demo-messages.txt)");
	console.log("  □ Screen sharing configured");
	console.log("  □ Phone notifications muted");
	console.log("");
	console.log("═══════════════════════════════════════════════════════════");
	console.log("🎬 Once ready, open DEMO-GUIDE.md for step-by-step script");
	console.log("═══════════════════════════════════════════════════════════\n");
}

checkEnvironment().catch(console.error);
