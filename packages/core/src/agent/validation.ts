/**
 * Configuration Validation
 * Validates agent configuration using Zod schemas
 */

import { z } from "zod";

import type { AgentConfig } from "../types/agent.js";
import {
	ChannelPromptsSchema,
	KapsoConfigSchema,
	MemoryConfigSchema,
} from "../types/agent.js";

/**
 * Validate agent configuration
 *
 * @param config - Agent configuration to validate
 * @returns Validated configuration
 * @throws {ZodError} If configuration is invalid
 */
export function validateConfig(config: AgentConfig): AgentConfig {
	// Validate model is provided
	if (!config.model) {
		throw new Error("Agent configuration must include a model");
	}

	// Validate system prompt (can be string or function)
	if (!config.systemPrompt) {
		throw new Error(
			"Agent configuration must include a systemPrompt",
		);
	}

	// If systemPrompt is a string, validate it
	if (typeof config.systemPrompt === "string") {
		if (config.systemPrompt.trim().length === 0) {
			throw new Error("System prompt cannot be empty");
		}
		if (config.systemPrompt.length > 10000) {
			throw new Error("System prompt is too long (maximum 10,000 characters)");
		}
	}
	// If it's a function, it will be evaluated at runtime

	// Validate channel prompts if provided
	if (config.channelPrompts) {
		try {
			ChannelPromptsSchema.parse(config.channelPrompts);
		} catch (error) {
			if (error instanceof z.ZodError) {
				throw new Error(`Invalid channel prompts: ${error.message}`);
			}
			throw error;
		}
	}

	// Validate Kapso config if provided
	if (config.kapso) {
		try {
			KapsoConfigSchema.parse(config.kapso);
		} catch (error) {
			if (error instanceof z.ZodError) {
				throw new Error(`Invalid Kapso configuration: ${error.message}`);
			}
			throw error;
		}
	}

	// Validate memory config if provided
	if (config.memory) {
		try {
			MemoryConfigSchema.parse(config.memory);
		} catch (error) {
			if (error instanceof z.ZodError) {
				throw new Error(`Invalid memory configuration: ${error.message}`);
			}
			throw error;
		}
	}

	// Validate tools if provided
	if (config.tools) {
		if (!Array.isArray(config.tools)) {
			throw new Error("Tools must be an array");
		}

		const toolNames = new Set<string>();
		for (const tool of config.tools) {
			if (!tool.name || typeof tool.name !== "string") {
				throw new Error("Each tool must have a name");
			}

			if (toolNames.has(tool.name)) {
				throw new Error(`Duplicate tool name: ${tool.name}`);
			}
			toolNames.add(tool.name);

			if (!tool.description || typeof tool.description !== "string") {
				throw new Error(`Tool "${tool.name}" must have a description`);
			}

			if (!tool.parameters) {
				throw new Error(`Tool "${tool.name}" must have parameters schema`);
			}

			if (!tool.execute || typeof tool.execute !== "function") {
				throw new Error(`Tool "${tool.name}" must have an execute function`);
			}
		}
	}

	return config;
}
