/**
 * Type mappings between WhatsAgent and Kapso SDK
 * Re-exports SDK types and provides backward compatibility
 */

// Re-export SDK types that exist
export type {
	WhatsAppClientConfig,
	SendMessageResponse,
	MediaUploadResponse,
	MediaMetadataResponse,
	MetaMessage,
} from "@kapso/whatsapp-cloud-api";

/**
 * Media input - can be media ID or URL
 */
export interface MediaInput {
	/** Media ID from previous upload */
	id?: string;
	/** Public URL to media file */
	link?: string;
	/** Caption for image/video/document */
	caption?: string;
	/** Filename for document */
	filename?: string;
}

/**
 * Send message options
 */
export interface SendOptions {
	/** Reply to this message ID */
	context?: string;
}

/**
 * Text message options
 */
export interface SendTextOptions extends SendOptions {
	/** Enable URL preview */
	previewUrl?: boolean;
}

/**
 * Media message options
 */
export interface MediaOptions extends SendOptions {
	/** Caption for media */
	caption?: string;
	/** Filename for document */
	filename?: string;
}

/**
 * Location coordinates
 */
export interface LocationCoords {
	latitude: number;
	longitude: number;
	name?: string;
	address?: string;
}

/**
 * Interactive button
 */
export interface Button {
	id: string;
	title: string;
}

/**
 * Interactive list section
 */
export interface Section {
	title?: string;
	rows: Array<{
		id: string;
		title: string;
		description?: string;
	}>;
}

/**
 * Interactive message options
 */
export interface InteractiveOptions extends SendOptions {
	header?: string;
	footer?: string;
}

/**
 * Pagination options for message history
 */
export interface PaginationOptions {
	limit?: number;
	before?: string;
	after?: string;
}

/**
 * Conversation response from Kapso API
 */
export interface ConversationResponse {
	id: string;
	contact_name?: string;
	phone_number?: string;
	phone_number_id?: string;
	created_at: string;
	updated_at: string;
	metadata?: Record<string, unknown>;
}

/**
 * Message history response
 */
export interface MessageHistoryResponse {
	messages: Array<{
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
	}>;
	paging?: {
		cursors?: {
			before?: string;
			after?: string;
		};
	} | undefined;
}

/**
 * Contact response from Kapso API
 */
export interface ContactResponse {
	wa_id: string;
	profile: {
		name: string;
	};
}

/**
 * WhatsAgent-compatible API error response
 * Maps SDK errors to WhatsAgent format
 */
export interface ApiErrorResponse {
	error: {
		message: string;
		code: number;
		type: string;
		fbtrace_id?: string;
	};
}
