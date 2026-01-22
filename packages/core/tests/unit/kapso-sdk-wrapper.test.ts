/**
 * Unit tests for Kapso SDK wrapper
 */

import { beforeEach, describe, expect, mock, test } from "bun:test";
import {
	KapsoApiError,
	type KapsoClientConfig,
	createKapsoClient,
} from "../../src/kapso/client/index.js";

// Mock the SDK
const mockWhatsAppClient = {
	messages: {
		sendText: mock(() =>
			Promise.resolve({ messages: [{ id: "msg_123" }] }),
		),
		sendImage: mock(() =>
			Promise.resolve({ messages: [{ id: "msg_456" }] }),
		),
		sendVideo: mock(() =>
			Promise.resolve({ messages: [{ id: "msg_789" }] }),
		),
		sendAudio: mock(() =>
			Promise.resolve({ messages: [{ id: "msg_abc" }] }),
		),
		sendDocument: mock(() =>
			Promise.resolve({ messages: [{ id: "msg_def" }] }),
		),
		sendLocation: mock(() =>
			Promise.resolve({ messages: [{ id: "msg_ghi" }] }),
		),
		sendInteractiveButtons: mock(() =>
			Promise.resolve({ messages: [{ id: "msg_jkl" }] }),
		),
		sendInteractiveList: mock(() =>
			Promise.resolve({ messages: [{ id: "msg_mno" }] }),
		),
		markRead: mock(() => Promise.resolve({ success: true })),
		listByConversation: mock(() =>
			Promise.resolve({
				data: [
					{
						id: "msg_123",
						from: "1234567890",
						timestamp: "2024-01-01T00:00:00Z",
						type: "text",
						text: { body: "Hello" },
					},
				],
				paging: {
					cursors: {
						before: "cursor_before",
						after: "cursor_after",
					},
				},
			}),
		),
	},
	media: {
		upload: mock(() => Promise.resolve({ id: "media_123" })),
		get: mock(() =>
			Promise.resolve({
				url: "https://example.com/media",
				mimeType: "image/png",
				sha256: "abc123",
				fileSize: "1024",
			}),
		),
		download: mock(() => Promise.resolve(new Blob(["test"]))),
	},
	conversations: {
		get: mock(() =>
			Promise.resolve({
				id: "conv_123",
				contactName: "Test User",
				phoneNumber: "1234567890",
				phoneNumberId: "phone_123",
				createdAt: "2024-01-01T00:00:00Z",
				updatedAt: "2024-01-01T00:00:00Z",
				kapso: { custom: "metadata" },
			}),
		),
	},
	contacts: {
		get: mock(() =>
			Promise.resolve({
				waId: "1234567890",
				profileName: "Test User",
			}),
		),
	},
};

// Mock the WhatsAppClient constructor
mock.module("@kapso/whatsapp-cloud-api", () => ({
	WhatsAppClient: class {
		constructor() {
			return mockWhatsAppClient;
		}
	},
}));

