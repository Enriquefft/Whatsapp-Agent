/**
 * T058: Integration test for Kapso webhook event processing
 *
 * Tests event extraction, routing, and handler execution.
 */

import { describe, expect, it, mock } from "bun:test";
import {
	createWebhookParser,
	extractCallEvents,
	extractEvents,
	extractMessageEvents,
	extractStatusUpdates,
} from "../../src/kapso/webhook/parser.ts";
import {
	createWebhookRouter,
	routeEvents,
} from "../../src/kapso/webhook/router.ts";
import type { WebhookEvent } from "../../src/kapso/webhook/types.ts";

// Sample webhook event payloads
const textMessageEvent: WebhookEvent = {
	entry: [
		{
			changes: [
				{
					field: "messages",
					value: {
						contacts: [{ profile: { name: "John Doe" }, wa_id: "1234567890" }],
						messages: [
							{
								from: "1234567890",
								id: "msg123",
								text: { body: "Hello World" },
								timestamp: "1700000000",
								type: "text",
							},
						],
						messaging_product: "whatsapp",
						metadata: {
							display_phone_number: "1234567890",
							phone_number_id: "phone123",
						},
					},
				},
			],
			id: "entry123",
		},
	],
	object: "whatsapp_business_account",
};

const statusUpdateEvent: WebhookEvent = {
	entry: [
		{
			changes: [
				{
					field: "messages",
					value: {
						messaging_product: "whatsapp",
						metadata: {
							display_phone_number: "1234567890",
							phone_number_id: "phone123",
						},
						statuses: [
							{
								id: "msg123",
								recipient_id: "0987654321",
								status: "delivered",
								timestamp: "1700000000",
							},
						],
					},
				},
			],
			id: "entry123",
		},
	],
	object: "whatsapp_business_account",
};

const interactiveButtonEvent: WebhookEvent = {
	entry: [
		{
			changes: [
				{
					field: "messages",
					value: {
						contacts: [{ profile: { name: "Jane Doe" }, wa_id: "1234567890" }],
						messages: [
							{
								from: "1234567890",
								id: "msg456",
								interactive: {
									button_reply: {
										id: "btn_confirm",
										title: "Confirm",
									},
									type: "button_reply",
								},
								timestamp: "1700000000",
								type: "interactive",
							},
						],
						messaging_product: "whatsapp",
						metadata: {
							display_phone_number: "1234567890",
							phone_number_id: "phone123",
						},
					},
				},
			],
			id: "entry123",
		},
	],
	object: "whatsapp_business_account",
};

const mixedEvent: WebhookEvent = {
	entry: [
		{
			changes: [
				{
					field: "messages",
					value: {
						contacts: [{ profile: { name: "User" }, wa_id: "1234567890" }],
						messages: [
							{
								from: "1234567890",
								id: "msg1",
								text: { body: "First message" },
								timestamp: "1700000000",
								type: "text",
							},
							{
								from: "1234567890",
								id: "msg2",
								text: { body: "Second message" },
								timestamp: "1700000001",
								type: "text",
							},
						],
						messaging_product: "whatsapp",
						metadata: {
							display_phone_number: "1234567890",
							phone_number_id: "phone123",
						},
						statuses: [
							{
								id: "msg0",
								recipient_id: "0987654321",
								status: "read",
								timestamp: "1700000002",
							},
						],
					},
				},
			],
			id: "entry123",
		},
	],
	object: "whatsapp_business_account",
};

