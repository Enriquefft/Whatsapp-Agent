/**
 * Kapso API Client
 * Client for sending messages via WhatsApp Business Platform API
 */

import type {
	ApiErrorResponse,
	AudioMessage,
	DocumentMessage,
	ImageMessage,
	InteractiveButtonsMessage,
	InteractiveListMessage,
	KapsoApiConfig,
	LocationMessage,
	MediaInfoResponse,
	MediaUploadOptions,
	MediaUploadResponse,
	OutgoingMessage,
	SendMessageOptions,
	SendMessageResponse,
	TextMessage,
	VideoMessage,
} from "./types.js";

/**
 * Type guard for API error response
 */
function isApiErrorResponse(data: unknown): data is ApiErrorResponse {
	return typeof data === "object" && data !== null && "error" in data;
}

/**
 * Kapso API error
 */
export class KapsoApiError extends Error {
	constructor(
		message: string,
		public readonly code: number,
		public readonly type: string,
		public readonly fbtrace_id?: string,
	) {
		super(message);
		this.name = "KapsoApiError";
		Error.captureStackTrace(this, this.constructor);
	}

	static fromResponse(response: ApiErrorResponse): KapsoApiError {
		return new KapsoApiError(
			response.error.message,
			response.error.code,
			response.error.type,
			response.error.fbtrace_id,
		);
	}
}

/**
 * Kapso API client
 */
export class KapsoApiClient {
	private config: Required<KapsoApiConfig>;

	constructor(config: KapsoApiConfig) {
		this.config = {
			baseUrl: config.baseUrl || "https://graph.facebook.com/v21.0",
			debug: config.debug || false,
			timeout: config.timeout || 30000,
			...config,
		};
	}

	/**
	 * Make API request
	 */
	private async request<T>(
		method: string,
		endpoint: string,
		body?: unknown,
		headers?: Record<string, string>,
	): Promise<T> {
		const url = `${this.config.baseUrl}/${endpoint}`;

		if (this.config.debug) {
			console.log(`[KapsoAPI] ${method} ${url}`);
			if (body) console.log("[KapsoAPI] Body:", JSON.stringify(body, null, 2));
		}

		const controller = new AbortController();
		const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);

