/**
 * Kapso SDK Wrapper
 * Maps WhatsAgent API to @kapso/whatsapp-cloud-api SDK
 */

import { WhatsAppClient } from "@kapso/whatsapp-cloud-api";
import type {
	KapsoClientConfig,
} from "./config.js";
import { toSDKConfig, validateConfig } from "./config.js";
import { KapsoApiError } from "./errors.js";
import type {
	Button,
	ContactResponse,
	ConversationResponse,
	LocationCoords,
	MediaInput,
	MediaOptions,
	MessageHistoryResponse,
	PaginationOptions,
	Section,
	SendMessageResponse,
	SendOptions,
	SendTextOptions,
} from "./types.js";

/**
 * Kapso client wrapper for WhatsApp Business API
 * Wraps @kapso/whatsapp-cloud-api with WhatsAgent-compatible interface
 */
export class KapsoClient {
	private sdk: WhatsAppClient;
	private config: KapsoClientConfig;
	private phoneNumberId?: string;

	constructor(config: KapsoClientConfig) {
		validateConfig(config);
		this.config = config;
		this.sdk = new WhatsAppClient(toSDKConfig(config));

		if (this.config.debug) {
			console.log("[KapsoClient] Initialized with Kapso proxy mode");
		}
	}

	/**
	 * Set phone number ID for subsequent operations
	 * Required for SDK operations as it doesn't store this globally
	 */
	setPhoneNumberId(phoneNumberId: string): void {
		this.phoneNumberId = phoneNumberId;
	}

	/**
	 * Get current phone number ID
	 */
	getPhoneNumberId(): string {
		if (!this.phoneNumberId) {
			throw new Error(
				"Phone number ID not set. Call setPhoneNumberId() first or pass it in each method.",
			);
		}
		return this.phoneNumberId;
	}

	/**
	 * Send text message
	 */
	async sendText(
		to: string,
		text: string,
		options?: SendTextOptions & { phoneNumberId?: string },
	): Promise<SendMessageResponse> {
		try {
			const phoneNumberId = options?.phoneNumberId ?? this.getPhoneNumberId();

			return await this.sdk.messages.sendText({
				phoneNumberId,
				to,
				body: text,
				previewUrl: options?.previewUrl,
				contextMessageId: options?.context,
			});
		} catch (error) {
			throw KapsoApiError.fromSDKError(error);
		}
	}

	/**
	 * Send image message
	 */
	async sendImage(
		to: string,
		media: MediaInput,
		options?: MediaOptions & { phoneNumberId?: string },
	): Promise<SendMessageResponse> {
		try {
			const phoneNumberId = options?.phoneNumberId ?? this.getPhoneNumberId();

			return await this.sdk.messages.sendImage({
				phoneNumberId,
				to,
				image: {
					id: media.id,
					link: media.link,
					caption: media.caption ?? options?.caption,
				},
				contextMessageId: options?.context,
			});
		} catch (error) {
			throw KapsoApiError.fromSDKError(error);
		}
	}

	/**
	 * Send video message
	 */
	async sendVideo(
		to: string,
		media: MediaInput,
		options?: MediaOptions & { phoneNumberId?: string },
	): Promise<SendMessageResponse> {
		try {
			const phoneNumberId = options?.phoneNumberId ?? this.getPhoneNumberId();

			return await this.sdk.messages.sendVideo({
				phoneNumberId,
				to,
				video: {
					id: media.id,
					link: media.link,
					caption: media.caption ?? options?.caption,
				},
				contextMessageId: options?.context,
			});
		} catch (error) {
			throw KapsoApiError.fromSDKError(error);
		}
	}

	/**
	 * Send audio message
	 */
	async sendAudio(
		to: string,
		media: MediaInput,
		options?: SendOptions & { phoneNumberId?: string },
	): Promise<SendMessageResponse> {
		try {
			const phoneNumberId = options?.phoneNumberId ?? this.getPhoneNumberId();

			return await this.sdk.messages.sendAudio({
				phoneNumberId,
				to,
				audio: {
					id: media.id,
					link: media.link,
				},
				contextMessageId: options?.context,
			});
		} catch (error) {
			throw KapsoApiError.fromSDKError(error);
		}
	}

