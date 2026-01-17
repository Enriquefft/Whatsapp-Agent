/**
 * WhatsApp Conversation Window Tracker
 *
 * WhatsApp Business API has a 24-hour conversation window:
 * - When a user sends a message, a 24-hour window opens
 * - During this window, the business can send any type of message
 * - After the window closes, only template messages can be sent
 * - Each new user message extends the window by 24 hours
 *
 * This tracker helps manage these windows for compliance and UX optimization.
 */

/**
 * Window entry for a conversation
 */
export interface WindowEntry {
  /**
   * User's WhatsApp ID
   */
  userId: string;

  /**
   * Timestamp when the window opened (first/last user message)
   */
  openedAt: Date;

  /**
   * Timestamp when the window expires
   */
  expiresAt: Date;

  /**
   * Count of user messages in this window
   */
  messageCount: number;

  /**
   * Last message ID from user
   */
  lastMessageId?: string;

  /**
   * Tenant ID for multi-tenant deployments
   */
  tenantId?: string;
}

/**
 * Window status result
 */
export interface WindowStatus {
  /**
   * Whether the conversation window is currently open
   */
  isOpen: boolean;

  /**
   * Time remaining in milliseconds (0 if closed)
   */
  remainingMs: number;

  /**
   * Time remaining as human-readable string
   */
  remainingFormatted: string;

  /**
   * Window entry details (if exists)
   */
  entry?: WindowEntry;
}

/**
 * Storage adapter interface for window persistence
 */
export interface WindowStorage {
  get(key: string): Promise<WindowEntry | undefined>;
  set(key: string, entry: WindowEntry): Promise<void>;
  delete(key: string): Promise<void>;
  list(): Promise<WindowEntry[]>;
  clear(): Promise<void>;
}

/**
 * In-memory storage implementation
 */
export class InMemoryWindowStorage implements WindowStorage {
  private windows = new Map<string, WindowEntry>();

  async get(key: string): Promise<WindowEntry | undefined> {
    return this.windows.get(key);
  }

  async set(key: string, entry: WindowEntry): Promise<void> {
    this.windows.set(key, entry);
  }

  async delete(key: string): Promise<void> {
    this.windows.delete(key);
  }

  async list(): Promise<WindowEntry[]> {
    return Array.from(this.windows.values());
  }

  async clear(): Promise<void> {
    this.windows.clear();
  }
}

/**
 * Window tracker configuration
 */
export interface WindowTrackerConfig {
  /**
   * Window duration in milliseconds
   * Default: 24 hours (86400000ms)
   */
  windowDurationMs?: number;

  /**
   * Custom storage adapter
   * Default: InMemoryWindowStorage
   */
  storage?: WindowStorage;

  /**
   * Auto-cleanup expired windows on operations
   * Default: true
   */
  autoCleanup?: boolean;

  /**
   * Cleanup interval in milliseconds (0 to disable periodic cleanup)
   * Default: 3600000 (1 hour)
   */
  cleanupIntervalMs?: number;
}

/**
 * Conversation Window Tracker
 *
 * @example
 * const tracker = createWindowTracker();
 *
 * // On incoming user message
 * await tracker.onUserMessage({
 *   userId: "1234567890",
 *   messageId: "wamid.xxx",
 *   tenantId: "tenant1",
 * });
 *
 * // Check before sending message
 * const status = await tracker.getStatus("1234567890");
 * if (status.isOpen) {
 *   // Can send any message
 *   await client.sendText(userId, "Hello!");
 * } else {
 *   // Must use template message
 *   await client.sendTemplate(userId, "greeting_template");
 * }
 */
export interface WindowTracker {
  /**
   * Record a user message and update the window
   */
  onUserMessage(params: {
    userId: string;
    messageId?: string;
    tenantId?: string;
  }): Promise<WindowEntry>;

  /**
   * Get the window status for a user
   */
  getStatus(userId: string, tenantId?: string): Promise<WindowStatus>;

  /**
   * Check if window is open for a user
   */
  isOpen(userId: string, tenantId?: string): Promise<boolean>;

  /**
   * Get time remaining in the window (ms)
   */
  getRemainingTime(userId: string, tenantId?: string): Promise<number>;

  /**
   * Close a window manually
   */
  closeWindow(userId: string, tenantId?: string): Promise<void>;

  /**
   * List all active windows
   */
  listActiveWindows(): Promise<WindowEntry[]>;

  /**
   * Cleanup expired windows
   */
  cleanupExpired(): Promise<number>;

  /**
   * Clear all windows
   */
  clearAll(): Promise<void>;

