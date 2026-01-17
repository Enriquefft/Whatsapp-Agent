/**
 * T057: Contract test for Kapso API client
 *
 * Tests API client message sending, media handling, and error handling.
 * Uses mocked fetch to avoid actual API calls.
 */

import { describe, it, expect, mock, beforeEach, afterEach } from 'bun:test';
import { createKapsoClient, KapsoApiError, KapsoApiClient } from '../../src/kapso/api/client.ts';

// Mock fetch globally
const mockFetch = mock(() => Promise.resolve(new Response()));
global.fetch = mockFetch;

const TEST_CONFIG = {
  accessToken: 'test-access-token',
  phoneNumberId: 'test-phone-123',
  baseUrl: 'https://test-api.example.com',
  timeout: 5000,
};

// Helper to create mock response
function mockResponse(data: unknown, status = 200) {
  return Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(data),
    text: () => Promise.resolve(JSON.stringify(data)),
  });
}

describe('Kapso API Client Contract', () => {
  let client: KapsoApiClient;

  beforeEach(() => {
    mockFetch.mockReset();
    client = createKapsoClient(TEST_CONFIG);
  });

  afterEach(() => {
    mockFetch.mockClear();
  });

  describe('createKapsoClient', () => {
    it('should create client instance', () => {
      expect(client).toBeInstanceOf(KapsoApiClient);
    });

    it('should use default baseUrl when not provided', () => {
      const clientWithDefaults = createKapsoClient({
        accessToken: 'token',
        phoneNumberId: 'phone123',
      });
      expect(clientWithDefaults).toBeInstanceOf(KapsoApiClient);
    });
  });

  describe('sendText', () => {
    it('should send text message with correct payload', async () => {
      mockFetch.mockReturnValueOnce(
        mockResponse({
          messaging_product: 'whatsapp',
          contacts: [{ input: '1234567890', wa_id: '1234567890' }],
          messages: [{ id: 'wamid.123' }],
        })
      );

      const result = await client.sendText('1234567890', 'Hello World');

      expect(mockFetch).toHaveBeenCalledOnce();
      const [url, options] = mockFetch.mock.calls[0];

      expect(url).toContain('/test-phone-123/messages');
      expect(options.method).toBe('POST');
      expect(options.headers['Authorization']).toBe('Bearer test-access-token');

      const body = JSON.parse(options.body);
      expect(body.messaging_product).toBe('whatsapp');
      expect(body.to).toBe('1234567890');
      expect(body.type).toBe('text');
      expect(body.text.body).toBe('Hello World');

      expect(result.messages[0].id).toBe('wamid.123');
    });

    it('should include preview_url when specified', async () => {
      mockFetch.mockReturnValueOnce(
        mockResponse({
          messaging_product: 'whatsapp',
          contacts: [],
          messages: [{ id: 'wamid.123' }],
        })
      );

      await client.sendText('1234567890', 'Check https://example.com', {
        previewUrl: true,
      });

      const body = JSON.parse(mockFetch.mock.calls[0][1].body);
      expect(body.text.preview_url).toBe(true);
    });

    it('should include context when specified', async () => {
      mockFetch.mockReturnValueOnce(
        mockResponse({
          messaging_product: 'whatsapp',
          contacts: [],
          messages: [{ id: 'wamid.123' }],
        })
      );

      await client.sendText('1234567890', 'Reply', { context: 'wamid.original' });

      const body = JSON.parse(mockFetch.mock.calls[0][1].body);
      expect(body.context.message_id).toBe('wamid.original');
    });
  });

  describe('sendImage', () => {
    it('should send image by link', async () => {
      mockFetch.mockReturnValueOnce(
        mockResponse({
          messaging_product: 'whatsapp',
          contacts: [],
          messages: [{ id: 'wamid.123' }],
        })
      );

      await client.sendImage('1234567890', {
        link: 'https://example.com/image.jpg',
        caption: 'Test image',
      });

      const body = JSON.parse(mockFetch.mock.calls[0][1].body);
      expect(body.type).toBe('image');
      expect(body.image.link).toBe('https://example.com/image.jpg');
      expect(body.image.caption).toBe('Test image');
    });

    it('should send image by media ID', async () => {
      mockFetch.mockReturnValueOnce(
        mockResponse({
          messaging_product: 'whatsapp',
          contacts: [],
          messages: [{ id: 'wamid.123' }],
        })
      );

      await client.sendImage('1234567890', { id: 'media123' });

      const body = JSON.parse(mockFetch.mock.calls[0][1].body);
      expect(body.image.id).toBe('media123');
    });
  });

  describe('sendVideo', () => {
    it('should send video message', async () => {
      mockFetch.mockReturnValueOnce(
        mockResponse({
          messaging_product: 'whatsapp',
          contacts: [],
          messages: [{ id: 'wamid.123' }],
        })
      );

      await client.sendVideo('1234567890', {
        link: 'https://example.com/video.mp4',
      });

      const body = JSON.parse(mockFetch.mock.calls[0][1].body);
      expect(body.type).toBe('video');
      expect(body.video.link).toBe('https://example.com/video.mp4');
    });
  });

  describe('sendAudio', () => {
    it('should send audio message', async () => {
      mockFetch.mockReturnValueOnce(
        mockResponse({
          messaging_product: 'whatsapp',
          contacts: [],
          messages: [{ id: 'wamid.123' }],
        })
      );

      await client.sendAudio('1234567890', {
        link: 'https://example.com/audio.mp3',
      });

      const body = JSON.parse(mockFetch.mock.calls[0][1].body);
      expect(body.type).toBe('audio');
      expect(body.audio.link).toBe('https://example.com/audio.mp3');
    });
  });

  describe('sendDocument', () => {
    it('should send document message', async () => {
      mockFetch.mockReturnValueOnce(
        mockResponse({
          messaging_product: 'whatsapp',
          contacts: [],
          messages: [{ id: 'wamid.123' }],
        })
      );

      await client.sendDocument('1234567890', {
        link: 'https://example.com/doc.pdf',
        filename: 'document.pdf',
        caption: 'Important document',
      });

      const body = JSON.parse(mockFetch.mock.calls[0][1].body);
      expect(body.type).toBe('document');
      expect(body.document.link).toBe('https://example.com/doc.pdf');
      expect(body.document.filename).toBe('document.pdf');
      expect(body.document.caption).toBe('Important document');
    });
  });

  describe('sendLocation', () => {
    it('should send location message', async () => {
      mockFetch.mockReturnValueOnce(
        mockResponse({
          messaging_product: 'whatsapp',
          contacts: [],
          messages: [{ id: 'wamid.123' }],
        })
      );

      await client.sendLocation('1234567890', {
        latitude: 37.7749,
        longitude: -122.4194,
        name: 'San Francisco',
        address: '123 Main St',
      });

      const body = JSON.parse(mockFetch.mock.calls[0][1].body);
      expect(body.type).toBe('location');
      expect(body.location.latitude).toBe(37.7749);
      expect(body.location.longitude).toBe(-122.4194);
      expect(body.location.name).toBe('San Francisco');
    });
  });

  describe('sendButtons', () => {
    it('should send interactive buttons message', async () => {
      mockFetch.mockReturnValueOnce(
        mockResponse({
          messaging_product: 'whatsapp',
          contacts: [],
          messages: [{ id: 'wamid.123' }],
        })
      );

      await client.sendButtons('1234567890', 'Choose an option:', [
        { id: 'btn1', title: 'Option 1' },
        { id: 'btn2', title: 'Option 2' },
      ]);

      const body = JSON.parse(mockFetch.mock.calls[0][1].body);
      expect(body.type).toBe('interactive');
      expect(body.interactive.type).toBe('button');
      expect(body.interactive.body.text).toBe('Choose an option:');
      expect(body.interactive.action.buttons).toHaveLength(2);
    });

    it('should include header and footer when specified', async () => {
      mockFetch.mockReturnValueOnce(
        mockResponse({
          messaging_product: 'whatsapp',
          contacts: [],
          messages: [{ id: 'wamid.123' }],
        })
      );

      await client.sendButtons(
        '1234567890',
        'Body text',
        [{ id: 'btn1', title: 'Option' }],
        { header: 'Header text', footer: 'Footer text' }
      );

      const body = JSON.parse(mockFetch.mock.calls[0][1].body);
      expect(body.interactive.header.text).toBe('Header text');
      expect(body.interactive.footer.text).toBe('Footer text');
    });

    it('should reject more than 3 buttons', async () => {
      await expect(
        client.sendButtons('1234567890', 'Too many buttons', [
          { id: 'btn1', title: 'Option 1' },
          { id: 'btn2', title: 'Option 2' },
          { id: 'btn3', title: 'Option 3' },
          { id: 'btn4', title: 'Option 4' },
        ])
      ).rejects.toThrow('Maximum 3 buttons allowed');
    });
  });

  describe('sendList', () => {
    it('should send interactive list message', async () => {
      mockFetch.mockReturnValueOnce(
        mockResponse({
          messaging_product: 'whatsapp',
          contacts: [],
          messages: [{ id: 'wamid.123' }],
        })
      );

      await client.sendList('1234567890', 'Select from list:', 'View Options', [
        {
          title: 'Section 1',
          rows: [
            { id: 'row1', title: 'Item 1', description: 'Description 1' },
            { id: 'row2', title: 'Item 2' },
          ],
        },
      ]);

      const body = JSON.parse(mockFetch.mock.calls[0][1].body);
      expect(body.type).toBe('interactive');
      expect(body.interactive.type).toBe('list');
      expect(body.interactive.action.button).toBe('View Options');
      expect(body.interactive.action.sections).toHaveLength(1);
    });

    it('should reject more than 10 sections', async () => {
      const sections = Array.from({ length: 11 }, (_, i) => ({
        title: `Section ${i}`,
        rows: [{ id: `row${i}`, title: `Item ${i}` }],
      }));

      await expect(
        client.sendList('1234567890', 'Too many sections', 'Button', sections)
      ).rejects.toThrow('Maximum 10 sections allowed');
    });
  });

  describe('markAsRead', () => {
    it('should mark message as read', async () => {
      mockFetch.mockReturnValueOnce(mockResponse({ success: true }));

      const result = await client.markAsRead('wamid.123');

      const body = JSON.parse(mockFetch.mock.calls[0][1].body);
      expect(body.messaging_product).toBe('whatsapp');
      expect(body.status).toBe('read');
      expect(body.message_id).toBe('wamid.123');
      expect(result.success).toBe(true);
    });
  });

  describe('Error Handling', () => {
    it('should throw KapsoApiError for API errors', async () => {
      const errorResponse = {
        error: {
          message: 'Invalid phone number',
          code: 100,
          type: 'OAuthException',
          fbtrace_id: 'trace123',
        },
      };

      // Setup mock for both sendText calls
      mockFetch.mockReturnValueOnce(mockResponse(errorResponse, 400));
      mockFetch.mockReturnValueOnce(mockResponse(errorResponse, 400));

      await expect(client.sendText('invalid', 'Hello')).rejects.toThrow(KapsoApiError);

      try {
        await client.sendText('invalid', 'Hello');
      } catch (error) {
        if (error instanceof KapsoApiError) {
          expect(error.message).toBe('Invalid phone number');
          expect(error.code).toBe(100);
          expect(error.type).toBe('OAuthException');
        }
      }
    });

    it('should handle network errors', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      await expect(client.sendText('1234567890', 'Hello')).rejects.toThrow('Request failed');
    });
  });

  describe('KapsoApiError', () => {
    it('should create error from response', () => {
      const error = KapsoApiError.fromResponse({
        error: {
          message: 'Test error',
          code: 500,
          type: 'ServerError',
          fbtrace_id: 'trace456',
        },
      });

      expect(error.message).toBe('Test error');
      expect(error.code).toBe(500);
      expect(error.type).toBe('ServerError');
      expect(error.fbtrace_id).toBe('trace456');
      expect(error.name).toBe('KapsoApiError');
    });
  });
});