	/**
	 * Send document message
	 */
	async sendDocument(
		to: string,
		media: MediaInput,
		options?: MediaOptions & { phoneNumberId?: string },
	): Promise<SendMessageResponse> {
		try {
			const phoneNumberId = options?.phoneNumberId ?? this.getPhoneNumberId();

			return await this.sdk.messages.sendDocument({
				phoneNumberId,
				to,
				document: {
					id: media.id,
					link: media.link,
					caption: media.caption ?? options?.caption,
					filename: media.filename ?? options?.filename,
				},
				contextMessageId: options?.context,
			});
		} catch (error) {
			throw KapsoApiError.fromSDKError(error);
		}
	}

	/**
	 * Send location message
	 */
	async sendLocation(
		to: string,
		coords: LocationCoords,
		options?: SendOptions & { phoneNumberId?: string },
	): Promise<SendMessageResponse> {
		try {
			const phoneNumberId = options?.phoneNumberId ?? this.getPhoneNumberId();

			return await this.sdk.messages.sendLocation({
				phoneNumberId,
				to,
				location: {
					latitude: coords.latitude,
					longitude: coords.longitude,
					name: coords.name,
					address: coords.address,
				},
				contextMessageId: options?.context,
			});
		} catch (error) {
			throw KapsoApiError.fromSDKError(error);
		}
	}

	/**
	 * Send interactive buttons message
	 */
	async sendButtons(
		to: string,
		body: string,
		buttons: Array<Button>,
		options?: {
			header?: string;
			footer?: string;
			context?: string;
			phoneNumberId?: string;
		},
	): Promise<SendMessageResponse> {
		if (buttons.length > 3) {
			throw new Error("Maximum 3 buttons allowed");
		}

		try {
			const phoneNumberId = options?.phoneNumberId ?? this.getPhoneNumberId();

			return await this.sdk.messages.sendInteractiveButtons({
				phoneNumberId,
				to,
				bodyText: body,
				buttons: buttons.map((btn) => ({
					id: btn.id,
					title: btn.title,
				})),
				header: options?.header
					? {
							type: "text" as const,
							text: options.header,
						}
					: undefined,
				footerText: options?.footer,
				contextMessageId: options?.context,
			});
		} catch (error) {
			throw KapsoApiError.fromSDKError(error);
		}
	}

	/**
	 * Send interactive list message
	 */
	async sendList(
		to: string,
		body: string,
		buttonText: string,
		sections: Array<Section>,
		options?: {
			header?: string;
			footer?: string;
			context?: string;
			phoneNumberId?: string;
		},
	): Promise<SendMessageResponse> {
		if (sections.length > 10) {
			throw new Error("Maximum 10 sections allowed");
		}

		try {
			const phoneNumberId = options?.phoneNumberId ?? this.getPhoneNumberId();

			return await this.sdk.messages.sendInteractiveList({
				phoneNumberId,
				to,
				bodyText: body,
				buttonText,
				sections,
				header: options?.header
					? {
							type: "text" as const,
							text: options.header,
						}
					: undefined,
				footerText: options?.footer,
				contextMessageId: options?.context,
			});
		} catch (error) {
			throw KapsoApiError.fromSDKError(error);
		}
	}

	/**
	 * Mark message as read
	 */
	async markAsRead(
		messageId: string,
		options?: { phoneNumberId?: string },
	): Promise<{ success: boolean }> {
		try {
			const phoneNumberId = options?.phoneNumberId ?? this.getPhoneNumberId();

			const result = await this.sdk.messages.markRead({
				phoneNumberId,
				messageId,
			});

			return { success: result.success };
		} catch (error) {
			throw KapsoApiError.fromSDKError(error);
		}
	}

