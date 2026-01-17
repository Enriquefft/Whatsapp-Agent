/**
 * State Management System
 *
 * Provides state reduction, merging, and validation for graph workflows.
 */

// State reducer pattern (T103)
export {
  type FieldReducer,
  type StateReducerConfig,
  type StateReducer,
  createStateReducer,
  reducers,
  defaultStateReducer,
  composeReducers,
  conditionalReducer,
} from './reducer.js';

// State merger (T104)
export {
  mergeState,
  deepMergeState,
  shallowMergeState,
  immutableMergeState,
  transformMergeState,
  selectiveDeepMergeState,
  createMerger,
  mergeConversationState,
  patchStateAtPath,
  getStateAtPath,
} from './merger.js';

// State validation (T105)
export {
  type StateValidationResult,
  type CustomValidator,
  validateState,
  assertValidState,
  StateValidationError,
  ensureValidState,
  validatePartialState,
  validateWithCustom,
  validateStateComplete,
  validators,
  createStrictValidator,
  createPassthroughValidator,
  coerceState,
  safeCoerceState,
} from './validator.js';
