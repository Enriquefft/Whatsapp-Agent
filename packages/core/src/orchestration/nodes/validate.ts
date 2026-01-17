/**
 * T112: Validation node
 *
 * A built-in node for validating conversation state against schemas
 * or custom validators. Supports retry loops for user input correction.
 */

import { z } from 'zod';
import type { ConversationState } from '../../types/state.js';
import { defineNode, type GraphNode, type NodeContext } from '../node.js';

/**
 * Validation result
 */
export interface ValidationNodeResult {
  /** Whether validation passed */
  isValid: boolean;
  /** Validation errors if any */
  errors: string[];
  /** Number of validation attempts */
  attempts: number;
  /** Fields that failed validation */
  failedFields?: string[];
}

/**
 * Configuration for the validation node
 */
export interface ValidateNodeConfig<S = ConversationState> {
  /** Zod schema to validate against */
  schema?: z.ZodSchema<Partial<S>>;
  /** Custom validator function */
  validator?: (state: S) => boolean | string | string[];
  /** Fields to validate (if using field-level validation) */
  fields?: Array<{
    name: keyof S | string;
    schema?: z.ZodSchema;
    validator?: (value: unknown, state: S) => boolean | string;
    required?: boolean;
  }>;
  /** Maximum validation attempts before giving up (default: 3) */
  maxAttempts?: number;
  /** Field to store validation result (default: 'isValid') */
  outputField?: keyof S | string;
  /** Field to store number of attempts (default: 'validationAttempts') */
  attemptsField?: keyof S | string;
  /** Field to store validation errors (default: 'validationErrors') */
  errorsField?: keyof S | string;
  /** Custom error message generator */
  formatError?: (errors: string[]) => string;
  /** Node name (default: 'validate') */
  name?: string;
  /** Node ID (default: 'validate') */
  id?: string;
  /** Custom retry policy */
  retryPolicy?: {
    maxAttempts: number;
    backoffMs: number;
  };
}

/**
 * Create a validation node
 *
 * @example
 * ```typescript
 * // Schema-based validation
 * const validateOrder = createValidateNode({
 *   schema: z.object({
 *     orderId: z.string().min(1),
 *     quantity: z.number().positive(),
 *   }),
 *   maxAttempts: 3,
 * });
 *
 * // Custom validator
 * const validateAge = createValidateNode({
 *   validator: (state) => {
 *     if (state.data.age < 18) {
 *       return 'You must be 18 or older';
 *     }
 *     return true;
 *   },
 * });
 * ```
 */
export function createValidateNode<S extends ConversationState = ConversationState>(
  config: ValidateNodeConfig<S>
): GraphNode<S> {
  const {
    schema,
    validator,
    fields,
    maxAttempts = 3,
    outputField = 'isValid',
    attemptsField = 'validationAttempts',
    errorsField = 'validationErrors',
    formatError,
    name = 'validate',
    id = 'validate',
    retryPolicy,
  } = config;

  return defineNode<S>({
    id,
    name,
    retryPolicy: retryPolicy ?? {
      maxAttempts: 1, // Validation itself doesn't need retries
      backoffMs: 0,
    },
    timeout: 5000, // Quick timeout for validation

    async execute(state: S, context: NodeContext): Promise<Partial<S>> {
      // Get current attempt count
      const currentAttempts = ((state[attemptsField as keyof S] as number) ?? 0) + 1;

      // Collect all validation errors
      const errors: string[] = [];
      const failedFields: string[] = [];

      // Schema validation
      if (schema) {
        const schemaErrors = validateWithSchema(state, schema);
        errors.push(...schemaErrors);
      }

      // Custom validator
      if (validator) {
        const customErrors = runCustomValidator(state, validator);
        errors.push(...customErrors);
      }

      // Field-level validation
      if (fields) {
        const fieldErrors = validateFields(state, fields);
        errors.push(...fieldErrors.errors);
        failedFields.push(...fieldErrors.failedFields);
      }

      const isValid = errors.length === 0;

      // Log validation result
      if (isValid) {
        context.logger?.debug?.('Validation passed');
      } else {
        context.logger?.debug?.(`Validation failed: ${errors.join(', ')}`);
      }

      // Format error message if provided
      const formattedErrors = errors.length > 0
        ? (formatError ? formatError(errors) : errors)
        : [];

      // Build the state update
      const update: Record<string, unknown> = {
        [outputField as string]: isValid,
        [attemptsField as string]: currentAttempts,
        [errorsField as string]: formattedErrors,
      };

      // Add failed fields if any
      if (failedFields.length > 0) {
        update['failedFields'] = failedFields;
      }

      // Track if max attempts exceeded
      update['maxAttemptsExceeded'] = currentAttempts >= maxAttempts && !isValid;

      return update as Partial<S>;
    },
  });
}