	/**
	 * Upload media file
	 */
	async uploadMedia(
		file: Buffer | Blob,
		mimeType: string,
		options?: { phoneNumberId?: string },
	): Promise<{ id: string }> {
		try {
			const phoneNumberId = options?.phoneNumberId ?? this.getPhoneNumberId();

			const result = await this.sdk.media.upload({
				phoneNumberId,
				type: mimeType,
				file,
			});

			return { id: result.id };
		} catch (error) {
			throw KapsoApiError.fromSDKError(error);
		}
	}

	/**
	 * Get media info and download URL
	 */
	async getMediaInfo(
		mediaId: string,
	): Promise<{ url: string; mimeType: string; sha256: string; fileSize: number }> {
		try {
			const result = await this.sdk.media.get({ mediaId });

			return {
				url: result.url,
				mimeType: result.mimeType,
				sha256: result.sha256,
				fileSize: Number.parseInt(result.fileSize, 10),
			};
		} catch (error) {
			throw KapsoApiError.fromSDKError(error);
		}
	}

	/**
	 * Download media file
	 */
	async downloadMedia(mediaId: string): Promise<Blob> {
		try {
			const result = await this.sdk.media.download({
				mediaId,
				as: "blob",
			});

			// SDK returns ArrayBuffer | Blob | Response depending on 'as' parameter
			if (result instanceof Blob) {
				return result;
			}

			// Convert ArrayBuffer to Blob if needed
			if (result instanceof ArrayBuffer) {
				return new Blob([result]);
			}

			throw new Error("Unexpected download result type");
		} catch (error) {
			throw KapsoApiError.fromSDKError(error);
		}
	}

	/**
	 * Get conversation details (Kapso-specific)
	 */
	async getConversation(conversationId: string): Promise<ConversationResponse> {
		try {
			const result = await this.sdk.conversations.get({ conversationId });

			// Build conversation object conditionally to satisfy exactOptionalPropertyTypes
			const conversation: ConversationResponse = {
				id: result.id,
				created_at: String(result["createdAt"]),
				updated_at: String(result["updatedAt"]),
			};

			const contactName = result["contactName"] as string | undefined;
			if (contactName !== undefined) {
				conversation.contact_name = contactName;
			}

			if (result.phoneNumber !== undefined) {
				conversation.phone_number = result.phoneNumber;
			}

			if (result.phoneNumberId !== undefined) {
				conversation.phone_number_id = result.phoneNumberId;
			}

			const metadata = result["kapso"] as Record<string, unknown> | undefined;
			if (metadata !== undefined) {
				conversation.metadata = metadata;
			}

			return conversation;
		} catch (error) {
			throw KapsoApiError.fromSDKError(error);
		}
	}

