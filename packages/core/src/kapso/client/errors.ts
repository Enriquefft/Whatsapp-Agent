/**
 * Error handling for Kapso SDK integration
 * Maps SDK errors to WhatsAgent format for backward compatibility
 */

import type { ApiErrorResponse } from "./types.js";

/**
 * Kapso API error
 * Compatible with WhatsAgent's existing error handling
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

	/**
	 * Create from API error response
	 */
	static fromResponse(response: ApiErrorResponse): KapsoApiError {
		return new KapsoApiError(
			response.error.message,
			response.error.code,
			response.error.type,
			response.error.fbtrace_id,
		);
	}

	/**
	 * Create from SDK error
	 * Maps SDK error format to WhatsAgent format
	 */
	static fromSDKError(error: unknown): KapsoApiError {
		// SDK error format: { error: { message, code, type, fbtrace_id? } }
		if (
			typeof error === "object" &&
			error !== null &&
			"error" in error &&
			typeof error.error === "object" &&
			error.error !== null
		) {
			const err = error.error as {
				message?: string;
				code?: number;
				type?: string;
				fbtrace_id?: string;
			};

			return new KapsoApiError(
				err.message ?? "Unknown API error",
				err.code ?? 0,
				err.type ?? "unknown",
				err.fbtrace_id,
			);
		}

		// Handle Error instances
		if (error instanceof Error) {
			return new KapsoApiError(error.message, 0, "client_error");
		}

		// Fallback for unknown error format
		return new KapsoApiError(
			String(error),
			0,
			"unknown_error",
		);
	}

	/**
	 * Convert to API error response format
	 */
	toResponse(): ApiErrorResponse {
		const error: {
			message: string;
			code: number;
			type: string;
			fbtrace_id?: string;
		} = {
			message: this.message,
			code: this.code,
			type: this.type,
		};

		// Only include fbtrace_id if it's defined (exactOptionalPropertyTypes compliance)
		if (this.fbtrace_id !== undefined) {
			error.fbtrace_id = this.fbtrace_id;
		}

		return { error };
	}
}

/**
 * Type guard for API error response
 */
export function isApiErrorResponse(data: unknown): data is ApiErrorResponse {
	return typeof data === "object" && data !== null && "error" in data;
}
