/**
 * T059: Integration test for Kapso media message handling
 *
 * Tests parsing and routing of image, video, audio, document, and sticker messages.
 */

import { describe, it, expect, mock } from 'bun:test';
import { extractEvents, extractMessageEvents } from '../../src/kapso/webhook/parser.ts';
import { routeEvents } from '../../src/kapso/webhook/router.ts';
import type { WebhookEvent, ParsedMediaMessage } from '../../src/kapso/webhook/types.ts';

// Helper to create media message webhook event
function createMediaEvent(
  type: 'image' | 'video' | 'audio' | 'document' | 'sticker',
  mediaData: { id: string; mime_type: string; caption?: string; filename?: string }
): WebhookEvent {
  const message: any = {
    from: '1234567890',
    id: `msg-${type}-123`,
    timestamp: '1700000000',
    type,
  };

  message[type] = mediaData;

  return {
    object: 'whatsapp_business_account',
    entry: [
      {
        id: 'entry123',
        changes: [
          {
            value: {
              messaging_product: 'whatsapp',
              metadata: {
                display_phone_number: '1234567890',
                phone_number_id: 'phone123',
              },
              contacts: [{ profile: { name: 'Media User' }, wa_id: '1234567890' }],
              messages: [message],
            },
            field: 'messages',
          },
        ],
      },
    ],
  };
}

