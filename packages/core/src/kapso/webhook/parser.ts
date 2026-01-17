/**
 * Kapso Webhook Event Parser
 * Extracts and transforms webhook events into internal ParsedWebhookEvent types
 */

import type {
  WebhookEvent,
  IncomingMessage,
  MessageStatus,
  IncomingCall,
  ParsedWebhookEvent,
  ParsedTextMessage,
  ParsedMediaMessage,
  ParsedLocationMessage,
  ParsedInteractiveMessage,
  ParsedCallEvent,
  ParsedStatusUpdate,
  ParseOptions,
} from "./types.js";

/**
 * Extract contact info from webhook
 */
function getContact(
  contacts: Array<{ wa_id: string; profile: { name: string } }> | undefined,
  from: string
): { waId: string; name: string } {
  const contact = contacts?.find((c) => c.wa_id === from);
  return {
    waId: from,
    name: contact?.profile.name || from,
  };
}

/**
 * Parse timestamp string to Date object
 */
function parseTimestamp(timestamp: string): Date {
  const unixTimestamp = parseInt(timestamp, 10);
  return new Date(unixTimestamp * 1000);
}

/**
 * Parse text message
 */
function parseTextMessage(
  message: IncomingMessage,
  phoneNumberId: string,
  contacts: Array<{ wa_id: string; profile: { name: string } }> | undefined
): ParsedTextMessage | null {
  if (message.type !== "text") {
    return null;
  }

  const result: ParsedTextMessage = {
    type: "text",
    id: message.id,
    from: message.from,
    timestamp: parseTimestamp(message.timestamp),
    phoneNumberId,
    text: message.text.body,
    contact: getContact(contacts, message.from),
  };

  if (message.context?.id !== undefined) {
    result.replyTo = message.context.id;
  }

  return result;
}

/**
 * Helper to extract media data from message
 * Returns a normalized media object with strict optional properties
 */
function getMessageMedia(message: IncomingMessage): { id: string; mime_type: string; caption?: string; filename?: string } | null {
  // Source media type matches the message schema types which have `| undefined` on optional props
  type SourceMediaType = {
    id: string;
    mime_type: string;
    sha256: string;
    caption?: string | undefined;
    filename?: string | undefined;
  };
  let sourceMedia: SourceMediaType | undefined;

  if (message.type === "image" && message.image) {
    sourceMedia = message.image;
  } else if (message.type === "video" && message.video) {
    sourceMedia = message.video;
  } else if (message.type === "audio" && message.audio) {
    sourceMedia = message.audio;
  } else if (message.type === "document" && message.document) {
    sourceMedia = message.document;
  } else if (message.type === "sticker" && message.sticker) {
    sourceMedia = message.sticker;
  }

  if (!sourceMedia) {
    return null;
  }

  // Build result with conditional optional properties
  const result: { id: string; mime_type: string; caption?: string; filename?: string } = {
    id: sourceMedia.id,
    mime_type: sourceMedia.mime_type,
  };

  if (sourceMedia.caption !== undefined) {
    result.caption = sourceMedia.caption;
  }
  if (sourceMedia.filename !== undefined) {
    result.filename = sourceMedia.filename;
  }

  return result;
}

/**
 * Parse media message (image, video, audio, document, sticker)
 */
function parseMediaMessage(
  message: IncomingMessage,
  phoneNumberId: string,
  contacts: Array<{ wa_id: string; profile: { name: string } }> | undefined
): ParsedMediaMessage | null {
  if (
    message.type !== "image" &&
    message.type !== "video" &&
    message.type !== "audio" &&
    message.type !== "document" &&
    message.type !== "sticker"
  ) {
    return null;
  }

  const mediaData = getMessageMedia(message);
  if (!mediaData) {
    return null;
  }

  const result: ParsedMediaMessage = {
    type: message.type,
    id: message.id,
    from: message.from,
    timestamp: parseTimestamp(message.timestamp),
    phoneNumberId,
    mediaId: mediaData.id,
    mimeType: mediaData.mime_type,
    contact: getContact(contacts, message.from),
  };

  if (mediaData.caption !== undefined) {
    result.caption = mediaData.caption;
  }
  if (mediaData.filename !== undefined) {
    result.filename = mediaData.filename;
  }

  return result;
}

