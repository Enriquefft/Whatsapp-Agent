/**
 * Intent Detector Unit Tests
 */

import { describe, expect, test } from "bun:test";
import { detectIntent, isGreeting, shouldSkipTools } from "../../src/intent/index.js";

describe("Intent Detector", () => {
  describe("detectIntent", () => {
    describe("greetings", () => {
      test.each([
        "hi",
        "Hi",
        "HI",
        "hi!",
        "hello",
        "Hello!",
        "hey",
        "Hey!",
        "howdy",
        "good morning",
        "Good Morning!",
        "good afternoon",
        "good evening",
        "what's up",
        "whats up",
        "sup",
        "yo",
      ])("should detect '%s' as greeting", (text) => {
        const result = detectIntent(text);
        expect(result.intent).toBe("greeting");
        expect(result.skipTools).toBe(true);
        expect(result.confidence).toBeGreaterThan(0.9);
      });
    });

    describe("farewells", () => {
      test.each([
        "bye",
        "goodbye",
        "later",
        "thanks",
        "thank you",
        "cheers",
        "have a good day",
        "have a nice day",
      ])("should detect '%s' as farewell", (text) => {
        const result = detectIntent(text);
        expect(result.intent).toBe("farewell");
        expect(result.skipTools).toBe(true);
      });
    });

    describe("affirmative", () => {
      test.each([
        "yes",
        "yeah",
        "yep",
        "sure",
        "ok",
        "okay",
        "alright",
      ])("should detect '%s' as affirmative", (text) => {
        const result = detectIntent(text);
        expect(result.intent).toBe("affirmative");
        expect(result.skipTools).toBe(false); // Might need context
      });
    });

    describe("negative", () => {
      test.each([
        "no",
        "nope",
        "nah",
        "cancel",
        "nevermind",
      ])("should detect '%s' as negative", (text) => {
        const result = detectIntent(text);
        expect(result.intent).toBe("negative");
        expect(result.skipTools).toBe(false); // Might need context
      });
    });

    describe("unknown (needs LLM)", () => {
      test.each([
        "I want to check my order",
        "where is my package",
        "can you help me",
        "I need assistance",
        "order status",
        "track ORD-123",
      ])("should detect '%s' as unknown", (text) => {
        const result = detectIntent(text);
        expect(result.intent).toBe("unknown");
        expect(result.skipTools).toBe(false);
      });
    });

    describe("edge cases", () => {
      test("should handle null", () => {
        const result = detectIntent(null);
        expect(result.intent).toBe("unknown");
      });

      test("should handle undefined", () => {
        const result = detectIntent(undefined);
        expect(result.intent).toBe("unknown");
      });

      test("should handle empty string", () => {
        const result = detectIntent("");
        expect(result.intent).toBe("unknown");
      });

      test("should handle whitespace", () => {
        const result = detectIntent("  hi  ");
        expect(result.intent).toBe("greeting");
      });
    });
  });

  describe("isGreeting", () => {
    test("should return true for greetings", () => {
      expect(isGreeting("hi")).toBe(true);
      expect(isGreeting("hello")).toBe(true);
    });

    test("should return false for non-greetings", () => {
      expect(isGreeting("check my order")).toBe(false);
      expect(isGreeting("thanks")).toBe(false);
    });
  });

  describe("shouldSkipTools", () => {
    test("should skip tools for greetings", () => {
      expect(shouldSkipTools("hi")).toBe(true);
      expect(shouldSkipTools("hello")).toBe(true);
    });

    test("should skip tools for farewells", () => {
      expect(shouldSkipTools("bye")).toBe(true);
      expect(shouldSkipTools("thanks")).toBe(true);
    });

    test("should NOT skip tools for task-oriented messages", () => {
      expect(shouldSkipTools("check my order")).toBe(false);
      expect(shouldSkipTools("I need help with ORD-123")).toBe(false);
    });
  });
});
