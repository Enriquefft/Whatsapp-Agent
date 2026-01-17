/**
 * T105: State validation
 *
 * Provides functions for validating state against schemas
 * and custom validators.
 */

import { z } from 'zod';
import type { ConversationState } from '../../types/state.js';

/**
 * Result of state validation
 */
export interface StateValidationResult<S = ConversationState> {
  /** Whether the state is valid */
  valid: boolean;
  /** Validation errors if invalid */
  errors: z.ZodError | null;
  /** The validated state (with defaults applied) */
  data: S | null;
}

/**
 * Validate state against a Zod schema
 *
 * @example
 * ```typescript
 * const result = validateState(state, ConversationStateSchema);
 * if (!result.valid) {
 *   console.error('Validation errors:', result.errors);
 * }
 * ```
 */
export function validateState<S>(
  state: unknown,
  schema: z.ZodSchema<S>
): StateValidationResult<S> {
  const result = schema.safeParse(state);

  if (result.success) {
    return {
      valid: true,
      errors: null,
      data: result.data,
    };
  }

  return {
    valid: false,
    errors: result.error,
    data: null,
  };
}

/**
 * Assert that state is valid, throwing if not
 *
 * @example
 * ```typescript
 * assertValidState(state, ConversationStateSchema);
 * // state is now typed as ConversationState
 * ```
 */
export function assertValidState<S>(
  state: unknown,
  schema: z.ZodSchema<S>
): asserts state is S {
  const result = schema.safeParse(state);

  if (!result.success) {
    const messages = result.error.issues
      .map((e) => `${e.path.join('.')}: ${e.message}`)
      .join('; ');
    throw new StateValidationError(`State validation failed: ${messages}`, result.error);
  }
}

/**
 * Error thrown when state validation fails
 */
export class StateValidationError extends Error {
  constructor(
    message: string,
    public readonly zodError: z.ZodError
  ) {
    super(message);
    this.name = 'StateValidationError';
  }

  /**
   * Get formatted error messages
   */
  getMessages(): string[] {
    return this.zodError.issues.map(
      (e) => `${e.path.join('.')}: ${e.message}`
    );
  }

  /**
   * Get errors by field path
   */
  getErrorsByField(): Record<string, string[]> {
    const result: Record<string, string[]> = {};

    for (const error of this.zodError.issues) {
      const path = error.path.join('.');
      if (!result[path]) {
        result[path] = [];
      }
      result[path].push(error.message);
    }

    return result;
  }
}

/**
 * Validate state and return it if valid, or throw
 */
export function ensureValidState<S>(
  state: unknown,
  schema: z.ZodSchema<S>
): S {
  assertValidState(state, schema);
  return state;
}

/**
 * Partially validate state - only check provided fields
 */
export function validatePartialState<S extends z.ZodRawShape>(
  state: unknown,
  schema: z.ZodObject<S>
) {
  const partialSchema = schema.partial();
  return validateState(state, partialSchema);
}

// =============================================================================
// Custom Validators
// =============================================================================

/**
 * Custom validator function type
 */
export type CustomValidator<S = ConversationState> = (
  state: S
) => boolean | string | string[];

/**
 * Validate state with custom validators
 */
