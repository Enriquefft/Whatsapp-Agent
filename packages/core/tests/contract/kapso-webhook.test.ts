/**
 * T056: Contract test for Kapso webhook signature verification
 *
 * Tests webhook signature validation, challenge handling, and payload parsing.
 */

import { describe, it, expect } from 'bun:test';
import { createHmac } from 'node:crypto';
import {
  verifySignature,
  parseWebhookEvent,
  validateWebhook,
  handleVerificationChallenge,
  createWebhookValidator,
} from '../../src/kapso/webhook/validator.ts';

// Test secret for signature verification
const TEST_SECRET = 'test-webhook-secret-123';
const TEST_VERIFY_TOKEN = 'test-verify-token-456';

// Helper to create valid signature
function createSignature(body: string, secret: string): string {
  const hmac = createHmac('sha256', secret);
  hmac.update(body);
  return `sha256=${hmac.digest('hex')}`;
}

// Sample valid webhook payload
const validPayload = JSON.stringify({
  object: 'whatsapp_business_account',
  entry: [
    {
      id: '123456789',
      changes: [
        {
          value: {
            messaging_product: 'whatsapp',
            metadata: {
              display_phone_number: '1234567890',
              phone_number_id: 'phone123',
            },
            contacts: [{ profile: { name: 'Test User' }, wa_id: '1234567890' }],
            messages: [
              {
                from: '1234567890',
                id: 'msg123',
                timestamp: '1234567890',
                type: 'text',
                text: { body: 'Hello' },
              },
            ],
          },
          field: 'messages',
        },
      ],
    },
  ],
});

