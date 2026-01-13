#!/usr/bin/env tsx

/**
 * CLI entry point for WhatsApp Agent Platform
 */

import { Command } from "commander";
import chalk from "chalk";
import { createCommand } from "./commands/create.js";
import { devCommand } from "./commands/dev.js";
import { buildCommand } from "./commands/build.js";

const program = new Command();

program
	.name("whatsagent")
	.description("WhatsApp Agent Platform CLI")
	.version("1.0.0");

// Add commands
program.addCommand(createCommand);
program.addCommand(devCommand);
program.addCommand(buildCommand);

// Error handling
program.exitOverride();

try {
	program.parse();
} catch (err) {
	if (err instanceof Error) {
		console.error(chalk.red("Error:"), err.message);
		process.exit(1);
	}
	throw err;
}
