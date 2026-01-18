/**
 * Intent Detection Module
 * Fast pre-LLM intent classification
 */

export {
	detectIntent,
	type Intent,
	type IntentResult,
	isGreeting,
	shouldSkipTools,
} from "./detector.js";