		try {
			const response = await fetch(url, {
				body: body ? JSON.stringify(body) : undefined,
				headers: {
					Authorization: `Bearer ${this.config.accessToken}`,
					"Content-Type": "application/json",
					...headers,
				},
				method,
				signal: controller.signal,
			});

			clearTimeout(timeoutId);

			const data = await response.json();

			if (!response.ok) {
				if (isApiErrorResponse(data)) {
					throw KapsoApiError.fromResponse(data);
				}
				throw new KapsoApiError("Unknown API error", 0, "unknown");
			}

			if (this.config.debug) {
				console.log("[KapsoAPI] Response:", JSON.stringify(data, null, 2));
			}

			return data as T;
		} catch (error) {
			clearTimeout(timeoutId);

			if (error instanceof KapsoApiError) {
				throw error;
			}

			if (error instanceof Error) {
				if (error.name === "AbortError") {
					throw new Error(`Request timeout after ${this.config.timeout}ms`);
				}
				throw new Error(`Request failed: ${error.message}`);
			}

			throw new Error("Unknown request error");
		}
	}

	/**
	 * Send message
	 */
	async sendMessage(
		message: OutgoingMessage,
		options?: SendMessageOptions,
	): Promise<SendMessageResponse> {
		const payload = options?.context
			? {
					...message,
					context: { message_id: options.context },
				}
			: message;

		return this.request<SendMessageResponse>(
			"POST",
			`${this.config.phoneNumberId}/messages`,
			payload,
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
		const textContent: TextMessage['text'] = {
			body: text,
		};
		if (options?.previewUrl !== undefined) {
			textContent.preview_url = options.previewUrl;
		}
		const message: TextMessage = {
			messaging_product: "whatsapp",
			recipient_type: "individual",
			text: textContent,
			to,
			type: "text",
		};

		const sendOptions: SendMessageOptions = {};
		if (options?.context !== undefined) {
			sendOptions.context = options.context;
		}
		return this.sendMessage(message, sendOptions);
	}

	/**
	 * Send image message
	 */
	async sendImage(
		to: string,
		media: { id?: string; link?: string; caption?: string },
		options?: { context?: string },
	): Promise<SendMessageResponse> {
		const message: ImageMessage = {
			image: media,
			messaging_product: "whatsapp",
			recipient_type: "individual",
			to,
			type: "image",
		};

		const sendOptions: SendMessageOptions = {};
		if (options?.context !== undefined) {
			sendOptions.context = options.context;
		}
		return this.sendMessage(message, sendOptions);
	}

	/**
	 * Send video message
	 */
	async sendVideo(
		to: string,
		media: { id?: string; link?: string; caption?: string },
		options?: { context?: string },
	): Promise<SendMessageResponse> {
		const message: VideoMessage = {
			messaging_product: "whatsapp",
			recipient_type: "individual",
			to,
			type: "video",
			video: media,
		};

		const sendOptions: SendMessageOptions = {};
		if (options?.context !== undefined) {
			sendOptions.context = options.context;
		}
		return this.sendMessage(message, sendOptions);
	}

	/**
	 * Send audio message
	 */
	async sendAudio(
		to: string,
		media: { id?: string; link?: string },
		options?: { context?: string },
	): Promise<SendMessageResponse> {
		const message: AudioMessage = {
			audio: media,
			messaging_product: "whatsapp",
			recipient_type: "individual",
			to,
			type: "audio",
		};

		const sendOptions: SendMessageOptions = {};
		if (options?.context !== undefined) {
			sendOptions.context = options.context;
		}
		return this.sendMessage(message, sendOptions);
	}

	/**
	 * Send document message
	 */
	async sendDocument(
		to: string,
		media: { id?: string; link?: string; caption?: string; filename?: string },
		options?: { context?: string },
	): Promise<SendMessageResponse> {
		const message: DocumentMessage = {
			document: media,
			messaging_product: "whatsapp",
			recipient_type: "individual",
			to,
			type: "document",
		};

		const sendOptions: SendMessageOptions = {};
		if (options?.context !== undefined) {
			sendOptions.context = options.context;
		}
		return this.sendMessage(message, sendOptions);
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
		const message: LocationMessage = {
			location: coords,
			messaging_product: "whatsapp",
			recipient_type: "individual",
			to,
			type: "location",
		};

		const sendOptions: SendMessageOptions = {};
		if (options?.context !== undefined) {
			sendOptions.context = options.context;
		}
		return this.sendMessage(message, sendOptions);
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
		if (buttons.length > 3) {
			throw new Error("Maximum 3 buttons allowed");
		}

		const message: InteractiveButtonsMessage = {
			interactive: {
				action: {
					buttons: buttons.map((btn) => ({
						reply: {
							id: btn.id,
							title: btn.title,
						},
						type: "reply" as const,
					})),
				},
				body: { text: body },
				type: "button",
			},
			messaging_product: "whatsapp",
			recipient_type: "individual",
			to,
			type: "interactive",
		};

		if (options?.header) {
			message.interactive.header = {
				text: options.header,
				type: "text",
			};
		}

		if (options?.footer) {
			message.interactive.footer = {
				text: options.footer,
			};
		}

		const sendOptions: SendMessageOptions = {};
		if (options?.context !== undefined) {
			sendOptions.context = options.context;
		}
		return this.sendMessage(message, sendOptions);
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
		if (sections.length > 10) {
			throw new Error("Maximum 10 sections allowed");
		}

		const message: InteractiveListMessage = {
			interactive: {
				action: {
					button: buttonText,
					sections,
				},
				body: { text: body },
				type: "list",
			},
			messaging_product: "whatsapp",
			recipient_type: "individual",
			to,
			type: "interactive",
		};

		if (options?.header) {
			message.interactive.header = {
				text: options.header,
				type: "text",
			};
		}

		if (options?.footer) {
			message.interactive.footer = {
				text: options.footer,
			};
		}

		const sendOptions: SendMessageOptions = {};
		if (options?.context !== undefined) {
			sendOptions.context = options.context;
		}
		return this.sendMessage(message, sendOptions);
	}

	/**
	 * Mark message as read
	 */
	async markAsRead(messageId: string): Promise<{ success: boolean }> {
		return this.request<{ success: boolean }>(
			"POST",
			`${this.config.phoneNumberId}/messages`,
			{
				message_id: messageId,
				messaging_product: "whatsapp",
				status: "read",
			},
		);
	}

	/**
	 * Upload media file
	 */
	async uploadMedia(options: MediaUploadOptions): Promise<MediaUploadResponse> {
		const formData = new FormData();
		formData.append("messaging_product", "whatsapp");
		formData.append("type", options.mimeType);

		if (options.file instanceof Buffer) {
			const blob = new Blob([options.file], { type: options.mimeType });
			formData.append("file", blob, options.filename || "file");
		} else {
			// File extends Blob, so cast to Blob for FormData compatibility
			formData.append("file", options.file as Blob, options.filename);
		}

		const url = `${this.config.baseUrl}/${this.config.phoneNumberId}/media`;

		const response = await fetch(url, {
			body: formData,
			headers: {
				Authorization: `Bearer ${this.config.accessToken}`,
			},
			method: "POST",
		});

		const data = await response.json();

		if (!response.ok) {
			const error = data as ApiErrorResponse;
			throw KapsoApiError.fromResponse(error);
		}

		return data as MediaUploadResponse;
	}

	/**
	 * Get media info and download URL
	 */
	async getMediaInfo(mediaId: string): Promise<MediaInfoResponse> {
		return this.request<MediaInfoResponse>("GET", mediaId);
	}

	/**
	 * Download media file
	 */
	async downloadMedia(mediaId: string): Promise<Blob> {
		const info = await this.getMediaInfo(mediaId);

		const response = await fetch(info.url, {
			headers: {
				Authorization: `Bearer ${this.config.accessToken}`,
			},
		});

		if (!response.ok) {
			throw new Error(`Failed to download media: ${response.statusText}`);
		}

		return response.blob();
	}
}

/**
 * Create Kapso API client instance
 *
 * @example
 * const client = createKapsoClient({
 *   accessToken: process.env.KAPSO_ACCESS_TOKEN!,
 *   phoneNumberId: process.env.KAPSO_PHONE_NUMBER_ID!,
 * });
 *
 * // Send text message
 * await client.sendText("1234567890", "Hello from WhatsAgent!");
 *
 * // Send buttons
 * await client.sendButtons(
 *   "1234567890",
 *   "Choose an option:",
 *   [
 *     { id: "opt1", title: "Option 1" },
 *     { id: "opt2", title: "Option 2" },
 *   ]
 * );
 */
export function createKapsoClient(config: KapsoApiConfig): KapsoApiClient {
	return new KapsoApiClient(config);
}
