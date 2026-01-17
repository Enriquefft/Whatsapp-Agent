/**
 * T104: State merger
 *
 * Provides functions for merging state updates with various strategies.
 */

import type { ConversationState } from '../../types/state.js';
import type { StateReducer } from './reducer.js';

/**
 * Merge state update into current state using a reducer
 *
 * @example
 * ```typescript
 * const newState = mergeState(currentState, { currentNode: 'next' }, reducer);
 * ```
 */
export function mergeState<S>(
  current: S,
  update: Partial<S>,
  reducer: StateReducer<S>
): S {
  return reducer(current, update);
}

/**
 * Deep merge two objects recursively
 *
 * - Objects are merged recursively
 * - Arrays are replaced (not merged)
 * - Primitives are replaced
 * - undefined values in update are ignored
 */
export function deepMergeState<S extends Record<string, unknown>>(
  current: S,
  update: Partial<S>
): S {
  const result = { ...current } as Record<string, unknown>;

  for (const [key, value] of Object.entries(update)) {
    if (value === undefined) continue;

    if (
      value !== null &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      key in result &&
      result[key] !== null &&
      typeof result[key] === 'object' &&
      !Array.isArray(result[key])
    ) {
      // Recursively merge objects
      result[key] = deepMergeState(
        result[key] as Record<string, unknown>,
        value as Record<string, unknown>
      );
    } else {
      // Replace value
      result[key] = value;
    }
  }

  return result as S;
}

/**
 * Shallow merge - simply spread update over current
 *
 * @example
 * ```typescript
 * const newState = shallowMergeState(
 *   { a: 1, b: { x: 1 } },
 *   { b: { y: 2 } }
 * );
 * // Result: { a: 1, b: { y: 2 } } - note: b.x is lost
 * ```
 */
export function shallowMergeState<S extends Record<string, unknown>>(
  current: S,
  update: Partial<S>
): S {
  return { ...current, ...update };
}

/**
 * Immutable update that preserves referential equality when possible
 */
export function immutableMergeState<S extends Record<string, unknown>>(
  current: S,
  update: Partial<S>
): S {
  // Check if any values actually changed
  let hasChanges = false;

  for (const key of Object.keys(update)) {
    if (update[key as keyof S] !== current[key as keyof S]) {
      hasChanges = true;
      break;
    }
  }

  if (!hasChanges) {
    return current;
  }

  return { ...current, ...update };
}

/**
 * Merge with transformation - apply a transform to update values
 */
export function transformMergeState<S extends Record<string, unknown>>(
  current: S,
  update: Partial<S>,
  transform: <K extends keyof S>(key: K, value: S[K]) => S[K]
): S {
  const result = { ...current };

  for (const key of Object.keys(update) as Array<keyof S>) {
    if (update[key] !== undefined) {
      result[key] = transform(key, update[key] as S[keyof S]);
    }
  }

  return result;
}

/**
 * Merge with selective deep merge - only deep merge specified fields
 */
export function selectiveDeepMergeState<S extends Record<string, unknown>>(
  current: S,
  update: Partial<S>,
  deepMergeFields: Set<keyof S>
): S {
  const result = { ...current };

  for (const key of Object.keys(update) as Array<keyof S>) {
    const value = update[key];
    if (value === undefined) continue;

    if (
      deepMergeFields.has(key) &&
      value !== null &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      current[key] !== null &&
      typeof current[key] === 'object' &&
      !Array.isArray(current[key])
    ) {
      result[key] = deepMergeState(
        current[key] as Record<string, unknown>,
        value as Record<string, unknown>
      ) as S[keyof S];
    } else {
      result[key] = value as S[keyof S];
    }
  }

  return result;
}

/**
 * Create a merge function with preset options
 */
export function createMerger<S extends Record<string, unknown>>(options: {
  strategy: 'shallow' | 'deep' | 'immutable';
  deepMergeFields?: Set<keyof S>;
}): (current: S, update: Partial<S>) => S {
  switch (options.strategy) {
    case 'deep':
      if (options.deepMergeFields) {
        return (current, update) =>
          selectiveDeepMergeState(current, update, options.deepMergeFields!);
      }
      return deepMergeState;
    case 'immutable':
      return immutableMergeState;
    case 'shallow':
    default:
      return shallowMergeState;
  }
}

// =============================================================================
// Specialized Mergers for Common State Shapes
// =============================================================================

/**
 * Merge function for ConversationState
 *
 * - messages: appended
 * - data: deep merged
 * - currentNode: replaced
 * - updatedAt: set to now
 */
export function mergeConversationState(
  current: ConversationState,
  update: Partial<ConversationState>
): ConversationState {
  const result: ConversationState = {
    ...current,
    updatedAt: new Date(),
  };

  // Handle messages - append if provided
  if (update.messages) {
    result.messages = [...current.messages, ...update.messages];
  }

  // Handle data - deep merge if provided
  if (update.data) {
    result.data = deepMergeState(
      current.data as Record<string, unknown>,
      update.data as Record<string, unknown>
    );
  }

  // Handle simple fields - replace
  if (update.conversationId !== undefined) {
    result.conversationId = update.conversationId;
  }
  if (update.currentNode !== undefined) {
    result.currentNode = update.currentNode;
  }
  if (update.createdAt !== undefined) {
    result.createdAt = update.createdAt;
  }

  return result;
}

/**
 * Patch state at a specific path
 */
export function patchStateAtPath<S extends Record<string, unknown>>(
  current: S,
  path: string[],
  value: unknown
): S {
  if (path.length === 0) {
    return value as S;
  }

  const head = path[0];
  const rest = path.slice(1);

  if (!head) {
    return value as S;
  }

  const currentValue = current[head as keyof S];

  if (rest.length === 0) {
    return { ...current, [head]: value } as S;
  }

  if (typeof currentValue !== 'object' || currentValue === null) {
    return {
      ...current,
      [head]: patchStateAtPath({}, rest, value),
    } as S;
  }

  return {
    ...current,
    [head]: patchStateAtPath(
      currentValue as Record<string, unknown>,
      rest,
      value
    ),
  } as S;
}

/**
 * Get value at a specific path
 */
export function getStateAtPath<S extends Record<string, unknown>>(
  state: S,
  path: string[]
): unknown {
  let current: unknown = state;

  for (const key of path) {
    if (current === null || typeof current !== 'object') {
      return undefined;
    }
    current = (current as Record<string, unknown>)[key];
  }

  return current;
}