describe("Kapso Events Integration", () => {
	describe("Event Extraction", () => {
		describe("extractEvents", () => {
			it("should extract text message event", () => {
				const events = extractEvents(textMessageEvent);
				expect(events).toHaveLength(1);
				expect(events[0].type).toBe("text");
				if (events[0].type === "text") {
					expect(events[0].text).toBe("Hello World");
					expect(events[0].from).toBe("1234567890");
					expect(events[0].contact.name).toBe("John Doe");
				}
			});

			it("should extract status update event", () => {
				const events = extractEvents(statusUpdateEvent);
				expect(events).toHaveLength(1);
				expect(events[0].type).toBe("status");
				if (events[0].type === "status") {
					expect(events[0].status).toBe("delivered");
					expect(events[0].messageId).toBe("msg123");
				}
			});

			it("should extract interactive button event", () => {
				const events = extractEvents(interactiveButtonEvent);
				expect(events).toHaveLength(1);
				expect(events[0].type).toBe("interactive");
				if (events[0].type === "interactive") {
					expect(events[0].interactiveType).toBe("button_reply");
					expect(events[0].selectedId).toBe("btn_confirm");
					expect(events[0].selectedTitle).toBe("Confirm");
				}
			});

			it("should extract multiple events from mixed payload", () => {
				const events = extractEvents(mixedEvent);
				expect(events).toHaveLength(3); // 2 messages + 1 status
			});

			it("should parse timestamp correctly", () => {
				const events = extractEvents(textMessageEvent);
				expect(events[0].type).toBe("text");
				if (events[0].type === "text") {
					expect(events[0].timestamp).toBeInstanceOf(Date);
					expect(events[0].timestamp.getTime()).toBe(1700000000 * 1000);
				}
			});
		});

		describe("extractMessageEvents", () => {
			it("should extract only message events", () => {
				const messages = extractMessageEvents(mixedEvent);
				expect(messages).toHaveLength(2);
				expect(messages.every((m) => m.type === "text")).toBe(true);
			});
		});

		describe("extractStatusUpdates", () => {
			it("should extract only status events", () => {
				const statuses = extractStatusUpdates(mixedEvent);
				expect(statuses).toHaveLength(1);
				expect(statuses[0].status).toBe("read");
			});
		});

		describe("extractCallEvents", () => {
			it("should return empty array when no calls", () => {
				const calls = extractCallEvents(textMessageEvent);
				expect(calls).toHaveLength(0);
			});
		});
	});

	describe("WebhookEventParser class", () => {
		it("should create parser instance", () => {
			const parser = createWebhookParser();
			expect(parser).toBeDefined();
		});

		it("should extract all events via instance method", () => {
			const parser = createWebhookParser();
			const events = parser.extractAll(textMessageEvent);
			expect(events).toHaveLength(1);
		});

		it("should extract messages via instance method", () => {
			const parser = createWebhookParser();
			const messages = parser.extractMessages(mixedEvent);
			expect(messages).toHaveLength(2);
		});

		it("should extract statuses via instance method", () => {
			const parser = createWebhookParser();
			const statuses = parser.extractStatuses(mixedEvent);
			expect(statuses).toHaveLength(1);
		});
	});

	describe("Event Routing", () => {
		describe("routeEvents", () => {
			it("should route text message to onText handler", async () => {
				const onText = mock(() => {});
				const events = extractEvents(textMessageEvent);

				await routeEvents(events, { onText });

				expect(onText).toHaveBeenCalledOnce();
				expect(onText.mock.calls[0][0].type).toBe("text");
			});

			it("should route status to onStatus handler", async () => {
				const onStatus = mock(() => {});
				const events = extractEvents(statusUpdateEvent);

				await routeEvents(events, { onStatus });

				expect(onStatus).toHaveBeenCalledOnce();
				expect(onStatus.mock.calls[0][0].status).toBe("delivered");
			});

			it("should route interactive to onInteractive handler", async () => {
				const onInteractive = mock(() => {});
				const events = extractEvents(interactiveButtonEvent);

				await routeEvents(events, { onInteractive });

				expect(onInteractive).toHaveBeenCalledOnce();
			});

			it("should handle multiple events in order", async () => {
				const onText = mock(() => {});
				const onStatus = mock(() => {});
				const events = extractEvents(mixedEvent);

				await routeEvents(events, { onStatus, onText });

				expect(onText).toHaveBeenCalledTimes(2);
				expect(onStatus).toHaveBeenCalledTimes(1);
			});

			it("should continue processing when handler throws (continueOnError=true)", async () => {
				const onText = mock(() => {}).mockRejectedValueOnce(
					new Error("Handler error"),
				);
				const events = extractEvents(mixedEvent);

				await routeEvents(
					events,
					{ onText },
					{ continueOnError: true, logErrors: false },
				);

				// Second message should still be processed
				expect(onText).toHaveBeenCalledTimes(2);
			});

			it("should call onError when handler throws", async () => {
				const error = new Error("Handler error");
				const onText = mock(() => {}).mockRejectedValueOnce(error);
				const onError = mock(() => {});
				const events = extractEvents(textMessageEvent);

				await routeEvents(events, { onError, onText }, { logErrors: false });

				expect(onError).toHaveBeenCalledOnce();
				expect(onError.mock.calls[0][0]).toBe(error);
			});
		});

		describe("WebhookRouter class", () => {
			it("should create router instance", () => {
				const router = createWebhookRouter();
				expect(router).toBeDefined();
			});

			it("should chain handler registrations", () => {
				const router = createWebhookRouter()
					.onText(() => {})
					.onMedia(() => {})
					.onStatus(() => {});

				expect(router).toBeDefined();
			});

			it("should route events via instance method", async () => {
				const onText = mock(() => {});
				const router = createWebhookRouter().onText(onText);
				const events = extractEvents(textMessageEvent);

				await router.route(events);

				expect(onText).toHaveBeenCalledOnce();
			});

			it("should route single event via routeOne", async () => {
				const onText = mock(() => {});
				const router = createWebhookRouter().onText(onText);
				const events = extractEvents(textMessageEvent);

				await router.routeOne(events[0]);

				expect(onText).toHaveBeenCalledOnce();
			});

			it("should call onUnknown for unrecognized event types", async () => {
				const onUnknown = mock(() => {});
				const router = createWebhookRouter().onUnknown(onUnknown);

				// Create a mock event with unknown type - using unknown cast for intentional invalid test data
				const unknownEvent = {
					type: "unknown" as unknown as WebhookEvent["type"],
				};
				await router.routeOne(unknownEvent);

				expect(onUnknown).toHaveBeenCalledOnce();
			});
		});
	});
});
