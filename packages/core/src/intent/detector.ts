/**
 * Intent Detector
 * Fast regex-based intent detection for common message patterns
 * Used to optimize LLM behavior (e.g., skip tools for greetings)
 */

/**
 * Detected intent from user message
 */
export type Intent =
  | 'greeting'      // hi, hello, hey, etc.
  | 'farewell'      // bye, goodbye, thanks, etc.
  | 'affirmative'   // yes, yeah, sure, ok
  | 'negative'      // no, nope, cancel
  | 'unknown';      // needs LLM to determine

/**
 * Intent detection result
 */
export interface IntentResult {
  intent: Intent;
  confidence: number;
  skipTools: boolean;
}

// Greeting patterns - common ways to start a conversation
const GREETING_PATTERNS = [
  /^h(i|ey|ello|ola|owdy)[\s!.,?]*$/i,
  /^(good\s*)?(morning|afternoon|evening|day)[\s!.,?]*$/i,
  /^what'?s\s*up[\s!?,]*$/i,
  /^sup[\s!?,]*$/i,
  /^yo[\s!?,]*$/i,
];

// Farewell patterns
const FAREWELL_PATTERNS = [
  /^(bye|goodbye|cya|see\s*ya|later|thanks?|thank\s*you|cheers)[\s!.,?]*$/i,
  /^(have\s*a\s*)?(good|great|nice)\s*(day|one|night)[\s!.,?]*$/i,
];

// Affirmative patterns
const AFFIRMATIVE_PATTERNS = [
  /^(yes|yeah|yep|yup|sure|ok|okay|k|alright|correct|right|absolutely|definitely)[\s!.,?]*$/i,
];

// Negative patterns
const NEGATIVE_PATTERNS = [
  /^(no|nope|nah|cancel|nevermind|never\s*mind|forget\s*it)[\s!.,?]*$/i,
];

/**
 * Detect the intent of a user message
 *
 * @param text - User message text
 * @returns Intent detection result
 */
export function detectIntent(text: string | null | undefined): IntentResult {
  if (!text) {
    return { intent: 'unknown', confidence: 0, skipTools: false };
  }

  const trimmed = text.trim();

  // Check greeting patterns
  for (const pattern of GREETING_PATTERNS) {
    if (pattern.test(trimmed)) {
      return { intent: 'greeting', confidence: 0.95, skipTools: true };
    }
  }

  // Check farewell patterns
  for (const pattern of FAREWELL_PATTERNS) {
    if (pattern.test(trimmed)) {
      return { intent: 'farewell', confidence: 0.95, skipTools: true };
    }
  }

  // Check affirmative patterns
  for (const pattern of AFFIRMATIVE_PATTERNS) {
    if (pattern.test(trimmed)) {
      return { intent: 'affirmative', confidence: 0.90, skipTools: false };
    }
  }

  // Check negative patterns
  for (const pattern of NEGATIVE_PATTERNS) {
    if (pattern.test(trimmed)) {
      return { intent: 'negative', confidence: 0.90, skipTools: false };
    }
  }

  // Unknown intent - let LLM handle
  return { intent: 'unknown', confidence: 0, skipTools: false };
}

/**
 * Check if a message is a simple greeting
 */
export function isGreeting(text: string | null | undefined): boolean {
  return detectIntent(text).intent === 'greeting';
}

/**
 * Check if tools should be skipped for this message
 */
export function shouldSkipTools(text: string | null | undefined): boolean {
  return detectIntent(text).skipTools;
}
