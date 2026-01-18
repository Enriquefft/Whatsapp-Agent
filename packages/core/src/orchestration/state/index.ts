/**
 * State Management System
 *
 * Provides state reduction, merging, and validation for graph workflows.
 */

// State merger (T104)
export {
	createMerger,
	deepMergeState,
	getStateAtPath,
	immutableMergeState,
	mergeConversationState,
	mergeState,
	patchStateAtPath,
	selectiveDeepMergeState,
	shallowMergeState,
	transformMergeState,
} from "./merger.js";
// State reducer pattern (T103)
export {
	composeReducers,
	conditionalReducer,
	createStateReducer,
	defaultStateReducer,
	type FieldReducer,
	reducers,
	type StateReducer,
	type StateReducerConfig,
} from "./reducer.js";

// State validation (T105)
export {
	assertValidState,
	type CustomValidator,
	coerceState,
	createPassthroughValidator,
	createStrictValidator,
	ensureValidState,
	StateValidationError,
	type StateValidationResult,
	safeCoerceState,
	validatePartialState,
	validateState,
	validateStateComplete,
	validateWithCustom,
	validators,
} from "./validator.js";
