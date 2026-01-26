#!/usr/bin/env bun

/**
 * Webhook Test Script
 * Verifies your Kapso webhook is working before the demo
 *
 * Usage: bun run lib/demo/test-webhook.ts
 */

console.log("╔════════════════════════════════════════════════════════════╗");
console.log("║         PAUSIVA WEBHOOK TEST                              ║");
console.log("╚════════════════════════════════════════════════════════════╝");
console.log("");

const accessToken = process.env.KAPSO_ACCESS_TOKEN;
const phoneNumberId = process.env.KAPSO_PHONE_NUMBER_ID;

if (!accessToken || !phoneNumberId) {
	console.error("❌ Missing KAPSO_ACCESS_TOKEN or KAPSO_PHONE_NUMBER_ID");
	console.error("Check your .env.local file");
	process.exit(1);
}

console.log("📋 Webhook Configuration");
console.log("─────────────────────────────────────────────────────────\n");
console.log(`Phone Number ID: ${phoneNumberId}`);
console.log(`Access Token: ${accessToken.slice(0, 10)}...${accessToken.slice(-10)}`);
console.log("");

console.log("═══════════════════════════════════════════════════════════");
console.log("🧪 TEST INSTRUCTIONS");
console.log("═══════════════════════════════════════════════════════════\n");
console.log("To test your webhook:");
console.log("");
console.log("1. Make sure your dev server is running:");
console.log("   → bun run dev");
console.log("");
console.log("2. Make sure ngrok is running:");
console.log("   → ngrok http 3000");
console.log("");
console.log("3. Update Kapso webhook URL to:");
console.log("   → https://YOUR-NGROK-URL.ngrok.io/api/webhook");
console.log("");
console.log("4. Send a test message to your Kapso WhatsApp number:");
console.log("   → 'test'");
console.log("");
console.log("5. You should receive a response within 2-3 seconds");
console.log("");
console.log("═══════════════════════════════════════════════════════════");
console.log("✅ WHAT SUCCESS LOOKS LIKE");
console.log("═══════════════════════════════════════════════════════════\n");
console.log("You send:  test");
console.log("Bot says:  [Some response from Pausiva]");
console.log("");
console.log("Terminal shows:");
console.log("  POST /api/webhook 200");
console.log("  [Router] Routing message...");
console.log("  [Tool Call] get_patient_info");
console.log("");
console.log("═══════════════════════════════════════════════════════════");
console.log("❌ TROUBLESHOOTING");
console.log("═══════════════════════════════════════════════════════════\n");
console.log("No response?");
console.log("  → Check ngrok is running");
console.log("  → Verify webhook URL in Kapso dashboard");
console.log("  → Check dev server logs for errors");
console.log("  → Verify KAPSO_VERIFY_TOKEN is set");
console.log("");
console.log("Error response?");
console.log("  → Check terminal for error messages");
console.log("  → Verify OPENAI_API_KEY is valid");
console.log("  → Check database is initialized");
console.log("");
console.log("Slow response (>10s)?");
console.log("  → Cold start is normal for first message");
console.log("  → Try again - should be faster");
console.log("");
console.log("═══════════════════════════════════════════════════════════");
console.log("📞 SEND TEST MESSAGE NOW");
console.log("═══════════════════════════════════════════════════════════\n");
console.log("Text your Kapso number: 'test'");
console.log("");
console.log("Waiting for you to test...");
console.log("");
console.log("(Press Ctrl+C when done)");
console.log("");

// Keep the script running so user can see the output
process.stdin.resume();
