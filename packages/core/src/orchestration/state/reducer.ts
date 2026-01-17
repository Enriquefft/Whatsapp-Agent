/**
 * T103: State reducer pattern
 *
 * Provides configurable reducers for merging state updates
 * from node execution results into the conversation state.
 */

import type { ConversationState } from '../../types/state.js';

/**
 * A reducer function for a single field
 */
export type FieldReducer<T> = (current: T, update: T) => T;

/**
 * Configuration for state reduction - maps field names to reducers
 */
export type StateReducerConfig<S> = {
  [K in keyof S]?: FieldReducer<S[K]>;
};

/**
 * A complete state reducer function
 */
export type StateReducer<S = ConversationState> = (
  current: S,
  update: Partial<S>
) => S;

/**
 * Create a state reducer from field-level reducer configuration
 *
 * @example
 * ```typescript
 * const reducer = createStateReducer<MyState>({
 *   messages: reducers.append(),
 *   data: reducers.merge(),
 *   currentNode: reducers.replace(),
 * });
 *
 * const newState = reducer(currentState, { messages: [newMsg] });
 * ```
 */
export function createStateReducer<S extends Record<string, unknown>>(
  config: StateReducerConfig<S>
): StateReducer<S> {
  return (current: S, update: Partial<S>): S => {
    const result = { ...current };

    for (const key of Object.keys(update) as Array<keyof S>) {
      const value = update[key];
      if (value === undefined) continue;

      const fieldReducer = config[key];
      if (fieldReducer) {
        // Use custom reducer for this field
        result[key] = fieldReducer(current[key], value as S[keyof S]);
      } else {
        // Default: replace value
        result[key] = value as S[keyof S];
      }
    }

    return result;
  };
}

// =============================================================================
// Built-in Field Reducers
// =============================================================================

/**
 * Collection of built-in field reducer factories
 */
export const reducers = {
  /**
   * Replace the current value with the update (default behavior)
   */
  replace: <T>(): FieldReducer<T> => (_current: T, update: T) => update,

  /**
   * Append update array to current array
   */
  append: <T>(): FieldReducer<T[]> => (current: T[], update: T[]) => [
    ...current,
    ...update,
  ],

  /**
   * Prepend update array to current array
   */
  prepend: <T>(): FieldReducer<T[]> => (current: T[], update: T[]) => [
    ...update,
    ...current,
  ],

  /**
   * Shallow merge objects
   */
  merge: <T extends Record<string, unknown>>(): FieldReducer<T> =>
    (current: T, update: T) => ({ ...current, ...update }),

  /**
   * Deep merge objects
   */
  deepMerge: <T extends Record<string, unknown>>(): FieldReducer<T> =>
    (current: T, update: T) => deepMergeObjects(current, update) as T,

  /**
   * Increment a number
   */
  increment: (): FieldReducer<number> => (current: number, update: number) =>
    current + update,

  /**
   * Decrement a number
   */
  decrement: (): FieldReducer<number> => (current: number, update: number) =>
    current - update,

  /**
   * Keep the latest array (replaces current with update)
   */
  latest: <T>(): FieldReducer<T[]> => (_current: T[], update: T[]) => update,

  /**
   * Use update only if current is null or undefined
   */
  ifNull: <T>(): FieldReducer<T | null | undefined> =>
    (current: T | null | undefined, update: T | null | undefined) =>
      current ?? update,

  /**
   * Use update only if it's not null or undefined
   */
  ifNotNull: <T>(): FieldReducer<T | null | undefined> =>
    (current: T | null | undefined, update: T | null | undefined) =>
      update ?? current,

  /**
   * Maximum of two numbers
   */
  max: (): FieldReducer<number> => (current: number, update: number) =>
    Math.max(current, update),

  /**
   * Minimum of two numbers
   */
  min: (): FieldReducer<number> => (current: number, update: number) =>
    Math.min(current, update),

  /**
   * Keep only unique values in array
   */
  uniqueAppend: <T>(): FieldReducer<T[]> => (current: T[], update: T[]) =>
    [...new Set([...current, ...update])],

  /**
   * Merge arrays of objects by a key field
   */
  mergeByKey: <T extends Record<string, unknown>>(
    keyField: keyof T
  ): FieldReducer<T[]> =>
    (current: T[], update: T[]) => {
      const map = new Map<unknown, T>();
      for (const item of current) {
        map.set(item[keyField], item);
      }
      for (const item of update) {
        const existing = map.get(item[keyField]);
        if (existing) {
          map.set(item[keyField], { ...existing, ...item });
        } else {
          map.set(item[keyField], item);
        }
      }
      return Array.from(map.values());
    },

  /**
   * Custom reducer from a function
   */
  custom: <T>(fn: (current: T, update: T) => T): FieldReducer<T> => fn,

  /**
   * Boolean OR
   */
  or: (): FieldReducer<boolean> => (current: boolean, update: boolean) =>
    current || update,

  /**
   * Boolean AND
   */
  and: (): FieldReducer<boolean> => (current: boolean, update: boolean) =>
    current && update,

  /**
   * Keep only last N items in array
   */
  lastN: <T>(n: number): FieldReducer<T[]> =>
    (current: T[], update: T[]) => {
      const combined = [...current, ...update];
      return combined.slice(-n);
    },

  /**
   * Keep only first N items in array
   */
  firstN: <T>(n: number): FieldReducer<T[]> =>
    (current: T[], update: T[]) => {
      const combined = [...current, ...update];
      return combined.slice(0, n);
    },
};

// =============================================================================
// Helper Functions
// =============================================================================

/**
 * Deep merge two objects recursively
 */
function deepMergeObjects(
  current: Record<string, unknown>,
  update: Record<string, unknown>
): Record<string, unknown> {
  const result = { ...current };

  for (const [key, value] of Object.entries(update)) {
    if (
      value !== null &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      key in result &&
      typeof result[key] === 'object' &&
      !Array.isArray(result[key])
    ) {
      result[key] = deepMergeObjects(
        result[key] as Record<string, unknown>,
        value as Record<string, unknown>
      );
    } else {
      result[key] = value;
    }
  }

  return result;
}

/**
 * Default state reducer - simple shallow merge
 */
export const defaultStateReducer: StateReducer<Record<string, unknown>> = (
  current,
  update
) => ({ ...current, ...update });

/**
 * Create a composed reducer from multiple reducers
 */
export function composeReducers<S>(
  ...reducersList: Array<StateReducer<S>>
): StateReducer<S> {
  return (current: S, update: Partial<S>): S => {
    let result = current;
    for (const reducer of reducersList) {
      result = reducer(result, update);
    }
    return result;
  };
}

/**
 * Create a reducer that applies updates conditionally
 */
export function conditionalReducer<S>(
  condition: (state: S, update: Partial<S>) => boolean,
  reducer: StateReducer<S>,
  fallback?: StateReducer<S>
): StateReducer<S> {
  return (current: S, update: Partial<S>): S => {
    if (condition(current, update)) {
      return reducer(current, update);
    }
    return fallback ? fallback(current, update) : current;
  };
}
