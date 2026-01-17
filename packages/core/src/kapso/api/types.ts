/**
 * Kapso API Client Types
 * Types for interacting with WhatsApp Business Platform API via Kapso
 */

// =============================================================================
// API Configuration
// =============================================================================

/**
 * Kapso API client configuration
 */
export interface KapsoApiConfig {
  /**
   * Access token from Kapso dashboard
   */
  accessToken: string;

  /**
   * Phone number ID (from Kapso dashboard)
   */
  phoneNumberId: string;

  /**
   * API base URL
   * Default: https://graph.facebook.com/v21.0
   */
  baseUrl?: string;

  /**
   * Request timeout in milliseconds
   * Default: 30000
   */
  timeout?: number;

  /**
   * Enable debug logging
   * Default: false
   */
  debug?: boolean;
}

// =============================================================================
// Message Types (Outgoing)
// =============================================================================

/**
 * Text message
 */
export interface TextMessage {
  messaging_product: "whatsapp";
  recipient_type: "individual";
  to: string;
  type: "text";
  text: {
    preview_url?: boolean;
    body: string;
  };
}

/**
 * Template message
 */
export interface TemplateMessage {
  messaging_product: "whatsapp";
  recipient_type: "individual";
  to: string;
  type: "template";
  template: {
    name: string;
    language: {
      code: string;
    };
    components?: Array<{
      type: "header" | "body" | "button";
      parameters?: Array<{
        type: "text" | "currency" | "date_time" | "image" | "document" | "video";
        text?: string;
        image?: { link: string };
        document?: { link: string; filename?: string };
        video?: { link: string };
        currency?: { fallback_value: string; code: string; amount_1000: number };
        date_time?: { fallback_value: string };
      }>;
      sub_type?: "quick_reply" | "url";
      index?: number;
    }>;
  };
}

/**
 * Image message
 */
export interface ImageMessage {
  messaging_product: "whatsapp";
  recipient_type: "individual";
  to: string;
  type: "image";
  image: {
    id?: string;
    link?: string;
    caption?: string;
  };
}

/**
 * Video message
 */
export interface VideoMessage {
  messaging_product: "whatsapp";
  recipient_type: "individual";
  to: string;
  type: "video";
  video: {
    id?: string;
    link?: string;
    caption?: string;
  };
}

/**
 * Audio message
 */
export interface AudioMessage {
  messaging_product: "whatsapp";
  recipient_type: "individual";
  to: string;
  type: "audio";
  audio: {
    id?: string;
    link?: string;
  };
}

/**
 * Document message
 */
export interface DocumentMessage {
  messaging_product: "whatsapp";
  recipient_type: "individual";
  to: string;
  type: "document";
  document: {
    id?: string;
    link?: string;
    caption?: string;
    filename?: string;
  };
}

/**
 * Location message
 */
export interface LocationMessage {
  messaging_product: "whatsapp";
  recipient_type: "individual";
  to: string;
  type: "location";
  location: {
    latitude: number;
    longitude: number;
    name?: string;
    address?: string;
  };
}

/**
 * Interactive message - Buttons
 */
export interface InteractiveButtonsMessage {
  messaging_product: "whatsapp";
  recipient_type: "individual";
  to: string;
  type: "interactive";
  interactive: {
    type: "button";
    header?: {
      type: "text" | "image" | "video" | "document";
      text?: string;
      image?: { id?: string; link?: string };
      video?: { id?: string; link?: string };
      document?: { id?: string; link?: string };
    };
    body: {
      text: string;
    };
    footer?: {
      text: string;
    };
    action: {
      buttons: Array<{
        type: "reply";
        reply: {
          id: string;
          title: string;
        };
      }>;
    };
  };
}

/**
 * Interactive message - List
 */
export interface InteractiveListMessage {
  messaging_product: "whatsapp";
  recipient_type: "individual";
  to: string;
  type: "interactive";
  interactive: {
    type: "list";
    header?: {
      type: "text";
      text: string;
    };
    body: {
      text: string;
    };
    footer?: {
      text: string;
    };
    action: {
      button: string;
      sections: Array<{
        title?: string;
        rows: Array<{
          id: string;
          title: string;
          description?: string;
        }>;
      }>;
    };
  };
}

/**
 * Combined outgoing message type
 */
export type OutgoingMessage =
  | TextMessage
  | TemplateMessage
  | ImageMessage
  | VideoMessage
  | AudioMessage
  | DocumentMessage
  | LocationMessage
  | InteractiveButtonsMessage
  | InteractiveListMessage;

// =============================================================================
// API Responses
// =============================================================================

/**
 * Send message API response
 */
export interface SendMessageResponse {
  messaging_product: "whatsapp";
  contacts: Array<{
    input: string;
    wa_id: string;
  }>;
  messages: Array<{
    id: string;
  }>;
}

/**
 * Media upload response
 */
export interface MediaUploadResponse {
  id: string;
}

/**
 * Media info response
 */
export interface MediaInfoResponse {
  id: string;
  messaging_product: "whatsapp";
  url: string;
  mime_type: string;
  sha256: string;
  file_size: number;
}

/**
 * API error response
 */
export interface ApiErrorResponse {
  error: {
    message: string;
    type: string;
    code: number;
    error_subcode?: number;
    error_user_title?: string;
    error_user_msg?: string;
    fbtrace_id: string;
  };
}

// =============================================================================
// Helper Types
// =============================================================================

/**
 * Media upload options
 */
export interface MediaUploadOptions {
  /**
   * File data (Buffer, Blob, or File)
   */
  file: Buffer | Blob | File;

  /**
   * MIME type
   */
  mimeType: string;

  /**
   * Original filename
   */
  filename?: string;
}

/**
 * Send message options
 */
export interface SendMessageOptions {
  /**
   * Context message ID (for replies)
   */
  context?: string;
}

/**
 * Message builder helpers
 */
export interface MessageBuilder {
  /**
   * Create text message
   */
  text(to: string, body: string, previewUrl?: boolean): TextMessage;

  /**
   * Create image message
   */
  image(to: string, media: { id?: string; link?: string; caption?: string }): ImageMessage;

  /**
   * Create video message
   */
  video(to: string, media: { id?: string; link?: string; caption?: string }): VideoMessage;

  /**
   * Create audio message
   */
  audio(to: string, media: { id?: string; link?: string }): AudioMessage;

  /**
   * Create document message
   */
  document(
    to: string,
    media: { id?: string; link?: string; caption?: string; filename?: string }
  ): DocumentMessage;

  /**
   * Create location message
   */
  location(
    to: string,
    coords: { latitude: number; longitude: number; name?: string; address?: string }
  ): LocationMessage;

  /**
   * Create interactive buttons message
   */
  buttons(
    to: string,
    body: string,
    buttons: Array<{ id: string; title: string }>,
    options?: {
      header?: string;
      footer?: string;
    }
  ): InteractiveButtonsMessage;

  /**
   * Create interactive list message
   */
  list(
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
    }
  ): InteractiveListMessage;
}
