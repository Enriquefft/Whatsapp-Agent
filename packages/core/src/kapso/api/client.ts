/**
 * Kapso API Client
 * SDK-based client wrapping @kapso/whatsapp-cloud-api
 * Maintains backward compatibility with old interface
 */

import type { KapsoClient as SDKClient } from "../client/index.js";
import {
	KapsoApiError as SDKError,
	createKapsoClient as createSDKClient,
} from "../client/index.js";
import type {
	KapsoApiConfig,
	MediaInfoResponse,
	MediaUploadOptions,
	MediaUploadResponse,
	SendMessageOptions,
	SendMessageResponse,
} from "./types.js";

/**
 * Re-export KapsoApiError from SDK
 */
export { KapsoApiError } from "../client/errors.js";

/**
 * Kapso API client
 * Wraps SDK client with old interface for backward compatibility
 */
export class KapsoApiClient {
	public readonly config: Required<KapsoApiConfig>;
	private sdk: SDKClient;

	constructor(config: KapsoApiConfig) {
		this.config = {
			baseUrl: config.baseUrl || "https://api.kapso.ai/meta/whatsapp",
			debug: config.debug || false,
			timeout: config.timeout || 30000,
			...config,
		};

		// Create SDK client
		this.sdk = createSDKClient({
			kapsoApiKey: config.accessToken, // Old accessToken becomes kapsoApiKey
			baseUrl: this.config.baseUrl,
			timeout: this.config.timeout,
			debug: this.config.debug,
		});

		// Set phone number ID globally
		this.sdk.setPhoneNumberId(config.phoneNumberId);
	}

	/**
	 * Make API request (kept for compatibility but not used)
	 * @deprecated Internal method, use SDK methods instead
	 */
	public async request<T>(
		_method: string,
		_endpoint: string,
		_body?: unknown,
		_headers?: Record<string, string>,
	): Promise<T> {
		throw new Error(
			"Direct request() method is deprecated. Use specific SDK methods instead.",
		);
	}

	/**
	 * Send generic message
	 */
	async sendMessage(
		_message: unknown,
		_options?: SendMessageOptions,
	): Promise<SendMessageResponse> {
		throw new Error(
			"sendMessage() is deprecated. Use specific methods like sendText(), sendImage(), etc.",
		);
	}

	/**
	 * Send text message
	 */
	async sendText(
		to: string,
		text: string,
		options?: { previewUrl?: boolean; context?: string },
	): Promise<SendMessageResponse> {
		try {
			return await this.sdk.sendText(to, text, options);
		} catch (error) {
			throw SDKError.fromSDKError(error);
		}
	}

	/**
	 * Send image message
	 */
	async sendImage(
		to: string,
		media: { id?: string; link?: string; caption?: string },
		options?: { context?: string },
	): Promise<SendMessageResponse> {
		try {
			return await this.sdk.sendImage(to, media, options);
		} catch (error) {
			throw SDKError.fromSDKError(error);
		}
	}

	/**
	 * Send video message
	 */
	async sendVideo(
		to: string,
		media: { id?: string; link?: string; caption?: string },
		options?: { context?: string },
	): Promise<SendMessageResponse> {
		try {
			return await this.sdk.sendVideo(to, media, options);
		} catch (error) {
			throw SDKError.fromSDKError(error);
		}
	}

	/**
	 * Send audio message
	 */
	async sendAudio(
		to: string,
		media: { id?: string; link?: string },
		options?: { context?: string },
	): Promise<SendMessageResponse> {
		try {
			return await this.sdk.sendAudio(to, media, options);
		} catch (error) {
			throw SDKError.fromSDKError(error);
		}
	}

	/**
	 * Send document message
	 */
	async sendDocument(
		to: string,
		media: { id?: string; link?: string; caption?: string; filename?: string },
		options?: { context?: string },
	): Promise<SendMessageResponse> {
		try {
			return await this.sdk.sendDocument(to, media, options);
		} catch (error) {
			throw SDKError.fromSDKError(error);
		}
	}

	/**
	 * Send location message
	 */
	async sendLocation(
		to: string,
		coords: {
			latitude: number;
			longitude: number;
			name?: string;
			address?: string;
		},
		options?: { context?: string },
	): Promise<SendMessageResponse> {
		try {
			return await this.sdk.sendLocation(to, coords, options);
		} catch (error) {
			throw SDKError.fromSDKError(error);
		}
	}

	/**
	 * Send interactive buttons message
	 */
	async sendButtons(
		to: string,
		body: string,
		buttons: Array<{ id: string; title: string }>,
		options?: {
			header?: string;
			footer?: string;
			context?: string;
		},
	): Promise<SendMessageResponse> {
		try {
			return await this.sdk.sendButtons(to, body, buttons, options);
		} catch (error) {
			throw SDKError.fromSDKError(error);
		}
	}

	/**
	 * Send interactive list message
	 */
	async sendList(
		to: string,
		body: string,
		buttonText: string,
		sections: Array<{
			title?: string;
			rows: Array<{ id: string; title: string; description?: string }>;
		}>,
		options?: {
			header?: string;
			footer?: string;
			context?: string;
		},
	): Promise<SendMessageResponse> {
		try {
			return await this.sdk.sendList(to, body, buttonText, sections, options);
		} catch (error) {
			throw SDKError.fromSDKError(error);
		}
	}

	/**
	 * Mark message as read
	 */
	async markAsRead(messageId: string): Promise<{ success: boolean }> {
		try {
			return await this.sdk.markAsRead(messageId);
		} catch (error) {
			throw SDKError.fromSDKError(error);
		}
	}

	/**
	 * Upload media file
	 */
	async uploadMedia(options: MediaUploadOptions): Promise<MediaUploadResponse> {
		try {
			const result = await this.sdk.uploadMedia(options.file, options.mimeType);
			return { id: result.id };
		} catch (error) {
			throw SDKError.fromSDKError(error);
		}
	}

	/**
	 * Get media info and download URL
	 */
	async getMediaInfo(mediaId: string): Promise<MediaInfoResponse> {
		try {
			const info = await this.sdk.getMediaInfo(mediaId);
			return {
				id: mediaId,
				messaging_product: "whatsapp",
				url: info.url,
				mime_type: info.mimeType,
				sha256: info.sha256,
				file_size: info.fileSize,
			};
		} catch (error) {
			throw SDKError.fromSDKError(error);
		}
	}

	/**
	 * Download media file
	 */
	async downloadMedia(mediaId: string): Promise<Blob> {
		try {
			return await this.sdk.downloadMedia(mediaId);
		} catch (error) {
			throw SDKError.fromSDKError(error);
		}
	}
}

/**
 * Create Kapso API client
 *
 * @example
 * const client = createKapsoClient({
 *   accessToken: process.env.KAPSO_ACCESS_TOKEN!,
 *   phoneNumberId: process.env.KAPSO_PHONE_NUMBER_ID!,
 * });
 *
 * await client.sendText("1234567890", "Hello from WhatsAgent!");
 */
export function createKapsoClient(config: KapsoApiConfig): KapsoApiClient {
	return new KapsoApiClient(config);
}
