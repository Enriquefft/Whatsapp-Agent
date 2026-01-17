/**
 * Kapso API Client
 * Client for sending messages via WhatsApp Business Platform API
 */

import type {
  KapsoApiConfig,
  OutgoingMessage,
  SendMessageResponse,
  SendMessageOptions,
  MediaUploadOptions,
  MediaUploadResponse,
  MediaInfoResponse,
  ApiErrorResponse,
  TextMessage,
  ImageMessage,
  VideoMessage,
  AudioMessage,
  DocumentMessage,
  LocationMessage,
  InteractiveButtonsMessage,
  InteractiveListMessage,
} from "./types.js";

/**
 * Kapso API error
 */
export class KapsoApiError extends Error {
  constructor(
    message: string,
    public readonly code: number,
    public readonly type: string,
    public readonly fbtrace_id?: string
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
      response.error.fbtrace_id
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
      timeout: config.timeout || 30000,
      debug: config.debug || false,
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
    headers?: Record<string, string>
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
        method,
        headers: {
          Authorization: `Bearer ${this.config.accessToken}`,
          "Content-Type": "application/json",
          ...headers,
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      const data = await response.json();

      if (!response.ok) {
        const error = data as ApiErrorResponse;
        throw KapsoApiError.fromResponse(error);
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
    options?: SendMessageOptions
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
      payload
    );
  }

  /**
   * Send text message
   */
  async sendText(
    to: string,
    text: string,
    options?: { previewUrl?: boolean; context?: string }
  ): Promise<SendMessageResponse> {
    const message: TextMessage = {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "text",
      text: {
        body: text,
        preview_url: options?.previewUrl,
      },
    };

    return this.sendMessage(message, { context: options?.context });
  }

  /**
   * Send image message
   */
  async sendImage(
    to: string,
    media: { id?: string; link?: string; caption?: string },
    options?: { context?: string }
  ): Promise<SendMessageResponse> {
    const message: ImageMessage = {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "image",
      image: media,
    };

    return this.sendMessage(message, { context: options?.context });
  }

  /**
   * Send video message
   */
  async sendVideo(
    to: string,
    media: { id?: string; link?: string; caption?: string },
    options?: { context?: string }
  ): Promise<SendMessageResponse> {
    const message: VideoMessage = {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "video",
      video: media,
    };

    return this.sendMessage(message, { context: options?.context });
  }

  /**
   * Send audio message
   */
  async sendAudio(
    to: string,
    media: { id?: string; link?: string },
    options?: { context?: string }
  ): Promise<SendMessageResponse> {
    const message: AudioMessage = {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "audio",
      audio: media,
    };

    return this.sendMessage(message, { context: options?.context });
  }

  /**
   * Send document message
   */
  async sendDocument(
    to: string,
    media: { id?: string; link?: string; caption?: string; filename?: string },
    options?: { context?: string }
  ): Promise<SendMessageResponse> {
    const message: DocumentMessage = {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "document",
      document: media,
    };

    return this.sendMessage(message, { context: options?.context });
  }

  /**
   * Send location message
   */
  async sendLocation(
    to: string,
    coords: { latitude: number; longitude: number; name?: string; address?: string },
    options?: { context?: string }
  ): Promise<SendMessageResponse> {
    const message: LocationMessage = {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "location",
      location: coords,
    };

    return this.sendMessage(message, { context: options?.context });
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
    }
  ): Promise<SendMessageResponse> {
    if (buttons.length > 3) {
      throw new Error("Maximum 3 buttons allowed");
    }

    const message: InteractiveButtonsMessage = {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "interactive",
      interactive: {
        type: "button",
        body: { text: body },
        action: {
          buttons: buttons.map((btn) => ({
            type: "reply" as const,
            reply: {
              id: btn.id,
              title: btn.title,
            },
          })),
        },
      },
    };

    if (options?.header) {
      message.interactive.header = {
        type: "text",
        text: options.header,
      };
    }

    if (options?.footer) {
      message.interactive.footer = {
        text: options.footer,
      };
    }

    return this.sendMessage(message, { context: options?.context });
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
    }
  ): Promise<SendMessageResponse> {
    if (sections.length > 10) {
      throw new Error("Maximum 10 sections allowed");
    }

    const message: InteractiveListMessage = {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "interactive",
      interactive: {
        type: "list",
        body: { text: body },
        action: {
          button: buttonText,
          sections,
        },
      },
    };

    if (options?.header) {
      message.interactive.header = {
        type: "text",
        text: options.header,
      };
    }

    if (options?.footer) {
      message.interactive.footer = {
        text: options.footer,
      };
    }

    return this.sendMessage(message, { context: options?.context });
  }

  /**
   * Mark message as read
   */
  async markAsRead(messageId: string): Promise<{ success: boolean }> {
    return this.request<{ success: boolean }>(
      "POST",
      `${this.config.phoneNumberId}/messages`,
      {
        messaging_product: "whatsapp",
        status: "read",
        message_id: messageId,
      }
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
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.config.accessToken}`,
      },
      body: formData,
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
