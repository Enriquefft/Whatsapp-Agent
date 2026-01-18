/**
 * Example 11: Streaming Responses
 *
 * Demonstrates streaming capabilities:
 * - Real-time token streaming
 * - Progress updates during tool execution
 * - Chunked responses for long outputs
 * - WhatsApp typing indicators
 *
 * Run: npx tsx examples/11-streaming-responses.ts
 */

import { anthropic } from "@ai-sdk/anthropic";
import { streamText } from "ai";
import { z } from "zod";
import {
	createLogger,
	createWhatsAppAgent,
	defineTool,
} from "../packages/core/src/index.js";

// =============================================================================
// Logger Setup
// =============================================================================

const logger = createLogger({
	level: "info",
});

// =============================================================================
// Tool with Progress Updates
// =============================================================================

const analyzeDocument = defineTool({
	description: "Analyze a document with progress updates",
	execute: async ({ documentId, analysisType }, _context) => {
		logger.info("Starting document analysis", { analysisType, documentId });

		// Simulate progress updates
		const steps = [
			"Loading document...",
			"Extracting text...",
			"Processing content...",
			"Running analysis...",
			"Generating results...",
		];

		for (const step of steps) {
			console.log(`  ⏳ ${step}`);
			await new Promise((resolve) => setTimeout(resolve, 500));
		}

		return {
			analysisType,
			documentId,
			results: {
				keywords: ["AI", "automation", "productivity"],
				sentiment: "positive",
				summary:
					"Document discusses AI-powered automation for improving productivity.",
				wordCount: 1250,
			},
		};
	},
	name: "analyze_document",
	parameters: z.object({
		analysisType: z.enum(["summary", "sentiment", "keywords", "full"]),
		documentId: z.string(),
	}),
});

const generateReport = defineTool({
	description: "Generate a detailed report with streaming progress",
	execute: async ({ reportType, period }, _context) => {
		logger.info("Generating report", { period, reportType });

		// Simulate report generation with progress
		const stages = [
			{ duration: 300, name: "Fetching data" },
			{ duration: 400, name: "Processing metrics" },
			{ duration: 350, name: "Calculating trends" },
			{ duration: 500, name: "Generating charts" },
			{ duration: 250, name: "Compiling report" },
		];

		for (const stage of stages) {
			console.log(`  📊 ${stage.name}...`);
			await new Promise((resolve) => setTimeout(resolve, stage.duration));
		}

		return {
			generatedAt: new Date().toISOString(),
			metrics: {
				activeUsers: 2500,
				growthRate: 15.5,
				totalValue: 125000,
			},
			period,
			reportType,
			status: "complete",
		};
	},
	name: "generate_report",
	parameters: z.object({
		period: z.string(),
		reportType: z.enum(["sales", "usage", "performance"]),
	}),
});

// =============================================================================
// Streaming Text Generation Example
// =============================================================================

