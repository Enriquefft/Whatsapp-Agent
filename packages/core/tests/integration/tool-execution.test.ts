/**
 * T033: Integration test for tool execution
 *
 * Tests that tools can be defined, validated, and their contracts work correctly.
 */

import { describe, it, expect } from 'bun:test';
import { defineTool } from '../../src/types/tool.ts';
import { z } from 'zod';

describe('Tool Execution', () => {
  describe('defineTool', () => {
    it('should create a valid tool definition', () => {
      const tool = defineTool({
        name: 'get_weather',
        description: 'Get current weather for a location',
        parameters: z.object({
          location: z.string(),
          units: z.enum(['celsius', 'fahrenheit']).optional(),
        }),
        execute: async ({ location, units }) => {
          return {
            location,
            temperature: 72,
            units: units ?? 'fahrenheit',
            conditions: 'sunny',
          };
        },
      });

      expect(tool.name).toBe('get_weather');
      expect(tool.description).toBe('Get current weather for a location');
      expect(tool.parameters).toBeDefined();
      expect(typeof tool.execute).toBe('function');
    });

    it('should execute tool with valid parameters', async () => {
      const tool = defineTool({
        name: 'calculate_total',
        description: 'Calculate order total with tax',
        parameters: z.object({
          subtotal: z.number().positive(),
          taxRate: z.number().min(0).max(1),
        }),
        execute: async ({ subtotal, taxRate }) => {
          const tax = subtotal * taxRate;
          const total = subtotal + tax;
          return { subtotal, tax, total };
        },
      });

      const result = await tool.execute(
        { subtotal: 100, taxRate: 0.08 },
        {
          conversationId: 'test-conv',
          userId: 'test-user',
          channel: 'text' as const,
        }
      );

      expect(result).toEqual({
        subtotal: 100,
        tax: 8,
        total: 108,
      });
    });

    it('should reject invalid tool names', () => {
      expect(() =>
        defineTool({
          name: 'invalid name with spaces',
          description: 'Test tool',
          parameters: z.object({}),
          execute: async () => ({}),
        })
      ).toThrow('Tool name "invalid name with spaces" is invalid');
    });

    it('should reject tool names that are too long', () => {
      const longName = 'a'.repeat(65);
      expect(() =>
        defineTool({
          name: longName,
          description: 'Test tool',
          parameters: z.object({}),
          execute: async () => ({}),
        })
      ).toThrow('Tool name');
    });

    it('should reject descriptions that are too long', () => {
      const longDescription = 'a'.repeat(1025);
      expect(() =>
        defineTool({
          name: 'test_tool',
          description: longDescription,
          parameters: z.object({}),
          execute: async () => ({}),
        })
      ).toThrow('Tool description is too long');
    });

    it('should handle tool execution errors gracefully', async () => {
      const tool = defineTool({
        name: 'failing_tool',
        description: 'A tool that fails',
        parameters: z.object({
          shouldFail: z.boolean(),
        }),
        execute: async ({ shouldFail }) => {
          if (shouldFail) {
            throw new Error('Tool execution failed');
          }
          return { success: true };
        },
      });

      await expect(
        tool.execute(
          { shouldFail: true },
          {
            conversationId: 'test-conv',
            userId: 'test-user',
            channel: 'text' as const,
          }
        )
      ).rejects.toThrow('Tool execution failed');
    });

    it('should pass context to tool execution', async () => {
      const tool = defineTool({
        name: 'context_aware_tool',
        description: 'A tool that uses context',
        parameters: z.object({
          action: z.string(),
        }),
        execute: async ({ action }, context) => {
          return {
            action,
            conversationId: context.conversationId,
            userId: context.userId,
            channel: context.channel,
          };
        },
      });

      const result = await tool.execute(
        { action: 'test' },
        {
          conversationId: 'conv-123',
          userId: 'user-456',
          channel: 'text' as const,
          tenantId: 'tenant-789',
        }
      );

      expect(result).toEqual({
        action: 'test',
        conversationId: 'conv-123',
        userId: 'user-456',
        channel: 'text',
      });
    });
  });

  describe('Tool with complex parameters', () => {
    it('should handle nested object parameters', async () => {
      const tool = defineTool({
        name: 'create_order',
        description: 'Create a new order',
        parameters: z.object({
          customer: z.object({
            name: z.string(),
            email: z.string().email(),
          }),
          items: z.array(
            z.object({
              id: z.string(),
              quantity: z.number().positive(),
            })
          ),
          metadata: z.record(z.string(), z.unknown()).optional(),
        }),
        execute: async ({ customer, items }) => {
          return {
            orderId: 'order-123',
            customer,
            itemCount: items.length,
          };
        },
      });

      const result = await tool.execute(
        {
          customer: {
            name: 'John Doe',
            email: 'john@example.com',
          },
          items: [
            { id: 'item-1', quantity: 2 },
            { id: 'item-2', quantity: 1 },
          ],
        },
        {
          conversationId: 'test-conv',
          userId: 'test-user',
          channel: 'text' as const,
        }
      );

      expect(result.orderId).toBe('order-123');
      expect(result.customer.name).toBe('John Doe');
      expect(result.itemCount).toBe(2);
    });
  });
});
