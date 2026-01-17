/**
 * Tool Registry
 * Stores, validates, and retrieves tools for the agent
 */

import type { Tool } from "../types/tool.js";

/**
 * Tool registry for managing agent tools
 */
export class ToolRegistry {
  private tools = new Map<string, Tool>();

  /**
   * Register a tool
   * @param tool - Tool to register
   * @throws {Error} If tool with same name already exists
   */
  register(tool: Tool): void {
    if (this.tools.has(tool.name)) {
      throw new Error(`Tool with name "${tool.name}" is already registered`);
    }

    this.tools.set(tool.name, tool);
  }

  /**
   * Register multiple tools
   * @param tools - Tools to register
   */
  registerAll(tools: Tool[]): void {
    for (const tool of tools) {
      this.register(tool);
    }
  }

  /**
   * Get a tool by name
   * @param name - Tool name
   * @returns Tool or undefined if not found
   */
  get(name: string): Tool | undefined {
    return this.tools.get(name);
  }

  /**
   * Check if a tool is registered
   * @param name - Tool name
   * @returns True if tool is registered
   */
  has(name: string): boolean {
    return this.tools.has(name);
  }

  /**
   * Get all registered tools
   * @returns Array of all tools
   */
  getAll(): Tool[] {
    return Array.from(this.tools.values());
  }

  /**
   * Get all tool names
   * @returns Array of tool names
   */
  getNames(): string[] {
    return Array.from(this.tools.keys());
  }

  /**
   * Remove a tool
   * @param name - Tool name
   * @returns True if tool was removed
   */
  remove(name: string): boolean {
    return this.tools.delete(name);
  }

  /**
   * Clear all tools
   */
  clear(): void {
    this.tools.clear();
  }

  /**
   * Get number of registered tools
   */
  size(): number {
    return this.tools.size;
  }
}

/**
 * Create a tool registry
 *
 * @param tools - Initial tools to register
 * @returns Tool registry instance
 *
 * @example
 * ```typescript
 * import { createToolRegistry, defineTool } from "whatsagent";
 *
 * const registry = createToolRegistry([
 *   lookupOrderTool,
 *   cancelOrderTool,
 * ]);
 *
 * const tool = registry.get("lookup_order");
 * ```
 */
export function createToolRegistry(tools?: Tool[]): ToolRegistry {
  const registry = new ToolRegistry();
  if (tools) {
    registry.registerAll(tools);
  }
  return registry;
}
