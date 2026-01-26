#!/usr/bin/env bun

/**
 * Demo Preparation Script
 * Run this before your presentation to set up the demo environment
 *
 * Usage: bun run lib/demo/prepare-demo.ts
 */

import { resetDemoEnvironment, getDemoStatus } from "./demo-mode";

console.log("╔════════════════════════════════════════════════════════════╗");
console.log("║         PAUSIVA LIVE DEMO - PREPARATION                   ║");
console.log("╚════════════════════════════════════════════════════════════╝");
console.log("");

async function main() {
	// Reset demo environment
	await resetDemoEnvironment();

	// Show status
	await getDemoStatus();

	// Display demo script
	console.log("═══════════════════════════════════════════════════════════");
	console.log("📋 DEMO SCRIPT - Copy these to a text file for quick access");
	console.log("═══════════════════════════════════════════════════════════\n");

	console.log("🎬 ACT 1: NEW PATIENT (María - +51900000001)");
	console.log("─────────────────────────────────────────────────────────\n");
	console.log("1️⃣ Hola, me recomendaron que las contactara");
	console.log("2️⃣ Me llamo María González");
	console.log("3️⃣ Tengo bochornos muy fuertes y no puedo dormir bien");
	console.log("4️⃣ Sí, me gustaría agendar la consulta");
	console.log("");

	console.log("🎬 ACT 2: SALES FLOW (Ana - +51900000002)");
	console.log("─────────────────────────────────────────────────────────\n");
	console.log("1️⃣ Hola! Ya tuve mi consulta con la doctora");
	console.log("2️⃣ Me fue muy bien, me explicó todo claramente");
	console.log("3️⃣ ¿Cuánto cuesta el plan?");
	console.log("4️⃣ Me parece un poco caro");
	console.log("5️⃣ Está bien, tienes razón. Me apunto");
	console.log("");

	console.log("🎬 ACT 3: DAILY + HIGH-RISK (Carmen - +51900000003)");
	console.log("─────────────────────────────────────────────────────────\n");
	console.log("1️⃣ Buenos días! Me siento mejor hoy");
	console.log("2️⃣ Aunque anoche tuve un bochorno fuerte");
	console.log("3️⃣ [Wait for recommendations]");
	console.log("4️⃣ Ahora tengo un sangrado fuerte y me siento mareada");
	console.log("");

	console.log("═══════════════════════════════════════════════════════════");
	console.log("✅ CHECKLIST BEFORE DEMO:");
	console.log("═══════════════════════════════════════════════════════════\n");
	console.log("□ Ngrok running: ngrok http 3000");
	console.log("□ Webhook configured in Kapso dashboard");
	console.log("□ Dev server running: bun run dev");
	console.log("□ WhatsApp Web open and logged in");
	console.log("□ Screen sharing ready (hide personal chats)");
	console.log("□ Messages copied to clipboard manager/text file");
	console.log("□ Test message sent to verify webhook working");
	console.log("□ Browser dev tools closed (looks cleaner)");
	console.log("□ Notifications muted on your phone");
	console.log("□ Terminal visible for graph/tool visualization (optional)");
	console.log("");

	console.log("═══════════════════════════════════════════════════════════");
	console.log("💡 PRO TIPS:");
	console.log("═══════════════════════════════════════════════════════════\n");
	console.log("• Save messages in a text file with numbered shortcuts");
	console.log("• Use WhatsApp Web for easier screen sharing");
	console.log("• Keep terminal visible to show real-time processing");
	console.log("• Have the graph visualization ready if possible");
	console.log("• Practice the timing - each act should be ~30-40 seconds");
	console.log("• Don't rush - let the AI respond naturally");
	console.log("• If something breaks, switch to the next patient");
	console.log("");

	console.log("🎥 Ready to present! Good luck! 🚀");
	console.log("");
}

main().catch(console.error);