/**
 * Validate state against a Zod schema
 */
function validateWithSchema<S>(
  state: S,
  schema: z.ZodSchema<Partial<S>>
): string[] {
  const result = schema.safeParse(state);

  if (result.success) {
    return [];
  }

  return result.error.issues.map((e) => {
    const path = e.path.join('.');
    return path ? `${path}: ${e.message}` : e.message;
  });
}

/**
 * Run custom validator
 */
function runCustomValidator<S>(
  state: S,
  validator: (state: S) => boolean | string | string[]
): string[] {
  const result = validator(state);

  if (typeof result === 'boolean') {
    return result ? [] : ['Validation failed'];
  }

  if (typeof result === 'string') {
    return result ? [result] : [];
  }

  return result;
}

/**
 * Validate individual fields
 */
function validateFields<S>(
  state: S,
  fields: ValidateNodeConfig<S>['fields']
): { errors: string[]; failedFields: string[] } {
  const errors: string[] = [];
  const failedFields: string[] = [];

  for (const field of fields ?? []) {
    const fieldName = field.name as string;
    const value = getNestedValue(state, fieldName);

    // Check required
    if (field.required && (value === undefined || value === null || value === '')) {
      errors.push(`${fieldName} is required`);
      failedFields.push(fieldName);
      continue;
    }

    // Skip optional empty fields
    if (value === undefined || value === null) {
      continue;
    }

    // Schema validation
    if (field.schema) {
      const result = field.schema.safeParse(value);
      if (!result.success) {
        const fieldErrors = result.error.issues.map((e) => `${fieldName}: ${e.message}`);
        errors.push(...fieldErrors);
        failedFields.push(fieldName);
        continue;
      }
    }

    // Custom validator
    if (field.validator) {
      const result = field.validator(value, state);
      if (typeof result === 'string') {
        errors.push(result);
        failedFields.push(fieldName);
      } else if (result === false) {
        errors.push(`${fieldName} is invalid`);
        failedFields.push(fieldName);
      }
    }
  }

  return { errors, failedFields };
}

/**
 * Get nested value from object using dot notation
 */
function getNestedValue<S>(obj: S, path: string): unknown {
  const parts = path.split('.');
  let current: unknown = obj;

  for (const part of parts) {
    if (current === null || typeof current !== 'object') {
      return undefined;
    }
    current = (current as Record<string, unknown>)[part];
  }

  return current;
}

// =============================================================================
// Specialized Validators
// =============================================================================

/**
 * Create a required fields validator
 *
 * @example
 * ```typescript
 * const validateRequired = createRequiredFieldsValidator({
 *   fields: ['name', 'email', 'phone'],
 * });
 * ```
 */
export function createRequiredFieldsValidator<S extends ConversationState = ConversationState>(
  config: {
    fields: Array<keyof S | string>;
    customMessage?: (field: string) => string;
    id?: string;
    name?: string;
  }
): GraphNode<S> {
  return createValidateNode<S>({
    id: config.id ?? 'validate-required',
    name: config.name ?? 'validate-required',
    fields: config.fields.map((field) => ({
      name: field,
      required: true,
    })),
    formatError: (errors) => {
      if (config.customMessage) {
        const formattedErrors = errors.map((e) => {
          const match = e.match(/^(.+?) is required$/);
          const field = match?.[1];
          return field ? config.customMessage!(field) : e;
        });
        return formattedErrors.join('; ');
      }
      return errors.join('; ');
    },
  });
}