/**
 * Parse location message
 */
function parseLocationMessage(
  message: IncomingMessage,
  phoneNumberId: string,
  contacts: Array<{ wa_id: string; profile: { name: string } }> | undefined
): ParsedLocationMessage | null {
  if (message.type !== "location") {
    return null;
  }

  const result: ParsedLocationMessage = {
    type: "location",
    id: message.id,
    from: message.from,
    timestamp: parseTimestamp(message.timestamp),
    phoneNumberId,
    latitude: message.location.latitude,
    longitude: message.location.longitude,
    contact: getContact(contacts, message.from),
  };

  if (message.location.name !== undefined) {
    result.name = message.location.name;
  }
  if (message.location.address !== undefined) {
    result.address = message.location.address;
  }

  return result;
}

/**
 * Parse interactive message (button/list/flow reply)
 */
function parseInteractiveMessage(
  message: IncomingMessage,
  phoneNumberId: string,
  contacts: Array<{ wa_id: string; profile: { name: string } }> | undefined
): ParsedInteractiveMessage | null {
  if (message.type !== "interactive") {
    return null;
  }

  const interactive = message.interactive;

  if (interactive.type === "button_reply") {
    return {
      type: "interactive",
      id: message.id,
      from: message.from,
      timestamp: parseTimestamp(message.timestamp),
      phoneNumberId,
      interactiveType: "button_reply",
      selectedId: interactive.button_reply.id,
      selectedTitle: interactive.button_reply.title,
      contact: getContact(contacts, message.from),
    };
  }

  if (interactive.type === "list_reply") {
    return {
      type: "interactive",
      id: message.id,
      from: message.from,
      timestamp: parseTimestamp(message.timestamp),
      phoneNumberId,
      interactiveType: "list_reply",
      selectedId: interactive.list_reply.id,
      selectedTitle: interactive.list_reply.title,
      contact: getContact(contacts, message.from),
    };
  }

  if (interactive.type === "nfm_reply") {
    let flowData: Record<string, unknown> | undefined;
    try {
      flowData = JSON.parse(interactive.nfm_reply.response_json);
    } catch {
      flowData = undefined;
    }

    const result: ParsedInteractiveMessage = {
      type: "interactive",
      id: message.id,
      from: message.from,
      timestamp: parseTimestamp(message.timestamp),
      phoneNumberId,
      interactiveType: "flow_reply",
      selectedId: interactive.nfm_reply.name || "",
      selectedTitle: interactive.nfm_reply.body || "",
      contact: getContact(contacts, message.from),
    };

    if (flowData !== undefined) {
      result.flowData = flowData;
    }

    return result;
  }

  return null;
}

/**
 * Parse incoming message (any type)
 */
function parseIncomingMessage(
  message: IncomingMessage,
  phoneNumberId: string,
  contacts: Array<{ wa_id: string; profile: { name: string } }> | undefined
): ParsedWebhookEvent | null {
  // Try each message type
  return (
    parseTextMessage(message, phoneNumberId, contacts) ||
    parseMediaMessage(message, phoneNumberId, contacts) ||
    parseLocationMessage(message, phoneNumberId, contacts) ||
    parseInteractiveMessage(message, phoneNumberId, contacts)
  );
}

/**
 * Parse status update
 */
function parseStatusUpdate(status: MessageStatus): ParsedStatusUpdate {
  const result: ParsedStatusUpdate = {
    type: "status",
    messageId: status.id,
    status: status.status,
    timestamp: parseTimestamp(status.timestamp),
    recipientId: status.recipient_id,
  };

  if (status.conversation?.id !== undefined) {
    result.conversationId = status.conversation.id;
  }

  if (status.conversation?.expiration_timestamp !== undefined) {
    result.conversationExpiry = parseTimestamp(status.conversation.expiration_timestamp);
  }

  if (status.errors && status.errors.length > 0) {
    const firstError = status.errors[0];
    if (firstError) {
      const errorObj: { code: number; title: string; message?: string } = {
        code: firstError.code,
        title: firstError.title,
      };
      if (firstError.message !== undefined) {
        errorObj.message = firstError.message;
      }
      result.error = errorObj;
    }
  }

  return result;
}

/**
 * Parse incoming call event
 */
