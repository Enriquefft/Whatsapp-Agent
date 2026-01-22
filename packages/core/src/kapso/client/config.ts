/**
 * Kapso SDK Configuration Builder
 * Converts WhatsAgent configuration to SDK format
 */

import type { WhatsAppClientConfig } from "@kapso/whatsapp-cloud-api";

/**
 * WhatsAgent Kapso client configuration
 * Uses Kapso proxy with API key
 */
export interface KapsoClientConfig {
	/**
	 * Kapso API key from dashboard
	 * Replaces accessToken + phoneNumberId (breaking change)
	 */
	kapsoApiKey: string;

	/**
	 * Base URL for Kapso proxy API
	 * @default "https://api.kapso.ai/meta/whatsapp"
	 */
	baseUrl?: string;

	/**
	 * Request timeout in milliseconds
	 * @default 30000
	 */
	timeout?: number;

	/**
	 * Enable debug logging
	 * @default false
	 */
	debug?: boolean;
}

/**
 * Default configuration values
 */
export const DEFAULT_CONFIG = {
	baseUrl: "https://api.kapso.ai/meta/whatsapp",
	timeout: 30000,
	debug: false,
} as const;

/**
 * Convert WhatsAgent config to SDK config
 * @param config - WhatsAgent Kapso configuration
 * @returns SDK-compatible configuration
 */
export function toSDKConfig(config: KapsoClientConfig): WhatsAppClientConfig {
	return {
		baseUrl: config.baseUrl ?? DEFAULT_CONFIG.baseUrl,
		kapsoApiKey: config.kapsoApiKey,
	};
}

/**
 * Validate Kapso client configuration
 * @throws Error if configuration is invalid
 */
export function validateConfig(config: KapsoClientConfig): void {
	if (!config.kapsoApiKey) {
		throw new Error(
			"kapsoApiKey is required. Get it from Kapso dashboard: https://kapso.ai/dashboard",
		);
	}

	if (config.kapsoApiKey.trim().length === 0) {
		throw new Error("kapsoApiKey cannot be empty");
	}

	if (config.baseUrl && !config.baseUrl.startsWith("http")) {
		throw new Error(`Invalid baseUrl: ${config.baseUrl}. Must be a valid HTTP(S) URL`);
	}

	if (config.timeout !== undefined && config.timeout <= 0) {
		throw new Error(`Invalid timeout: ${config.timeout}. Must be greater than 0`);
	}
}