describe("Kapso SDK Wrapper", () => {
	let config: KapsoClientConfig;

	beforeEach(() => {
		config = {
			kapsoApiKey: "test-api-key",
		};

		// Reset all mocks
		Object.values(mockWhatsAppClient.messages).forEach((fn) => {
			if (typeof fn === "function" && "mockClear" in fn) {
				fn.mockClear();
			}
		});
		Object.values(mockWhatsAppClient.media).forEach((fn) => {
			if (typeof fn === "function" && "mockClear" in fn) {
				fn.mockClear();
			}
		});
		Object.values(mockWhatsAppClient.conversations).forEach((fn) => {
			if (typeof fn === "function" && "mockClear" in fn) {
				fn.mockClear();
			}
		});
		Object.values(mockWhatsAppClient.contacts).forEach((fn) => {
			if (typeof fn === "function" && "mockClear" in fn) {
				fn.mockClear();
			}
		});
	});

	describe("Client instantiation", () => {
		test("creates client with valid config", () => {
			const client = createKapsoClient(config);
			expect(client).toBeDefined();
		});

		test("throws error with invalid config", () => {
			expect(() =>
				createKapsoClient({} as KapsoClientConfig),
			).toThrow("kapsoApiKey is required");
		});
	});

	describe("Phone number ID management", () => {
		test("sets and gets phone number ID", () => {
			const client = createKapsoClient(config);
			client.setPhoneNumberId("phone_123");
			expect(client.getPhoneNumberId()).toBe("phone_123");
		});

		test("throws error when phone number ID not set", () => {
			const client = createKapsoClient(config);
			expect(() => client.getPhoneNumberId()).toThrow(
				"Phone number ID not set",
			);
		});
	});

	describe("Message sending", () => {
		test("sendText sends text message", async () => {
			const client = createKapsoClient(config);
			client.setPhoneNumberId("phone_123");

			const result = await client.sendText("1234567890", "Hello");

			expect(result.messages[0].id).toBe("msg_123");
			expect(mockWhatsAppClient.messages.sendText).toHaveBeenCalledWith({
				phoneNumberId: "phone_123",
				to: "1234567890",
				body: "Hello",
				previewUrl: undefined,
				contextMessageId: undefined,
			});
		});

		test("sendText with options", async () => {
			const client = createKapsoClient(config);
			client.setPhoneNumberId("phone_123");

			await client.sendText("1234567890", "Hello", {
				previewUrl: true,
				context: "msg_prev",
			});

			expect(mockWhatsAppClient.messages.sendText).toHaveBeenCalledWith({
				phoneNumberId: "phone_123",
				to: "1234567890",
				body: "Hello",
				previewUrl: true,
				contextMessageId: "msg_prev",
			});
		});

		test("sendText with per-call phoneNumberId", async () => {
			const client = createKapsoClient(config);

			await client.sendText("1234567890", "Hello", {
				phoneNumberId: "phone_override",
			});

			expect(mockWhatsAppClient.messages.sendText).toHaveBeenCalledWith({
				phoneNumberId: "phone_override",
				to: "1234567890",
				body: "Hello",
				previewUrl: undefined,
				contextMessageId: undefined,
			});
		});

		test("sendImage sends image message", async () => {
			const client = createKapsoClient(config);
			client.setPhoneNumberId("phone_123");

			const result = await client.sendImage(
				"1234567890",
				{ id: "media_123" },
				{ caption: "Test image" },
			);

			expect(result.messages[0].id).toBe("msg_456");
			expect(mockWhatsAppClient.messages.sendImage).toHaveBeenCalledWith({
				phoneNumberId: "phone_123",
				to: "1234567890",
				image: {
					id: "media_123",
					link: undefined,
					caption: "Test image",
				},
				contextMessageId: undefined,
			});
		});

		test("sendButtons sends interactive buttons", async () => {
			const client = createKapsoClient(config);
			client.setPhoneNumberId("phone_123");

			const buttons = [
				{ id: "btn_1", title: "Button 1" },
				{ id: "btn_2", title: "Button 2" },
			];

			await client.sendButtons("1234567890", "Choose an option", buttons, {
				header: "Header",
				footer: "Footer",
			});

			expect(
				mockWhatsAppClient.messages.sendInteractiveButtons,
			).toHaveBeenCalledWith({
				phoneNumberId: "phone_123",
				to: "1234567890",
				bodyText: "Choose an option",
				buttons: [
					{ id: "btn_1", title: "Button 1" },
					{ id: "btn_2", title: "Button 2" },
				],
				header: { type: "text", text: "Header" },
				footerText: "Footer",
				contextMessageId: undefined,
			});
		});

		test("sendButtons throws error with more than 3 buttons", async () => {
			const client = createKapsoClient(config);
			client.setPhoneNumberId("phone_123");

			const buttons = [
				{ id: "btn_1", title: "Button 1" },
				{ id: "btn_2", title: "Button 2" },
				{ id: "btn_3", title: "Button 3" },
				{ id: "btn_4", title: "Button 4" },
			];

			await expect(
				client.sendButtons("1234567890", "Choose", buttons),
			).rejects.toThrow("Maximum 3 buttons allowed");
		});

		test("sendList sends interactive list", async () => {
			const client = createKapsoClient(config);
			client.setPhoneNumberId("phone_123");

			const sections = [
				{
					title: "Section 1",
					rows: [
						{ id: "row_1", title: "Row 1", description: "Description 1" },
					],
				},
			];

			await client.sendList("1234567890", "Choose", "View options", sections);

			expect(
				mockWhatsAppClient.messages.sendInteractiveList,
			).toHaveBeenCalledWith({
				phoneNumberId: "phone_123",
				to: "1234567890",
				bodyText: "Choose",
				buttonText: "View options",
				sections,
				header: undefined,
				footerText: undefined,
				contextMessageId: undefined,
			});
		});
	});

	describe("Media operations", () => {
		test("uploadMedia uploads file", async () => {
			const client = createKapsoClient(config);
			client.setPhoneNumberId("phone_123");

			const buffer = Buffer.from("test");
			const result = await client.uploadMedia(buffer, "image/png");

			expect(result.id).toBe("media_123");
			expect(mockWhatsAppClient.media.upload).toHaveBeenCalledWith({
				phoneNumberId: "phone_123",
				type: "image/png",
				file: buffer,
			});
		});

		test("getMediaInfo gets media metadata", async () => {
			const client = createKapsoClient(config);

			const result = await client.getMediaInfo("media_123");

			expect(result).toEqual({
				url: "https://example.com/media",
				mimeType: "image/png",
				sha256: "abc123",
				fileSize: 1024,
			});
		});

		test("downloadMedia downloads file as Blob", async () => {
			const client = createKapsoClient(config);

			const result = await client.downloadMedia("media_123");

			expect(result).toBeInstanceOf(Blob);
		});

		test("downloadMedia converts ArrayBuffer to Blob", async () => {
			const client = createKapsoClient(config);

			// Mock returning ArrayBuffer
			mockWhatsAppClient.media.download.mockResolvedValueOnce(
				new ArrayBuffer(10),
			);

			const result = await client.downloadMedia("media_123");

			expect(result).toBeInstanceOf(Blob);
		});
	});

	describe("Kapso-specific features", () => {
		test("getConversation gets conversation details", async () => {
			const client = createKapsoClient(config);

			const result = await client.getConversation("conv_123");

			expect(result).toEqual({
				id: "conv_123",
				contact_name: "Test User",
				phone_number: "1234567890",
				phone_number_id: "phone_123",
				created_at: "2024-01-01T00:00:00Z",
				updated_at: "2024-01-01T00:00:00Z",
				metadata: { custom: "metadata" },
			});
		});

		test("getMessageHistory gets message history", async () => {
			const client = createKapsoClient(config);
			client.setPhoneNumberId("phone_123");

			const result = await client.getMessageHistory("conv_123", {
				limit: 10,
			});

			expect(result.messages).toHaveLength(1);
			expect(result.messages[0]).toEqual({
				id: "msg_123",
				from: "1234567890",
				timestamp: "2024-01-01T00:00:00Z",
				type: "text",
				text: { body: "Hello" },
			});
			expect(result.paging?.cursors).toEqual({
				before: "cursor_before",
				after: "cursor_after",
			});
		});

		test("getContact gets contact information", async () => {
			const client = createKapsoClient(config);
			client.setPhoneNumberId("phone_123");

			const result = await client.getContact("1234567890");

			expect(result).toEqual({
				wa_id: "1234567890",
				profile: { name: "Test User" },
			});
		});
	});

	describe("Error handling", () => {
		test("wraps SDK errors in KapsoApiError", async () => {
			const client = createKapsoClient(config);
			client.setPhoneNumberId("phone_123");

			// Mock SDK error
			mockWhatsAppClient.messages.sendText.mockRejectedValueOnce({
				error: {
					message: "Invalid phone number",
					code: 400,
					type: "invalid_request",
					fbtrace_id: "trace_123",
				},
			});

			await expect(client.sendText("invalid", "Hello")).rejects.toThrow(
				KapsoApiError,
			);

			try {
				await client.sendText("invalid", "Hello");
			} catch (error) {
				expect(error).toBeInstanceOf(KapsoApiError);
				if (error instanceof KapsoApiError) {
					expect(error.message).toBe("Invalid phone number");
					expect(error.code).toBe(400);
					expect(error.type).toBe("invalid_request");
					expect(error.fbtrace_id).toBe("trace_123");
				}
			}
		});
	});

	describe("Raw SDK access", () => {
		test("provides raw SDK access", () => {
			const client = createKapsoClient(config);

			expect(client.raw).toBe(mockWhatsAppClient);
		});
	});
});