async function demonstrateStreaming() {
	console.log("🌊 Streaming Responses Example");
	console.log("=".repeat(50));
	console.log("");

	// ==========================================================================
	// Example 1: Basic Text Streaming
	// ==========================================================================

	console.log("Example 1: Basic Text Streaming");
	console.log("-".repeat(50));

	const model = anthropic("claude-3-5-sonnet-20241022");

	console.log("Streaming response:");
	console.log("");

	const stream = streamText({
		model,
		prompt:
			"Explain in 3 sentences why streaming responses are useful for chat applications.",
	});

	process.stdout.write("  ");
	for await (const chunk of stream.textStream) {
		process.stdout.write(chunk);
	}
	console.log("\n");

	// ==========================================================================
	// Example 2: Streaming with Tool Calls
	// ==========================================================================

	console.log("Example 2: Streaming with Tool Progress");
	console.log("-".repeat(50));

	createWhatsAppAgent({
		model,
		systemPrompt: "You help users analyze documents and generate reports.",
		tools: [analyzeDocument, generateReport],
	});

	console.log("Simulating tool execution with progress...\n");

	// Simulate calling a tool with progress
	const result = await analyzeDocument.execute(
		{ analysisType: "full", documentId: "doc-123" },
		{
			channel: "text",
			conversationId: "example-conv-123",
			userId: "example-user",
		},
	);

	console.log("\n✅ Analysis complete:");
	console.log(JSON.stringify(result, null, 2));
	console.log("");

	// ==========================================================================
	// Example 3: WhatsApp Typing Indicator Pattern
	// ==========================================================================

	console.log("Example 3: WhatsApp Typing Indicator Pattern");
	console.log("-".repeat(50));
	console.log("");

	/**
	 * In production WhatsApp integration:
	 *
	 * async function handleMessageWithTyping(message, kapsoClient) {
	 *   // Show typing indicator while processing
	 *   await kapsoClient.sendTypingIndicator(message.from, true);
	 *
	 *   try {
	 *     // Process message and generate response
	 *     const response = await agent.handleMessage(message);
	 *
	 *     // Stop typing indicator
	 *     await kapsoClient.sendTypingIndicator(message.from, false);
	 *
	 *     // Send response
	 *     await kapsoClient.sendMessage(message.from, response);
	 *   } catch (error) {
	 *     await kapsoClient.sendTypingIndicator(message.from, false);
	 *     throw error;
	 *   }
	 * }
	 */

	console.log("Simulating typing indicator pattern:");
	console.log("  📱 User sends message");
	console.log("  ⌨️  Typing indicator ON");

	// Simulate processing time
	for (let i = 0; i < 5; i++) {
		await new Promise((resolve) => setTimeout(resolve, 300));
		process.stdout.write("  .");
	}

	console.log("\n  ⌨️  Typing indicator OFF");
	console.log("  💬 Response sent");
	console.log("");

	// ==========================================================================
	// Example 4: Chunked Response for Long Messages
	// ==========================================================================

	console.log("Example 4: Chunked Response Pattern");
	console.log("-".repeat(50));
	console.log("");

	/**
	 * WhatsApp has a 4096 character limit per message.
	 * For longer responses, chunk them into multiple messages.
	 */

	const longResponse = `This is a comprehensive guide to using our service.

Section 1: Getting Started
First, you'll need to create an account and verify your email address. Once verified, you can access all features of our platform.

Section 2: Key Features
Our platform offers several powerful features including real-time analytics, automated reporting, and custom integrations.

Section 3: Best Practices
To get the most out of our service, we recommend setting up notifications, configuring your dashboard, and exploring the API documentation.

Section 4: Support
If you need help, our support team is available 24/7 via chat, email, or phone.`;

	const WHATSAPP_LIMIT = 500; // Using smaller limit for demo

	function chunkMessage(text: string, limit: number): string[] {
		const chunks: string[] = [];
		const paragraphs = text.split("\n\n");

		let currentChunk = "";

		for (const paragraph of paragraphs) {
			if (`${currentChunk}\n\n${paragraph}`.length > limit) {
				if (currentChunk) {
					chunks.push(currentChunk.trim());
				}
				currentChunk = paragraph;
			} else {
				currentChunk = currentChunk
					? `${currentChunk}\n\n${paragraph}`
					: paragraph;
			}
		}

		if (currentChunk) {
			chunks.push(currentChunk.trim());
		}

		return chunks;
	}

	const chunks = chunkMessage(longResponse, WHATSAPP_LIMIT);

	console.log(`Original message: ${longResponse.length} characters`);
	console.log(`Split into ${chunks.length} chunks:\n`);

	for (let i = 0; i < chunks.length; i++) {
		const chunk = chunks[i];
		if (chunk) {
			console.log(
				`  Message ${i + 1}/${chunks.length} (${chunk.length} chars):`,
			);
			console.log(`  "${chunk.substring(0, 50)}..."`);
			console.log("");
		}
	}

	// ==========================================================================
	// Example 5: Server-Sent Events Pattern
	// ==========================================================================

	console.log("Example 5: SSE Pattern for Web Clients");
	console.log("-".repeat(50));
	console.log("");

	/**
	 * For web-based simulators, use Server-Sent Events:
	 *
	 * // Server (Hono/Express)
	 * app.get("/stream", async (c) => {
	 *   return streamSSE(c, async (stream) => {
	 *     const result = streamText({
	 *       model,
	 *       prompt: userMessage,
	 *     });
	 *
	 *     for await (const chunk of result.textStream) {
	 *       await stream.writeSSE({
	 *         event: "message",
	 *         data: JSON.stringify({ text: chunk }),
	 *       });
	 *     }
	 *
	 *     await stream.writeSSE({
	 *       event: "done",
	 *       data: JSON.stringify({ status: "complete" }),
	 *     });
	 *   });
	 * });
	 *
	 * // Client
	 * const eventSource = new EventSource("/stream?message=...");
	 * eventSource.onmessage = (e) => {
	 *   const { text } = JSON.parse(e.data);
	 *   appendToChat(text);
	 * };
	 */

	console.log("SSE streaming pattern:");
	console.log("  1. Client connects to /stream endpoint");
	console.log("  2. Server streams tokens as SSE events");
	console.log("  3. Client appends tokens to UI in real-time");
	console.log("  4. Server sends 'done' event when complete");
	console.log("");

	// ==========================================================================
	// Summary
	// ==========================================================================

	console.log("=".repeat(50));
	console.log("Streaming Patterns Summary");
	console.log("=".repeat(50));
	console.log("");
	console.log("✅ Basic streaming: Use streamText() for token-by-token output");
	console.log("✅ Tool progress: Log stages during long-running operations");
	console.log("✅ Typing indicators: Show activity while processing");
	console.log("✅ Message chunking: Split long responses for WhatsApp");
	console.log("✅ SSE streaming: Real-time updates for web clients");
	console.log("");
}

// Run the demonstration
demonstrateStreaming().catch(console.error);

export { analyzeDocument, generateReport };