describe('Kapso Media Integration', () => {
  describe('Image Message Parsing', () => {
    it('should parse image message correctly', () => {
      const event = createMediaEvent('image', {
        id: 'media-img-123',
        mime_type: 'image/jpeg',
        caption: 'Check this out!',
      });

      const events = extractEvents(event);
      expect(events).toHaveLength(1);
      expect(events[0].type).toBe('image');

      const media = events[0] as ParsedMediaMessage;
      expect(media.mediaId).toBe('media-img-123');
      expect(media.mimeType).toBe('image/jpeg');
      expect(media.caption).toBe('Check this out!');
    });

    it('should parse image without caption', () => {
      const event = createMediaEvent('image', {
        id: 'media-img-456',
        mime_type: 'image/png',
      });

      const events = extractEvents(event);
      const media = events[0] as ParsedMediaMessage;
      expect(media.caption).toBeUndefined();
    });

    it('should include contact info in image message', () => {
      const event = createMediaEvent('image', {
        id: 'media-img-789',
        mime_type: 'image/gif',
      });

      const events = extractEvents(event);
      const media = events[0] as ParsedMediaMessage;
      expect(media.contact.name).toBe('Media User');
      expect(media.contact.waId).toBe('1234567890');
    });
  });

  describe('Video Message Parsing', () => {
    it('should parse video message correctly', () => {
      const event = createMediaEvent('video', {
        id: 'media-vid-123',
        mime_type: 'video/mp4',
        caption: 'Watch this video',
      });

      const events = extractEvents(event);
      expect(events).toHaveLength(1);
      expect(events[0].type).toBe('video');

      const media = events[0] as ParsedMediaMessage;
      expect(media.mediaId).toBe('media-vid-123');
      expect(media.mimeType).toBe('video/mp4');
      expect(media.caption).toBe('Watch this video');
    });

    it('should handle different video formats', () => {
      const formats = ['video/mp4', 'video/3gpp', 'video/quicktime'];

      for (const format of formats) {
        const event = createMediaEvent('video', {
          id: `media-vid-${format}`,
          mime_type: format,
        });

        const events = extractEvents(event);
        const media = events[0] as ParsedMediaMessage;
        expect(media.mimeType).toBe(format);
      }
    });
  });

  describe('Audio Message Parsing', () => {
    it('should parse audio message correctly', () => {
      const event = createMediaEvent('audio', {
        id: 'media-aud-123',
        mime_type: 'audio/ogg; codecs=opus',
      });

      const events = extractEvents(event);
      expect(events).toHaveLength(1);
      expect(events[0].type).toBe('audio');

      const media = events[0] as ParsedMediaMessage;
      expect(media.mediaId).toBe('media-aud-123');
      expect(media.mimeType).toBe('audio/ogg; codecs=opus');
    });

    it('should handle voice notes (PTT)', () => {
      const event = createMediaEvent('audio', {
        id: 'media-ptt-123',
        mime_type: 'audio/ogg; codecs=opus',
      });

      const events = extractEvents(event);
      expect(events[0].type).toBe('audio');
    });
  });

  describe('Document Message Parsing', () => {
    it('should parse document message correctly', () => {
      const event = createMediaEvent('document', {
        id: 'media-doc-123',
        mime_type: 'application/pdf',
        filename: 'report.pdf',
        caption: 'Monthly report',
      });

      const events = extractEvents(event);
      expect(events).toHaveLength(1);
      expect(events[0].type).toBe('document');

      const media = events[0] as ParsedMediaMessage;
      expect(media.mediaId).toBe('media-doc-123');
      expect(media.mimeType).toBe('application/pdf');
      expect(media.filename).toBe('report.pdf');
      expect(media.caption).toBe('Monthly report');
    });

    it('should handle various document types', () => {
      const docTypes = [
        { mime: 'application/pdf', filename: 'doc.pdf' },
        { mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', filename: 'doc.docx' },
        { mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', filename: 'sheet.xlsx' },
        { mime: 'text/plain', filename: 'notes.txt' },
      ];

      for (const doc of docTypes) {
        const event = createMediaEvent('document', {
          id: `media-${doc.filename}`,
          mime_type: doc.mime,
          filename: doc.filename,
        });

        const events = extractEvents(event);
        const media = events[0] as ParsedMediaMessage;
        expect(media.mimeType).toBe(doc.mime);
        expect(media.filename).toBe(doc.filename);
      }
    });
  });

  describe('Sticker Message Parsing', () => {
    it('should parse sticker message correctly', () => {
      const event = createMediaEvent('sticker', {
        id: 'media-stk-123',
        mime_type: 'image/webp',
      });

      const events = extractEvents(event);
      expect(events).toHaveLength(1);
      expect(events[0].type).toBe('sticker');

      const media = events[0] as ParsedMediaMessage;
      expect(media.mediaId).toBe('media-stk-123');
      expect(media.mimeType).toBe('image/webp');
    });

    it('should handle animated stickers', () => {
      const event = createMediaEvent('sticker', {
        id: 'media-animated-stk',
        mime_type: 'image/webp',
      });

      const events = extractEvents(event);
      expect(events[0].type).toBe('sticker');
    });
  });

  describe('Media Message Routing', () => {
    it('should route all media types to onMedia handler', async () => {
      const onMedia = mock(() => {});
      const mediaTypes: Array<'image' | 'video' | 'audio' | 'document' | 'sticker'> = [
        'image', 'video', 'audio', 'document', 'sticker'
      ];

      for (const type of mediaTypes) {
        onMedia.mockClear();
        const event = createMediaEvent(type, {
          id: `media-${type}`,
          mime_type: `${type === 'sticker' ? 'image' : type}/test`,
        });

        const events = extractEvents(event);
        await routeEvents(events, { onMedia });

        expect(onMedia).toHaveBeenCalledOnce();
        expect(onMedia.mock.calls[0][0].type).toBe(type);
      }
    });

    it('should not route media to onText handler', async () => {
      const onText = mock(() => {});
      const onMedia = mock(() => {});

      const event = createMediaEvent('image', {
        id: 'media-img',
        mime_type: 'image/jpeg',
      });

      const events = extractEvents(event);
      await routeEvents(events, { onText, onMedia });

      expect(onText).not.toHaveBeenCalled();
      expect(onMedia).toHaveBeenCalledOnce();
    });
  });

  describe('extractMessageEvents with Media', () => {
    it('should include media in message events', () => {
      const event = createMediaEvent('image', {
        id: 'media-img',
        mime_type: 'image/jpeg',
      });

      const messages = extractMessageEvents(event);
      expect(messages).toHaveLength(1);
      expect(messages[0].type).toBe('image');
    });

    it('should extract multiple media messages', () => {
      // Create event with multiple media messages
      const multiMediaEvent: WebhookEvent = {
        object: 'whatsapp_business_account',
        entry: [
          {
            id: 'entry123',
            changes: [
              {
                value: {
                  messaging_product: 'whatsapp',
                  metadata: {
                    display_phone_number: '1234567890',
                    phone_number_id: 'phone123',
                  },
                  contacts: [{ profile: { name: 'User' }, wa_id: '1234567890' }],
                  messages: [
                    {
                      from: '1234567890',
                      id: 'msg1',
                      timestamp: '1700000000',
                      type: 'image',
                      image: { id: 'img1', mime_type: 'image/jpeg' },
                    },
                    {
                      from: '1234567890',
                      id: 'msg2',
                      timestamp: '1700000001',
                      type: 'document',
                      document: { id: 'doc1', mime_type: 'application/pdf', filename: 'file.pdf' },
                    },
                  ],
                },
                field: 'messages',
              },
            ],
          },
        ],
      };

      const messages = extractMessageEvents(multiMediaEvent);
      expect(messages).toHaveLength(2);
      expect(messages[0].type).toBe('image');
      expect(messages[1].type).toBe('document');
    });
  });

  describe('Media with Captions (Text Fallback)', () => {
    it('should provide caption as text content for media', () => {
      const event = createMediaEvent('image', {
        id: 'media-with-caption',
        mime_type: 'image/jpeg',
        caption: 'Important image with description',
      });

      const events = extractEvents(event);
      const media = events[0] as ParsedMediaMessage;

      // Caption should be accessible for agents to process
      expect(media.caption).toBe('Important image with description');
    });
  });

  describe('Timestamp Parsing', () => {
    it('should correctly parse media message timestamps', () => {
      const event = createMediaEvent('image', {
        id: 'media-timestamp',
        mime_type: 'image/jpeg',
      });

      const events = extractEvents(event);
      const media = events[0] as ParsedMediaMessage;

      expect(media.timestamp).toBeInstanceOf(Date);
      expect(media.timestamp.getTime()).toBe(1700000000 * 1000);
    });
  });

  describe('Phone Number ID', () => {
    it('should include phone number ID in media message', () => {
      const event = createMediaEvent('video', {
        id: 'media-phone',
        mime_type: 'video/mp4',
      });

      const events = extractEvents(event);
      const media = events[0] as ParsedMediaMessage;

      expect(media.phoneNumberId).toBe('phone123');
    });
  });
});
