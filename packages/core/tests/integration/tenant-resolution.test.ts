/**
 * T171: Integration test for tenant resolution
 *
 * Tests that the tenant resolver correctly identifies tenants from webhook events.
 * TDD: These tests are written first and should FAIL until implementation is complete.
 */

import { describe, expect, it } from "bun:test";
import type { WebhookEvent } from "../../src/contracts/kapso-webhook.js";
import type { Tenant, TenantResolver } from "../../src/tenant/types.js";
import { createPhoneTenantResolver } from "../../src/tenant/resolvers/phone.js";

// =============================================================================
// Test Fixtures
// =============================================================================

function createMockWebhookEvent(phoneNumberId: string): WebhookEvent {
	return {
		object: "whatsapp_business_account",
		entry: [
			{
				id: "12345",
				changes: [
					{
						field: "messages",
						value: {
							messaging_product: "whatsapp",
							metadata: {
								display_phone_number: "+1234567890",
								phone_number_id: phoneNumberId,
							},
							contacts: [
								{
									wa_id: "1234567890",
									profile: { name: "Test User" },
								},
							],
							messages: [
								{
									id: "msg_123",
									from: "1234567890",
									timestamp: "1234567890",
									type: "text",
									text: { body: "Hello" },
								},
							],
						},
					},
				],
			},
		],
	};
}

function createMockTenant(id: string, phoneNumberId: string): Tenant {
	return {
		id,
		name: `Tenant ${id}`,
		phoneNumberId,
		createdAt: new Date(),
		updatedAt: new Date(),
	};
}

// =============================================================================
// Tenant Resolution Tests
// =============================================================================