export function validateWithCustom<S>(
  state: S,
  ...validators: Array<CustomValidator<S>>
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  for (const validator of validators) {
    const result = validator(state);

    if (typeof result === 'boolean') {
      if (!result) {
        errors.push('Custom validation failed');
      }
    } else if (typeof result === 'string') {
      errors.push(result);
    } else if (Array.isArray(result)) {
      errors.push(...result);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Combine schema validation with custom validators
 */
export function validateStateComplete<S>(
  state: unknown,
  schema: z.ZodSchema<S>,
  customValidators?: Array<CustomValidator<S>>
): {
  valid: boolean;
  schemaErrors: z.ZodError | null;
  customErrors: string[];
  data: S | null;
} {
  // First, validate against schema
  const schemaResult = validateState(state, schema);

  if (!schemaResult.valid) {
    return {
      valid: false,
      schemaErrors: schemaResult.errors,
      customErrors: [],
      data: null,
    };
  }

  // Then, run custom validators
  if (customValidators && customValidators.length > 0) {
    const customResult = validateWithCustom(schemaResult.data!, ...customValidators);

    if (!customResult.valid) {
      return {
        valid: false,
        schemaErrors: null,
        customErrors: customResult.errors,
        data: schemaResult.data,
      };
    }
  }

  return {
    valid: true,
    schemaErrors: null,
    customErrors: [],
    data: schemaResult.data,
  };
}

// =============================================================================
// Common Validators
// =============================================================================

/**
 * Built-in validators for common state checks
 */
export const validators = {
  /**
   * Ensure a field has a value
   */
  required: <S, K extends keyof S>(field: K): CustomValidator<S> =>
    (state) => {
      if (state[field] == null) {
        return `Field "${String(field)}" is required`;
      }
      return true;
    },

  /**
   * Ensure a field matches a pattern
   */
  matches: <S>(field: keyof S, pattern: RegExp): CustomValidator<S> =>
    (state) => {
      const value = state[field];
      if (typeof value !== 'string' || !pattern.test(value)) {
        return `Field "${String(field)}" must match pattern ${pattern}`;
      }
      return true;
    },

  /**
   * Ensure an array has items
   */
  nonEmpty: <S>(field: keyof S): CustomValidator<S> =>
    (state) => {
      const value = state[field];
      if (!Array.isArray(value) || value.length === 0) {
        return `Field "${String(field)}" must not be empty`;
      }
      return true;
    },

  /**
   * Ensure a number is in range
   */
  inRange: <S>(field: keyof S, min: number, max: number): CustomValidator<S> =>
    (state) => {
      const value = state[field] as number;
      if (typeof value !== 'number' || value < min || value > max) {
        return `Field "${String(field)}" must be between ${min} and ${max}`;
      }
      return true;
    },

  /**
   * Ensure a field equals a specific value
   */
  equals: <S, K extends keyof S>(field: K, expected: S[K]): CustomValidator<S> =>
    (state) => {
      if (state[field] !== expected) {
        return `Field "${String(field)}" must equal ${String(expected)}`;
      }
      return true;
    },

  /**
   * Ensure a field is one of allowed values
   */
  oneOf: <S, K extends keyof S>(field: K, allowed: S[K][]): CustomValidator<S> =>
    (state) => {
      if (!allowed.includes(state[field])) {
        return `Field "${String(field)}" must be one of: ${allowed.join(', ')}`;
      }
      return true;
    },

  /**
   * Custom condition with message
   */
  custom: <S>(
    predicate: (state: S) => boolean,
    message: string
  ): CustomValidator<S> =>
    (state) => predicate(state) || message,
};

// =============================================================================
// State Shape Helpers
// =============================================================================

/**
 * Create a strict state validator that fails on extra fields
 */
export function createStrictValidator<S extends z.ZodRawShape>(
  schema: z.ZodObject<S>
) {
  return z.strictObject(schema.shape);
}

/**
 * Create a passthrough validator that allows extra fields
 */
export function createPassthroughValidator<S extends z.ZodRawShape>(
  schema: z.ZodObject<S>
) {
  return z.looseObject(schema.shape);
}

/**
 * Validate and coerce state to proper types
 */
export function coerceState<S>(
  state: unknown,
  schema: z.ZodSchema<S>
): S {
  return schema.parse(state);
}

/**
 * Safe coerce - returns null if invalid
 */
export function safeCoerceState<S>(
  state: unknown,
  schema: z.ZodSchema<S>
): S | null {
  const result = schema.safeParse(state);
  return result.success ? result.data : null;
}
