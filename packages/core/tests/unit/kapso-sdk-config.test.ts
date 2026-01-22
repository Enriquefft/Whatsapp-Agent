/**
 * Unit tests for Kapso SDK configuration
 */

import { describe, expect, test } from "bun:test";
import {
	DEFAULT_CONFIG,
	type KapsoClientConfig,
	toSDKConfig,
	validateConfig,
} from "../../src/kapso/client/config.js";

describe("Kapso SDK Configuration", () => {
	describe("toSDKConfig", () => {
		test("converts minimal config with defaults", () => {
			const config: KapsoClientConfig = {
				kapsoApiKey: "test-api-key-123",
			};

			const sdkConfig = toSDKConfig(config);

			expect(sdkConfig).toEqual({
				baseUrl: DEFAULT_CONFIG.baseUrl,
				kapsoApiKey: "test-api-key-123",
			});
		});

		test("converts full config with custom values", () => {
			const config: KapsoClientConfig = {
				kapsoApiKey: "test-api-key-456",
				baseUrl: "https://custom.kapso.api/v1",
				timeout: 60000,
				debug: true,
			};

			const sdkConfig = toSDKConfig(config);

			expect(sdkConfig).toEqual({
				baseUrl: "https://custom.kapso.api/v1",
				kapsoApiKey: "test-api-key-456",
			});
		});

		test("uses default baseUrl when not provided", () => {
			const config: KapsoClientConfig = {
				kapsoApiKey: "test-api-key-789",
				timeout: 45000,
			};

			const sdkConfig = toSDKConfig(config);

			expect(sdkConfig.baseUrl).toBe(DEFAULT_CONFIG.baseUrl);
			expect(sdkConfig.kapsoApiKey).toBe("test-api-key-789");
		});
	});

	describe("validateConfig", () => {
		test("accepts valid config", () => {
			const config: KapsoClientConfig = {
				kapsoApiKey: "valid-api-key",
			};

			expect(() => validateConfig(config)).not.toThrow();
		});

		test("throws error when kapsoApiKey is missing", () => {
			const config = {} as KapsoClientConfig;

			expect(() => validateConfig(config)).toThrow(
				"kapsoApiKey is required",
			);
		});

		test("throws error when kapsoApiKey is empty string", () => {
			const config: KapsoClientConfig = {
				kapsoApiKey: "   ",
			};

			expect(() => validateConfig(config)).toThrow(
				"kapsoApiKey cannot be empty",
			);
		});

		test("throws error when baseUrl is invalid", () => {
			const config: KapsoClientConfig = {
				kapsoApiKey: "valid-key",
				baseUrl: "not-a-url",
			};

			expect(() => validateConfig(config)).toThrow(
				"Invalid baseUrl",
			);
		});

		test("throws error when timeout is zero", () => {
			const config: KapsoClientConfig = {
				kapsoApiKey: "valid-key",
				timeout: 0,
			};

			expect(() => validateConfig(config)).toThrow(
				"Invalid timeout",
			);
		});

		test("throws error when timeout is negative", () => {
			const config: KapsoClientConfig = {
				kapsoApiKey: "valid-key",
				timeout: -1000,
			};

			expect(() => validateConfig(config)).toThrow(
				"Invalid timeout",
			);
		});

		test("accepts valid baseUrl with https", () => {
			const config: KapsoClientConfig = {
				kapsoApiKey: "valid-key",
				baseUrl: "https://api.kapso.ai/meta/whatsapp",
			};

			expect(() => validateConfig(config)).not.toThrow();
		});

		test("accepts valid baseUrl with http", () => {
			const config: KapsoClientConfig = {
				kapsoApiKey: "valid-key",
				baseUrl: "http://localhost:3000",
			};

			expect(() => validateConfig(config)).not.toThrow();
		});

		test("accepts valid timeout", () => {
			const config: KapsoClientConfig = {
				kapsoApiKey: "valid-key",
				timeout: 30000,
			};

			expect(() => validateConfig(config)).not.toThrow();
		});
	});

	describe("DEFAULT_CONFIG", () => {
		test("has correct default values", () => {
			expect(DEFAULT_CONFIG.baseUrl).toBe("https://api.kapso.ai/meta/whatsapp");
			expect(DEFAULT_CONFIG.timeout).toBe(30000);
			expect(DEFAULT_CONFIG.debug).toBe(false);
		});
	});
});