function parseCallEvent(
  call: IncomingCall,
  phoneNumberId: string,
  contacts: Array<{ wa_id: string; profile: { name: string } }> | undefined
): ParsedCallEvent {
  const result: ParsedCallEvent = {
    type: "call",
    id: call.id,
    callId: call.call.call_id,
    from: call.from,
    timestamp: parseTimestamp(call.timestamp),
    phoneNumberId,
    status: call.call.status,
    direction: call.call.direction,
    contact: getContact(contacts, call.from),
  };

  if (call.call.duration !== undefined) {
    result.duration = call.call.duration;
  }
  if (call.call.end_reason !== undefined) {
    result.endReason = call.call.end_reason;
  }

  return result;
}

/**
 * Extract all events from a webhook payload
 *
 * @param event - Validated webhook event
 * @returns Array of parsed events
 *
 * @example
 * const events = extractEvents(webhookEvent);
 * for (const event of events) {
 *   if (event.type === "text") {
 *     console.log("Text message:", event.text);
 *   }
 * }
 */
export function extractEvents(
  event: WebhookEvent
): ParsedWebhookEvent[] {
  const results: ParsedWebhookEvent[] = [];

  for (const entry of event.entry) {
    for (const change of entry.changes) {
      const { value } = change;
      const phoneNumberId = value.metadata.phone_number_id;
      const contacts = value.contacts;

      // Parse incoming messages
      if (value.messages) {
        for (const message of value.messages) {
          const parsed = parseIncomingMessage(message, phoneNumberId, contacts);
          if (parsed) {
            results.push(parsed);
          }
        }
      }

      // Parse status updates
      if (value.statuses) {
        for (const status of value.statuses) {
          results.push(parseStatusUpdate(status));
        }
      }

      // Parse call events
      if (value.calls) {
        for (const call of value.calls) {
          results.push(parseCallEvent(call, phoneNumberId, contacts));
        }
      }
    }
  }

  return results;
}

/**
 * Extract only message events (text, media, location, interactive)
 */
export function extractMessageEvents(event: WebhookEvent): Array<
  ParsedTextMessage | ParsedMediaMessage | ParsedLocationMessage | ParsedInteractiveMessage
> {
  const allEvents = extractEvents(event);
  return allEvents.filter(
    (e): e is ParsedTextMessage | ParsedMediaMessage | ParsedLocationMessage | ParsedInteractiveMessage =>
      e.type === "text" ||
      e.type === "image" ||
      e.type === "video" ||
      e.type === "audio" ||
      e.type === "document" ||
      e.type === "sticker" ||
      e.type === "location" ||
      e.type === "interactive"
  );
}

/**
 * Extract only status updates
 */
export function extractStatusUpdates(event: WebhookEvent): ParsedStatusUpdate[] {
  const allEvents = extractEvents(event);
  return allEvents.filter((e): e is ParsedStatusUpdate => e.type === "status");
}

/**
 * Extract only call events
 */
export function extractCallEvents(event: WebhookEvent): ParsedCallEvent[] {
  const allEvents = extractEvents(event);
  return allEvents.filter((e): e is ParsedCallEvent => e.type === "call");
}

/**
 * Create event parser instance
 */
export class WebhookEventParser {
  constructor(options: ParseOptions = {}) {
    // Options parameter reserved for future extensibility
    void options;
  }

  /**
   * Extract all events
   */
  extractAll(event: WebhookEvent): ParsedWebhookEvent[] {
    return extractEvents(event);
  }

  /**
   * Extract messages only
   */
  extractMessages(event: WebhookEvent): Array<
    ParsedTextMessage | ParsedMediaMessage | ParsedLocationMessage | ParsedInteractiveMessage
  > {
    return extractMessageEvents(event);
  }

  /**
   * Extract status updates only
   */
  extractStatuses(event: WebhookEvent): ParsedStatusUpdate[] {
    return extractStatusUpdates(event);
  }

  /**
   * Extract call events only
   */
  extractCalls(event: WebhookEvent): ParsedCallEvent[] {
    return extractCallEvents(event);
  }
}

/**
 * Create webhook event parser
 */
export function createWebhookParser(options: ParseOptions = {}): WebhookEventParser {
  return new WebhookEventParser(options);
}