/**
 * Create an email validator
 */
export function createEmailValidator<S extends ConversationState = ConversationState>(
  config: {
    field?: keyof S | string;
    id?: string;
    name?: string;
  } = {}
): GraphNode<S> {
  const emailSchema = z.string().email('Please enter a valid email address');

  return createValidateNode<S>({
    id: config.id ?? 'validate-email',
    name: config.name ?? 'validate-email',
    fields: [
      {
        name: config.field ?? 'email',
        schema: emailSchema,
      },
    ],
  });
}

/**
 * Create a phone number validator
 */
export function createPhoneValidator<S extends ConversationState = ConversationState>(
  config: {
    field?: keyof S | string;
    pattern?: RegExp;
    id?: string;
    name?: string;
  } = {}
): GraphNode<S> {
  const phonePattern = config.pattern ?? /^\+?[1-9]\d{1,14}$/;

  return createValidateNode<S>({
    id: config.id ?? 'validate-phone',
    name: config.name ?? 'validate-phone',
    fields: [
      {
        name: config.field ?? 'phone',
        validator: (value) => {
          if (typeof value !== 'string') {
            return 'Phone number must be a string';
          }
          if (!phonePattern.test(value)) {
            return 'Please enter a valid phone number';
          }
          return true;
        },
      },
    ],
  });
}

/**
 * Create a range validator for numbers
 */
export function createRangeValidator<S extends ConversationState = ConversationState>(
  config: {
    field: keyof S | string;
    min?: number;
    max?: number;
    id?: string;
    name?: string;
  }
): GraphNode<S> {
  let schema = z.number();

  if (config.min !== undefined) {
    schema = schema.min(config.min, `Must be at least ${config.min}`);
  }

  if (config.max !== undefined) {
    schema = schema.max(config.max, `Must be at most ${config.max}`);
  }

  return createValidateNode<S>({
    id: config.id ?? 'validate-range',
    name: config.name ?? 'validate-range',
    fields: [
      {
        name: config.field,
        schema,
      },
    ],
  });
}

// =============================================================================
// Validation Loop Node
// =============================================================================

/**
 * Configuration for validation loop
 */
export interface ValidationLoopConfig<S = ConversationState>
  extends ValidateNodeConfig<S> {
  /** Message to send when validation fails */
  errorMessage?: string | ((errors: string[], state: S) => string);
  /** Message to send when max attempts exceeded */
  maxAttemptsMessage?: string | ((state: S) => string);
}

/**
 * Create a validation node that sends error messages back to the user
 *
 * This is useful for creating validation loops where the user
 * can correct their input.
 */
export function createValidationLoopNode<S extends ConversationState = ConversationState>(
  config: ValidationLoopConfig<S>
): GraphNode<S> {
  const {
    errorMessage = 'Please correct the following: {errors}',
    maxAttemptsMessage = "I'm sorry, but I wasn't able to understand. Let me connect you with a human agent.",
    ...validateConfig
  } = config;

  return defineNode<S>({
    id: validateConfig.id ?? 'validate-loop',
    name: validateConfig.name ?? 'validate-loop',
    retryPolicy: {
      maxAttempts: 1,
      backoffMs: 0,
    },
    timeout: 10000,

    async execute(state: S, context: NodeContext): Promise<Partial<S>> {
      // Run validation
      const validateNode = createValidateNode(validateConfig);
      const validationResult = await validateNode.execute(state, context);

      const outputKey = (validateConfig.outputField ?? 'isValid') as keyof Partial<S>;
      const errorsKey = (validateConfig.errorsField ?? 'validationErrors') as keyof Partial<S>;
      const attemptsKey = (validateConfig.attemptsField ?? 'validationAttempts') as keyof Partial<S>;

      const isValid = validationResult[outputKey];
      const errors = validationResult[errorsKey] as string[] | undefined ?? [];
      const attempts = (validationResult[attemptsKey] as number | undefined) ?? 0;

      const update: Record<string, unknown> = { ...validationResult };

      if (!isValid) {
        // Check if max attempts exceeded
        if (attempts >= (validateConfig.maxAttempts ?? 3)) {
          const message = typeof maxAttemptsMessage === 'function'
            ? maxAttemptsMessage(state)
            : maxAttemptsMessage;

          update['systemMessage'] = message;
          update['requiresHandoff'] = true;
        } else {
          // Send error message
          let message: string;

          if (typeof errorMessage === 'function') {
            message = errorMessage(errors, state);
          } else {
            message = errorMessage.replace('{errors}', errors.join('; '));
          }

          update['systemMessage'] = message;
        }
      }

      return update as Partial<S>;
    },
  });
}