describe("Tenant Resolution", () => {
	describe("createPhoneTenantResolver", () => {
		it("should resolve tenant by phone_number_id from webhook", async () => {
			const tenants = new Map<string, Tenant>([
				["tenant_1", createMockTenant("tenant_1", "phone_123")],
				["tenant_2", createMockTenant("tenant_2", "phone_456")],
			]);

			const resolver = createPhoneTenantResolver({
				getTenantByPhoneNumberId: async (phoneNumberId: string) => {
					for (const tenant of tenants.values()) {
						if (tenant.phoneNumberId === phoneNumberId) {
							return tenant;
						}
					}
					return null;
				},
			});

			const webhook = createMockWebhookEvent("phone_123");
			const tenant = await resolver.resolve(webhook);

			expect(tenant).not.toBeNull();
			expect(tenant?.id).toBe("tenant_1");
			expect(tenant?.phoneNumberId).toBe("phone_123");
		});

		it("should return null for unknown phone_number_id", async () => {
			const resolver = createPhoneTenantResolver({
				getTenantByPhoneNumberId: async () => null,
			});

			const webhook = createMockWebhookEvent("unknown_phone");
			const tenant = await resolver.resolve(webhook);

			expect(tenant).toBeNull();
		});

		it("should extract phone_number_id from nested webhook structure", async () => {
			let capturedPhoneNumberId: string | null = null;

			const resolver = createPhoneTenantResolver({
				getTenantByPhoneNumberId: async (phoneNumberId: string) => {
					capturedPhoneNumberId = phoneNumberId;
					return createMockTenant("tenant_1", phoneNumberId);
				},
			});

			const webhook = createMockWebhookEvent("phone_789");
			await resolver.resolve(webhook);

			expect(capturedPhoneNumberId).toBe("phone_789");
		});

		it("should get tenant by ID directly", async () => {
			const tenants = new Map<string, Tenant>([
				["tenant_1", createMockTenant("tenant_1", "phone_123")],
			]);

			const resolver = createPhoneTenantResolver({
				getTenantByPhoneNumberId: async () => null,
				getTenantById: async (id: string) => tenants.get(id) ?? null,
			});

			const tenant = await resolver.getTenant("tenant_1");

			expect(tenant).not.toBeNull();
			expect(tenant?.id).toBe("tenant_1");
		});

		it("should return null for non-existent tenant ID", async () => {
			const resolver = createPhoneTenantResolver({
				getTenantByPhoneNumberId: async () => null,
				getTenantById: async () => null,
			});

			const tenant = await resolver.getTenant("non_existent");

			expect(tenant).toBeNull();
		});
	});

	describe("Edge Cases", () => {
		it("should handle webhook with no messages array", async () => {
			const resolver = createPhoneTenantResolver({
				getTenantByPhoneNumberId: async (phoneNumberId: string) =>
					createMockTenant("tenant_1", phoneNumberId),
			});

			const webhook: WebhookEvent = {
				object: "whatsapp_business_account",
				entry: [
					{
						id: "12345",
						changes: [
							{
								field: "messages",
								value: {
									messaging_product: "whatsapp",
									metadata: {
										display_phone_number: "+1234567890",
										phone_number_id: "phone_123",
									},
									// No messages array - status update only
									statuses: [
										{
											id: "msg_123",
											status: "delivered",
											timestamp: "1234567890",
											recipient_id: "1234567890",
										},
									],
								},
							},
						],
					},
				],
			};

			const tenant = await resolver.resolve(webhook);

			expect(tenant).not.toBeNull();
			expect(tenant?.phoneNumberId).toBe("phone_123");
		});

		it("should handle webhook with multiple entries", async () => {
			const resolver = createPhoneTenantResolver({
				getTenantByPhoneNumberId: async (phoneNumberId: string) =>
					createMockTenant("tenant_1", phoneNumberId),
			});

			const webhook: WebhookEvent = {
				object: "whatsapp_business_account",
				entry: [
					{
						id: "entry_1",
						changes: [
							{
								field: "messages",
								value: {
									messaging_product: "whatsapp",
									metadata: {
										display_phone_number: "+1",
										phone_number_id: "phone_first",
									},
								},
							},
						],
					},
					{
						id: "entry_2",
						changes: [
							{
								field: "messages",
								value: {
									messaging_product: "whatsapp",
									metadata: {
										display_phone_number: "+2",
										phone_number_id: "phone_second",
									},
								},
							},
						],
					},
				],
			};

			// Should resolve using the first entry's phone_number_id
			const tenant = await resolver.resolve(webhook);

			expect(tenant).not.toBeNull();
			expect(tenant?.phoneNumberId).toBe("phone_first");
		});

		it("should handle empty entry array gracefully", async () => {
			const resolver = createPhoneTenantResolver({
				getTenantByPhoneNumberId: async () =>
					createMockTenant("tenant_1", "phone_123"),
			});

			const webhook: WebhookEvent = {
				object: "whatsapp_business_account",
				entry: [],
			};

			const tenant = await resolver.resolve(webhook);

			expect(tenant).toBeNull();
		});

		it("should handle empty changes array gracefully", async () => {
			const resolver = createPhoneTenantResolver({
				getTenantByPhoneNumberId: async () =>
					createMockTenant("tenant_1", "phone_123"),
			});

			const webhook: WebhookEvent = {
				object: "whatsapp_business_account",
				entry: [
					{
						id: "12345",
						changes: [],
					},
				],
			};

			const tenant = await resolver.resolve(webhook);

			expect(tenant).toBeNull();
		});
	});

	describe("Caching", () => {
		it("should cache tenant lookups when caching is enabled", async () => {
			let lookupCount = 0;

			const resolver = createPhoneTenantResolver({
				getTenantByPhoneNumberId: async (phoneNumberId: string) => {
					lookupCount++;
					return createMockTenant("tenant_1", phoneNumberId);
				},
				cache: {
					enabled: true,
					ttlMs: 60000,
				},
			});

			const webhook = createMockWebhookEvent("phone_123");

			// First lookup
			await resolver.resolve(webhook);
			expect(lookupCount).toBe(1);

			// Second lookup should use cache
			await resolver.resolve(webhook);
			expect(lookupCount).toBe(1);
		});

		it("should bypass cache when caching is disabled", async () => {
			let lookupCount = 0;

			const resolver = createPhoneTenantResolver({
				getTenantByPhoneNumberId: async (phoneNumberId: string) => {
					lookupCount++;
					return createMockTenant("tenant_1", phoneNumberId);
				},
				cache: {
					enabled: false,
				},
			});

			const webhook = createMockWebhookEvent("phone_123");

			await resolver.resolve(webhook);
			await resolver.resolve(webhook);

			expect(lookupCount).toBe(2);
		});
	});
});
