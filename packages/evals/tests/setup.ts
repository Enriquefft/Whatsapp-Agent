/**
 * Bun test setup file for @whatsagent/evals
 * Runs before all tests
 */

import { afterAll, afterEach, beforeAll, beforeEach } from "bun:test";

// Setup before all tests
beforeAll(async () => {
	// Global test setup (e.g., mock LLM services)
});

// Cleanup after all tests
afterAll(async () => {
	// Global test cleanup
});

// Setup before each test
beforeEach(() => {
	// Reset state before each test
});

// Cleanup after each test
afterEach(() => {
	// Cleanup after each test
});

// Environment variables for testing
process.env.NODE_ENV = "test";