describe('Kapso Webhook Contract', () => {
  describe('verifySignature', () => {
    it('should verify valid signature', () => {
      const body = '{"test": "data"}';
      const signature = createSignature(body, TEST_SECRET);

      const result = verifySignature(signature, body, TEST_SECRET);
      expect(result).toBe(true);
    });

    it('should reject invalid signature', () => {
      const body = '{"test": "data"}';
      const signature = 'sha256=invalidhash1234567890abcdef1234567890abcdef1234567890abcdef12345678';

      const result = verifySignature(signature, body, TEST_SECRET);
      expect(result).toBe(false);
    });

    it('should reject null signature', () => {
      const body = '{"test": "data"}';
      const result = verifySignature(null, body, TEST_SECRET);
      expect(result).toBe(false);
    });

    it('should reject undefined signature', () => {
      const body = '{"test": "data"}';
      const result = verifySignature(undefined, body, TEST_SECRET);
      expect(result).toBe(false);
    });

    it('should reject signature without sha256= prefix', () => {
      const body = '{"test": "data"}';
      const hmac = createHmac('sha256', TEST_SECRET);
      hmac.update(body);
      const hash = hmac.digest('hex');

      const result = verifySignature(hash, body, TEST_SECRET);
      expect(result).toBe(false);
    });

    it('should reject signature with wrong algorithm prefix', () => {
      const body = '{"test": "data"}';
      const hmac = createHmac('sha256', TEST_SECRET);
      hmac.update(body);
      const hash = hmac.digest('hex');

      const result = verifySignature(`sha1=${hash}`, body, TEST_SECRET);
      expect(result).toBe(false);
    });

    it('should handle Buffer body', () => {
      const body = Buffer.from('{"test": "data"}');
      const signature = createSignature(body.toString(), TEST_SECRET);

      const result = verifySignature(signature, body, TEST_SECRET);
      expect(result).toBe(true);
    });

    it('should reject tampered body', () => {
      const originalBody = '{"test": "data"}';
      const signature = createSignature(originalBody, TEST_SECRET);
      const tamperedBody = '{"test": "tampered"}';

      const result = verifySignature(signature, tamperedBody, TEST_SECRET);
      expect(result).toBe(false);
    });

    it('should reject wrong secret', () => {
      const body = '{"test": "data"}';
      const signature = createSignature(body, TEST_SECRET);

      const result = verifySignature(signature, body, 'wrong-secret');
      expect(result).toBe(false);
    });
  });

  describe('parseWebhookEvent', () => {
    it('should parse valid webhook payload', () => {
      const event = parseWebhookEvent(validPayload);
      expect(event).not.toBeNull();
      expect(event?.object).toBe('whatsapp_business_account');
      expect(event?.entry).toHaveLength(1);
    });

    it('should return null for invalid JSON', () => {
      const event = parseWebhookEvent('not valid json');
      expect(event).toBeNull();
    });

    it('should return null for malformed payload', () => {
      const event = parseWebhookEvent('{"invalid": "structure"}');
      expect(event).toBeNull();
    });
  });

  describe('validateWebhook', () => {
    it('should validate complete webhook request', () => {
      const signature = createSignature(validPayload, TEST_SECRET);

      const result = validateWebhook(signature, validPayload, {
        secret: TEST_SECRET,
        verifyToken: TEST_VERIFY_TOKEN,
      });

      expect(result.valid).toBe(true);
      expect(result.event).toBeDefined();
      expect(result.error).toBeUndefined();
    });

    it('should reject invalid signature', () => {
      const result = validateWebhook('sha256=invalid', validPayload, {
        secret: TEST_SECRET,
        verifyToken: TEST_VERIFY_TOKEN,
      });

      expect(result.valid).toBe(false);
      expect(result.error).toBe('Invalid webhook signature');
    });

    it('should reject invalid payload structure', () => {
      const invalidPayload = '{"not": "a webhook"}';
      const signature = createSignature(invalidPayload, TEST_SECRET);

      const result = validateWebhook(signature, invalidPayload, {
        secret: TEST_SECRET,
        verifyToken: TEST_VERIFY_TOKEN,
      });

      expect(result.valid).toBe(false);
      expect(result.error).toBe('Invalid webhook payload structure');
    });
  });

  describe('handleVerificationChallenge', () => {
    it('should return challenge for valid verification request', () => {
      const params = new URLSearchParams({
        'hub.mode': 'subscribe',
        'hub.verify_token': TEST_VERIFY_TOKEN,
        'hub.challenge': 'challenge123',
      });

      const response = handleVerificationChallenge(params, TEST_VERIFY_TOKEN);

      expect(response.status).toBe(200);
    });

    it('should return challenge body', async () => {
      const params = new URLSearchParams({
        'hub.mode': 'subscribe',
        'hub.verify_token': TEST_VERIFY_TOKEN,
        'hub.challenge': 'challenge123',
      });

      const response = handleVerificationChallenge(params, TEST_VERIFY_TOKEN);
      const body = await response.text();

      expect(body).toBe('challenge123');
    });

    it('should reject wrong verify token', () => {
      const params = new URLSearchParams({
        'hub.mode': 'subscribe',
        'hub.verify_token': 'wrong-token',
        'hub.challenge': 'challenge123',
      });

      const response = handleVerificationChallenge(params, TEST_VERIFY_TOKEN);
      expect(response.status).toBe(403);
    });

    it('should reject missing mode', () => {
      const params = new URLSearchParams({
        'hub.verify_token': TEST_VERIFY_TOKEN,
        'hub.challenge': 'challenge123',
      });

      const response = handleVerificationChallenge(params, TEST_VERIFY_TOKEN);
      expect(response.status).toBe(403);
    });

    it('should reject wrong mode', () => {
      const params = new URLSearchParams({
        'hub.mode': 'unsubscribe',
        'hub.verify_token': TEST_VERIFY_TOKEN,
        'hub.challenge': 'challenge123',
      });

      const response = handleVerificationChallenge(params, TEST_VERIFY_TOKEN);
      expect(response.status).toBe(403);
    });

    it('should reject missing challenge', () => {
      const params = new URLSearchParams({
        'hub.mode': 'subscribe',
        'hub.verify_token': TEST_VERIFY_TOKEN,
      });

      const response = handleVerificationChallenge(params, TEST_VERIFY_TOKEN);
      expect(response.status).toBe(403);
    });
  });

  describe('WebhookValidator class', () => {
    it('should create validator instance', () => {
      const validator = createWebhookValidator({
        secret: TEST_SECRET,
        verifyToken: TEST_VERIFY_TOKEN,
      });

      expect(validator).toBeDefined();
    });

    it('should verify signature via instance method', () => {
      const validator = createWebhookValidator({
        secret: TEST_SECRET,
        verifyToken: TEST_VERIFY_TOKEN,
      });

      const body = '{"test": "data"}';
      const signature = createSignature(body, TEST_SECRET);

      expect(validator.verifySignature(signature, body)).toBe(true);
    });

    it('should parse event via instance method', () => {
      const validator = createWebhookValidator({
        secret: TEST_SECRET,
        verifyToken: TEST_VERIFY_TOKEN,
      });

      const event = validator.parseEvent(validPayload);
      expect(event).not.toBeNull();
    });

    it('should validate via instance method', () => {
      const validator = createWebhookValidator({
        secret: TEST_SECRET,
        verifyToken: TEST_VERIFY_TOKEN,
      });

      const signature = createSignature(validPayload, TEST_SECRET);
      const result = validator.validate(signature, validPayload);

      expect(result.valid).toBe(true);
    });

    it('should handle challenge via instance method', () => {
      const validator = createWebhookValidator({
        secret: TEST_SECRET,
        verifyToken: TEST_VERIFY_TOKEN,
      });

      const params = new URLSearchParams({
        'hub.mode': 'subscribe',
        'hub.verify_token': TEST_VERIFY_TOKEN,
        'hub.challenge': 'test123',
      });

      const response = validator.handleChallenge(params);
      expect(response.status).toBe(200);
    });
  });
});
