/**
 * WebSocket Handler
 * Handles real-time message streaming for web simulator
 */

import type { GraphAgent } from "../agent/graph-integration.js";
import { handleMessage } from "../agent/handlers/simple.js";
import type { Agent } from "../types/agent.js";

export interface WebSocketMessage {
	type: "send_message" | "reset_conversation";
	text?: string;
	conversationId?: string;
}

export interface WebSocketResponse {
	type:
		| "stream_start"
		| "stream_chunk"
		| "stream_end"
		| "tool_call"
		| "tool_result"
		| "error";
	content?: string;
	conversationId?: string;
	toolName?: string;
	args?: Record<string, unknown>;
	result?: unknown;
	message?: string;
}

/**
 * WebSocket connection handler
 */
export class WebSocketHandler {
	private userId: string;
	private tenantId?: string;

	constructor(
		private agent: Agent | GraphAgent,
		options: { userId?: string; tenantId?: string } = {},
	) {
		this.userId = options.userId || "web-user";
		if (options.tenantId !== undefined) {
			this.tenantId = options.tenantId;
		}
	}

	/**
	 * Handle WebSocket connection
	 *
	 * Note: This is framework-agnostic. Framework adapters should:
	 * 1. Upgrade HTTP connection to WebSocket
	 * 2. Parse incoming messages
	 * 3. Call this.handleMessage()
	 * 4. Send responses via WebSocket connection
	 */
	async handleMessage(
		message: WebSocketMessage,
		send: (response: WebSocketResponse) => void,
	): Promise<void> {
		try {
			switch (message.type) {
				case "send_message":
					await this.handleSendMessage(message, send);
					break;

				case "reset_conversation":
					await this.handleResetConversation(message, send);
					break;

				default:
					send({
						message: `Unknown message type: ${(message as { type: string }).type}`,
						type: "error",
					});
			}
		} catch (error) {
			send({
				message: error instanceof Error ? error.message : String(error),
				type: "error",
			});
		}
	}

	/**
	 * Handle send_message event
	 */
	private async handleSendMessage(
		message: WebSocketMessage,
		send: (response: WebSocketResponse) => void,
	): Promise<void> {
		if (!message.text) {
			send({ message: "Message text is required", type: "error" });
			return;
		}

		// Start streaming
		send({ type: "stream_start" });

		try {
			let accumulatedResponse = "";
			let conversationId = message.conversationId;

			// Process message with streaming
			const handleOptions: Parameters<typeof handleMessage>[1] = {
				onChunk: (chunk: string) => {
					accumulatedResponse += chunk;
					send({ content: chunk, type: "stream_chunk" });
				},
				onToolCall: (toolName: string, args: Record<string, unknown>) => {
					send({ args, toolName, type: "tool_call" });
				},
				onToolResult: (toolName: string, toolResult: unknown) => {
					send({ result: toolResult, toolName, type: "tool_result" });
				},
				text: message.text,
				userId: this.userId,
			};
			if (conversationId !== undefined) {
				handleOptions.conversationId = conversationId;
			}
			if (this.tenantId !== undefined) {
				handleOptions.tenantId = this.tenantId;
			}
			const result = await handleMessage(this.agent, handleOptions);

			conversationId = result.conversationId;

			// End streaming
			send({
				content: accumulatedResponse || result.response,
				conversationId,
				type: "stream_end",
			});
		} catch (error) {
			send({
				message: error instanceof Error ? error.message : String(error),
				type: "error",
			});
		}
	}

	/**
	 * Handle reset_conversation event
	 */
	private async handleResetConversation(
		_message: WebSocketMessage,
		send: (response: WebSocketResponse) => void,
	): Promise<void> {
		// Conversation reset is handled by clearing the conversationId
		// The memory provider will handle cleanup if needed
		send({
			content: "Conversation reset",
			type: "stream_end",
		});
	}
}

/**
 * Create WebSocket handler for Hono framework
 *
 * Example usage with Hono:
 * ```ts
 * import { Hono } from 'hono';
 * import { upgradeWebSocket } from 'hono/cloudflare-workers';
 *
 * const app = new Hono();
 * const handler = createWebSocketHandler(agent);
 *
 * app.get('/ws', upgradeWebSocket((c) => ({
 *   onMessage: async (event, ws) => {
 *     const message = JSON.parse(event.data);
 *     await handler.handleMessage(message, (response) => {
 *       ws.send(JSON.stringify(response));
 *     });
 *   }
 * })));
 * ```
 */
export function createWebSocketHandler(
	agent: Agent | GraphAgent,
	options: { userId?: string; tenantId?: string } = {},
): WebSocketHandler {
	return new WebSocketHandler(agent, options);
}

/**
 * Create WebSocket handler for Node.js ws library
 *
 * Example usage with ws:
 * ```ts
 * import { WebSocketServer } from 'ws';
 *
 * const wss = new WebSocketServer({ port: 8080 });
 * const handler = createWebSocketHandler(agent);
 *
 * wss.on('connection', (ws) => {
 *   ws.on('message', async (data) => {
 *     const message = JSON.parse(data.toString());
 *     await handler.handleMessage(message, (response) => {
 *       ws.send(JSON.stringify(response));
 *     });
 *   });
 * });
 * ```
 */
export function createNodeWebSocketHandler(
	agent: Agent | GraphAgent,
	options: { userId?: string; tenantId?: string } = {},
): WebSocketHandler {
	return new WebSocketHandler(agent, options);
}