// =============================================================================
// Conditional Validation
// =============================================================================

/**
 * Create a conditional validator that only runs when a condition is met
 */
export function createConditionalValidator<S extends ConversationState = ConversationState>(
  config: ValidateNodeConfig<S> & {
    condition: (state: S) => boolean;
  }
): GraphNode<S> {
  const { condition, ...validateConfig } = config;

  return defineNode<S>({
    id: validateConfig.id ?? 'validate-conditional',
    name: validateConfig.name ?? 'validate-conditional',
    retryPolicy: {
      maxAttempts: 1,
      backoffMs: 0,
    },
    timeout: 5000,

    async execute(state: S, context: NodeContext): Promise<Partial<S>> {
      // Check condition
      if (!condition(state)) {
        context.logger?.debug?.('Validation condition not met, skipping');
        return {
          [validateConfig.outputField ?? 'isValid']: true,
          [validateConfig.attemptsField ?? 'validationAttempts']: 0,
          [validateConfig.errorsField ?? 'validationErrors']: [] as string[],
          skippedValidation: true,
        } as unknown as Partial<S>;
      }

      // Run validation
      const validateNode = createValidateNode(validateConfig);
      return validateNode.execute(state, context);
    },
  });
}

// =============================================================================
// Composite Validation
// =============================================================================

/**
 * Create a validator that runs multiple validations in sequence
 */
export function createCompositeValidator<S extends ConversationState = ConversationState>(
  config: {
    validators: Array<ValidateNodeConfig<S>>;
    stopOnFirstError?: boolean;
    id?: string;
    name?: string;
    outputField?: keyof S | string;
    attemptsField?: keyof S | string;
    errorsField?: keyof S | string;
  }
): GraphNode<S> {
  const {
    validators,
    stopOnFirstError = false,
    id = 'validate-composite',
    name = 'validate-composite',
    outputField = 'isValid',
    attemptsField = 'validationAttempts',
    errorsField = 'validationErrors',
  } = config;

  return defineNode<S>({
    id,
    name,
    retryPolicy: {
      maxAttempts: 1,
      backoffMs: 0,
    },
    timeout: 10000,

    async execute(state: S, context: NodeContext): Promise<Partial<S>> {
      const allErrors: string[] = [];
      let currentState = state;

      for (const validatorConfig of validators) {
        const validatorNode = createValidateNode({
          ...validatorConfig,
          outputField: outputField as keyof S,
          errorsField: errorsField as keyof S,
        });

        const result = await validatorNode.execute(currentState, context);

        // Merge state
        currentState = { ...currentState, ...result } as S;

        // Collect errors
        const errors = result[errorsField as keyof S] as string[] | undefined;
        if (errors && errors.length > 0) {
          allErrors.push(...errors);

          if (stopOnFirstError) {
            break;
          }
        }
      }

      const isValid = allErrors.length === 0;

      return {
        [outputField as string]: isValid,
        [attemptsField as string]: ((state[attemptsField as keyof S] as number) ?? 0) + 1,
        [errorsField as string]: allErrors,
      } as Partial<S>;
    },
  });
}