  /**
   * Stop the tracker (cleanup interval)
   */
  stop(): void;
}

/**
 * Generate storage key for a user
 */
function getKey(userId: string, tenantId?: string): string {
  return tenantId ? `${tenantId}:${userId}` : userId;
}

/**
 * Format milliseconds as human-readable duration
 */
function formatDuration(ms: number): string {
  if (ms <= 0) return "0m";

  const hours = Math.floor(ms / 3600000);
  const minutes = Math.floor((ms % 3600000) / 60000);

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}

/**
 * Create a conversation window tracker
 */
export function createWindowTracker(config: WindowTrackerConfig = {}): WindowTracker {
  const {
    windowDurationMs = 24 * 60 * 60 * 1000, // 24 hours
    storage = new InMemoryWindowStorage(),
    autoCleanup = true,
    cleanupIntervalMs = 60 * 60 * 1000, // 1 hour
  } = config;

  let cleanupInterval: ReturnType<typeof setInterval> | null = null;

  // Start periodic cleanup if configured
  if (cleanupIntervalMs > 0) {
    cleanupInterval = setInterval(async () => {
      await cleanupExpired();
    }, cleanupIntervalMs);

    // Don't block process exit
    if (cleanupInterval.unref) {
      cleanupInterval.unref();
    }
  }

  async function cleanupExpired(): Promise<number> {
    const now = new Date();
    const entries = await storage.list();
    let cleaned = 0;

    for (const entry of entries) {
      if (entry.expiresAt <= now) {
        await storage.delete(getKey(entry.userId, entry.tenantId));
        cleaned++;
      }
    }

    return cleaned;
  }

  async function onUserMessage(params: {
    userId: string;
    messageId?: string;
    tenantId?: string;
  }): Promise<WindowEntry> {
    const { userId, messageId, tenantId } = params;
    const key = getKey(userId, tenantId);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + windowDurationMs);

    // Get existing entry
    const existing = await storage.get(key);

    const entry: WindowEntry = {
      userId,
      openedAt: existing?.openedAt ?? now,
      expiresAt,
      messageCount: (existing?.messageCount ?? 0) + 1,
    };
    if (messageId !== undefined) {
      entry.lastMessageId = messageId;
    }
    if (tenantId !== undefined) {
      entry.tenantId = tenantId;
    }

    await storage.set(key, entry);

    // Auto-cleanup on writes if enabled
    if (autoCleanup) {
      // Non-blocking cleanup
      cleanupExpired().catch(() => {
        // Ignore cleanup errors
      });
    }

    return entry;
  }

  async function getStatus(userId: string, tenantId?: string): Promise<WindowStatus> {
    const key = getKey(userId, tenantId);
    const entry = await storage.get(key);
    const now = new Date();

    if (!entry) {
      return {
        isOpen: false,
        remainingMs: 0,
        remainingFormatted: "0m",
      };
    }

    const remainingMs = Math.max(0, entry.expiresAt.getTime() - now.getTime());
    const isOpen = remainingMs > 0;

    const status: WindowStatus = {
      isOpen,
      remainingMs,
      remainingFormatted: formatDuration(remainingMs),
    };
    if (isOpen) {
      status.entry = entry;
    }
    return status;
  }

  async function isOpen(userId: string, tenantId?: string): Promise<boolean> {
    const status = await getStatus(userId, tenantId);
    return status.isOpen;
  }

  async function getRemainingTime(userId: string, tenantId?: string): Promise<number> {
    const status = await getStatus(userId, tenantId);
    return status.remainingMs;
  }

  async function closeWindow(userId: string, tenantId?: string): Promise<void> {
    const key = getKey(userId, tenantId);
    await storage.delete(key);
  }

  async function listActiveWindows(): Promise<WindowEntry[]> {
    const now = new Date();
    const entries = await storage.list();
    return entries.filter((entry) => entry.expiresAt > now);
  }

  async function clearAll(): Promise<void> {
    await storage.clear();
  }

  function stop(): void {
    if (cleanupInterval) {
      clearInterval(cleanupInterval);
      cleanupInterval = null;
    }
  }

  return {
    onUserMessage,
    getStatus,
    isOpen,
    getRemainingTime,
    closeWindow,
    listActiveWindows,
    cleanupExpired,
    clearAll,
    stop,
  };
}

/**
 * Default window tracker instance (in-memory)
 */
let defaultTracker: WindowTracker | null = null;

/**
 * Get or create default window tracker
 */
export function getDefaultWindowTracker(): WindowTracker {
  if (!defaultTracker) {
    defaultTracker = createWindowTracker();
  }
  return defaultTracker;
}
