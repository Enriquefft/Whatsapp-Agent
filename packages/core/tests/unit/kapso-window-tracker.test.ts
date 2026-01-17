/**
 * T083: Unit tests for WhatsApp Conversation Window Tracker
 *
 * Tests the 24-hour window tracking functionality for WhatsApp Business API compliance.
 */

import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import {
  createWindowTracker,
  InMemoryWindowStorage,
  type WindowTracker,
  type WindowStorage,
  type WindowEntry,
} from "../../src/kapso/window-tracker.js";

describe("Window Tracker", () => {
  let tracker: WindowTracker;

  beforeEach(() => {
    // Create tracker with no auto-cleanup interval for tests
    tracker = createWindowTracker({
      cleanupIntervalMs: 0,
    });
  });

  afterEach(() => {
    tracker.stop();
  });

  describe("onUserMessage", () => {
    it("should create a new window entry on first message", async () => {
      const entry = await tracker.onUserMessage({
        userId: "123456",
        messageId: "wamid.123",
      });

      expect(entry.userId).toBe("123456");
      expect(entry.messageCount).toBe(1);
      expect(entry.lastMessageId).toBe("wamid.123");
      expect(entry.openedAt).toBeInstanceOf(Date);
      expect(entry.expiresAt).toBeInstanceOf(Date);
    });

    it("should extend window and increment count on subsequent messages", async () => {
      await tracker.onUserMessage({ userId: "123456", messageId: "msg1" });

      // Small delay to ensure different timestamps
      await new Promise((r) => setTimeout(r, 10));

      const entry = await tracker.onUserMessage({ userId: "123456", messageId: "msg2" });

      expect(entry.messageCount).toBe(2);
      expect(entry.lastMessageId).toBe("msg2");
    });

    it("should preserve original openedAt on subsequent messages", async () => {
      const first = await tracker.onUserMessage({ userId: "123456" });
      await new Promise((r) => setTimeout(r, 10));
      const second = await tracker.onUserMessage({ userId: "123456" });

      expect(second.openedAt.getTime()).toBe(first.openedAt.getTime());
    });

    it("should support tenant ID", async () => {
      const entry1 = await tracker.onUserMessage({
        userId: "123",
        tenantId: "tenant-a",
      });
      const entry2 = await tracker.onUserMessage({
        userId: "123",
        tenantId: "tenant-b",
      });

      expect(entry1.tenantId).toBe("tenant-a");
      expect(entry2.tenantId).toBe("tenant-b");

      // Both should exist separately
      const statusA = await tracker.getStatus("123", "tenant-a");
      const statusB = await tracker.getStatus("123", "tenant-b");

      expect(statusA.isOpen).toBe(true);
      expect(statusB.isOpen).toBe(true);
    });
  });

  describe("getStatus", () => {
    it("should return closed status for unknown user", async () => {
      const status = await tracker.getStatus("unknown-user");

      expect(status.isOpen).toBe(false);
      expect(status.remainingMs).toBe(0);
      expect(status.remainingFormatted).toBe("0m");
      expect(status.entry).toBeUndefined();
    });

    it("should return open status for active window", async () => {
      await tracker.onUserMessage({ userId: "123456" });

      const status = await tracker.getStatus("123456");

      expect(status.isOpen).toBe(true);
      expect(status.remainingMs).toBeGreaterThan(0);
      expect(status.entry).toBeDefined();
      expect(status.entry?.userId).toBe("123456");
    });

    it("should format remaining time correctly", async () => {
      await tracker.onUserMessage({ userId: "123456" });

      const status = await tracker.getStatus("123456");

      // Should be close to 24h (23h 59m or similar)
      expect(status.remainingFormatted).toMatch(/^\d+h \d+m$/);
    });
  });

  describe("isOpen", () => {
    it("should return false for unknown user", async () => {
      const isOpen = await tracker.isOpen("unknown");
      expect(isOpen).toBe(false);
    });

    it("should return true for user with active window", async () => {
      await tracker.onUserMessage({ userId: "123456" });

      const isOpen = await tracker.isOpen("123456");
      expect(isOpen).toBe(true);
    });
  });

  describe("getRemainingTime", () => {
    it("should return 0 for unknown user", async () => {
      const remaining = await tracker.getRemainingTime("unknown");
      expect(remaining).toBe(0);
    });

    it("should return positive value for active window", async () => {
      await tracker.onUserMessage({ userId: "123456" });

      const remaining = await tracker.getRemainingTime("123456");
      expect(remaining).toBeGreaterThan(0);
      expect(remaining).toBeLessThanOrEqual(24 * 60 * 60 * 1000); // Max 24 hours
    });
  });

  describe("closeWindow", () => {
    it("should close an active window", async () => {
      await tracker.onUserMessage({ userId: "123456" });

      expect(await tracker.isOpen("123456")).toBe(true);

      await tracker.closeWindow("123456");

      expect(await tracker.isOpen("123456")).toBe(false);
    });

    it("should not throw for unknown user", async () => {
      // Should complete without throwing
      await tracker.closeWindow("unknown");
      // If we get here, the test passes (no error thrown)
    });
  });

  describe("listActiveWindows", () => {
    it("should return empty array when no windows", async () => {
      const windows = await tracker.listActiveWindows();
      expect(windows).toHaveLength(0);
    });

    it("should return all active windows", async () => {
      await tracker.onUserMessage({ userId: "user1" });
      await tracker.onUserMessage({ userId: "user2" });
      await tracker.onUserMessage({ userId: "user3" });

      const windows = await tracker.listActiveWindows();
      expect(windows).toHaveLength(3);

      const userIds = windows.map((w) => w.userId);
      expect(userIds).toContain("user1");
      expect(userIds).toContain("user2");
      expect(userIds).toContain("user3");
    });
  });

  describe("clearAll", () => {
    it("should remove all windows", async () => {
      await tracker.onUserMessage({ userId: "user1" });
      await tracker.onUserMessage({ userId: "user2" });

      await tracker.clearAll();

      const windows = await tracker.listActiveWindows();
      expect(windows).toHaveLength(0);
    });
  });

  describe("Custom Window Duration", () => {
    it("should use custom window duration", async () => {
      const shortTracker = createWindowTracker({
        windowDurationMs: 1000, // 1 second
        cleanupIntervalMs: 0,
      });

      await shortTracker.onUserMessage({ userId: "123456" });

      const remaining = await shortTracker.getRemainingTime("123456");
      expect(remaining).toBeLessThanOrEqual(1000);

      shortTracker.stop();
    });
  });

  describe("Expired Window Handling", () => {
    it("should report expired window as closed", async () => {
      // Create tracker with very short window
      const shortTracker = createWindowTracker({
        windowDurationMs: 50, // 50ms
        cleanupIntervalMs: 0,
      });

      await shortTracker.onUserMessage({ userId: "123456" });

      // Wait for window to expire
      await new Promise((r) => setTimeout(r, 100));

      const status = await shortTracker.getStatus("123456");
      expect(status.isOpen).toBe(false);
      expect(status.remainingMs).toBe(0);

      shortTracker.stop();
    });
  });

  describe("cleanupExpired", () => {
    it("should remove expired entries", async () => {
      const shortTracker = createWindowTracker({
        windowDurationMs: 50,
        cleanupIntervalMs: 0,
        autoCleanup: false,
      });

      await shortTracker.onUserMessage({ userId: "user1" });
      await shortTracker.onUserMessage({ userId: "user2" });

      // Wait for expiry
      await new Promise((r) => setTimeout(r, 100));

      // Add one more (non-expired)
      await shortTracker.onUserMessage({ userId: "user3" });

      // Manual cleanup
      const cleaned = await shortTracker.cleanupExpired();
      expect(cleaned).toBe(2); // user1 and user2 expired

      const windows = await shortTracker.listActiveWindows();
      expect(windows).toHaveLength(1);
      expect(windows[0].userId).toBe("user3");

      shortTracker.stop();
    });
  });
});