	/**
	 * Get message history for conversation (Kapso-specific)
	 */
	async getMessageHistory(
		conversationId: string,
		options?: PaginationOptions & { phoneNumberId?: string },
	): Promise<MessageHistoryResponse> {
		try {
			const phoneNumberId = options?.phoneNumberId ?? this.getPhoneNumberId();

			// Build params object conditionally to satisfy exactOptionalPropertyTypes
			const params: {
				phoneNumberId: string;
				conversationId: string;
				limit?: number;
				after?: string;
				before?: string;
			} = {
				phoneNumberId,
				conversationId,
			};

			if (options?.limit !== undefined) params.limit = options.limit;
			if (options?.after !== undefined) params.after = options.after;
			if (options?.before !== undefined) params.before = options.before;

			const result = await this.sdk.messages.listByConversation(params);

			return {
				messages: result.data.map((msg) => {
					// Build message object conditionally to satisfy exactOptionalPropertyTypes
					const message: {
						id: string;
						from: string;
						timestamp: string;
						type: string;
						text?: { body: string };
						image?: { id: string; caption?: string };
						video?: { id: string; caption?: string };
						audio?: { id: string };
						document?: { id: string; filename?: string; caption?: string };
						location?: {
							latitude: number;
							longitude: number;
							name?: string;
							address?: string;
						};
						interactive?: {
							type: string;
							button_reply?: { id: string; title: string };
							list_reply?: { id: string; title: string; description?: string };
						};
					} = {
						id: msg.id,
						from: msg.from ?? "",
						timestamp: msg.timestamp,
						type: msg.type,
					};

					if (msg.text && msg.text.body) {
						message.text = { body: msg.text.body };
					}
					if (msg.image && msg.image.id) {
						const image: { id: string; caption?: string } = { id: msg.image.id };
						if (msg.image.caption) image.caption = msg.image.caption;
						message.image = image;
					}
					if (msg.video && msg.video.id) {
						const video: { id: string; caption?: string } = { id: msg.video.id };
						if (msg.video.caption) video.caption = msg.video.caption;
						message.video = video;
					}
					if (msg.audio && msg.audio.id) {
						message.audio = { id: msg.audio.id };
					}
					if (msg.document && msg.document.id) {
						const document: { id: string; filename?: string; caption?: string } = {
							id: msg.document.id,
						};
						if (msg.document.filename) document.filename = msg.document.filename;
						if (msg.document.caption) document.caption = msg.document.caption;
						message.document = document;
					}
					if (
						msg.location &&
						typeof msg.location.latitude === "number" &&
						typeof msg.location.longitude === "number"
					) {
						const location: {
							latitude: number;
							longitude: number;
							name?: string;
							address?: string;
						} = {
							latitude: msg.location.latitude,
							longitude: msg.location.longitude,
						};
						if (msg.location.name) location.name = msg.location.name;
						if (msg.location.address) location.address = msg.location.address;
						message.location = location;
					}
					if (msg.interactive && typeof msg.interactive["type"] === "string") {
						message.interactive = msg.interactive as {
							type: string;
							button_reply?: { id: string; title: string };
							list_reply?: { id: string; title: string; description?: string };
						};
					}

					return message;
				}),
				paging:
					result.paging && result.paging.cursors
						? (() => {
								const cursors: { before?: string; after?: string } = {};
								if (result.paging.cursors.before) {
									cursors.before = result.paging.cursors.before;
								}
								if (result.paging.cursors.after) {
									cursors.after = result.paging.cursors.after;
								}
								return { cursors };
							})()
						: undefined,
			};
		} catch (error) {
			throw KapsoApiError.fromSDKError(error);
		}
	}

	/**
	 * Get contact information (Kapso-specific)
	 */
	async getContact(
		phoneNumber: string,
		options?: { phoneNumberId?: string },
	): Promise<ContactResponse> {
		try {
			const phoneNumberId = options?.phoneNumberId ?? this.getPhoneNumberId();

			const result = await this.sdk.contacts.get({
				phoneNumberId,
				waId: phoneNumber,
			});

			return {
				wa_id: result.waId,
				profile: {
					name: result.profileName ?? phoneNumber,
				},
			};
		} catch (error) {
			throw KapsoApiError.fromSDKError(error);
		}
	}

	/**
	 * Get direct access to SDK for advanced usage
	 */
	get raw(): WhatsAppClient {
		return this.sdk;
	}
}

/**
 * Create Kapso client instance
 *
 * @example
 * const client = createKapsoClient({
 *   kapsoApiKey: process.env.KAPSO_API_KEY!,
 * });
 *
 * // Set phone number ID once
 * client.setPhoneNumberId(process.env.KAPSO_PHONE_NUMBER_ID!);
 *
 * // Send messages
 * await client.sendText("1234567890", "Hello from WhatsAgent!");
 *
 * // Or pass phoneNumberId per-call
 * await client.sendText("1234567890", "Hello!", {
 *   phoneNumberId: process.env.KAPSO_PHONE_NUMBER_ID!,
 * });
 */
export function createKapsoClient(config: KapsoClientConfig): KapsoClient {
	return new KapsoClient(config);
}