describe("InMemoryWindowStorage", () => {
  let storage: WindowStorage;

  beforeEach(() => {
    storage = new InMemoryWindowStorage();
  });

  it("should store and retrieve entries", async () => {
    const entry: WindowEntry = {
      userId: "123",
      openedAt: new Date(),
      expiresAt: new Date(Date.now() + 86400000),
      messageCount: 1,
    };

    await storage.set("123", entry);
    const retrieved = await storage.get("123");

    expect(retrieved).toEqual(entry);
  });

  it("should return undefined for missing entries", async () => {
    const retrieved = await storage.get("missing");
    expect(retrieved).toBeUndefined();
  });

  it("should delete entries", async () => {
    const entry: WindowEntry = {
      userId: "123",
      openedAt: new Date(),
      expiresAt: new Date(Date.now() + 86400000),
      messageCount: 1,
    };

    await storage.set("123", entry);
    await storage.delete("123");

    const retrieved = await storage.get("123");
    expect(retrieved).toBeUndefined();
  });

  it("should list all entries", async () => {
    const entry1: WindowEntry = {
      userId: "1",
      openedAt: new Date(),
      expiresAt: new Date(),
      messageCount: 1,
    };
    const entry2: WindowEntry = {
      userId: "2",
      openedAt: new Date(),
      expiresAt: new Date(),
      messageCount: 1,
    };

    await storage.set("1", entry1);
    await storage.set("2", entry2);

    const entries = await storage.list();
    expect(entries).toHaveLength(2);
  });

  it("should clear all entries", async () => {
    await storage.set("1", {
      userId: "1",
      openedAt: new Date(),
      expiresAt: new Date(),
      messageCount: 1,
    });
    await storage.set("2", {
      userId: "2",
      openedAt: new Date(),
      expiresAt: new Date(),
      messageCount: 1,
    });

    await storage.clear();

    const entries = await storage.list();
    expect(entries).toHaveLength(0);
  });
});

describe("Multi-tenant Window Tracking", () => {
  let tracker: WindowTracker;

  beforeEach(() => {
    tracker = createWindowTracker({ cleanupIntervalMs: 0 });
  });

  afterEach(() => {
    tracker.stop();
  });

  it("should isolate windows by tenant", async () => {
    // Same user ID, different tenants
    await tracker.onUserMessage({ userId: "user1", tenantId: "tenant-a" });
    await tracker.onUserMessage({ userId: "user1", tenantId: "tenant-b" });

    // Close only tenant-a window
    await tracker.closeWindow("user1", "tenant-a");

    // tenant-a should be closed, tenant-b still open
    expect(await tracker.isOpen("user1", "tenant-a")).toBe(false);
    expect(await tracker.isOpen("user1", "tenant-b")).toBe(true);
  });

  it("should track message counts per tenant", async () => {
    await tracker.onUserMessage({ userId: "user1", tenantId: "tenant-a" });
    await tracker.onUserMessage({ userId: "user1", tenantId: "tenant-a" });
    await tracker.onUserMessage({ userId: "user1", tenantId: "tenant-b" });

    const statusA = await tracker.getStatus("user1", "tenant-a");
    const statusB = await tracker.getStatus("user1", "tenant-b");

    expect(statusA.entry?.messageCount).toBe(2);
    expect(statusB.entry?.messageCount).toBe(1);
  });
});
