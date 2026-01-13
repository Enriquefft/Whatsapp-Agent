/**
 * Build command for compiling the project
 */

import { Command } from "commander";
import chalk from "chalk";
import ora from "ora";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

export const buildCommand = new Command("build")
	.description("Build the project for production")
	.option("-w, --watch", "Watch for changes and rebuild")
	.option("--minify", "Minify the output")
	.action(async (options) => {
		const spinner = ora("Building project...").start();

		try {
			// Run TypeScript compiler
			await execAsync("tsc");

			if (options.minify) {
				spinner.text = "Minifying output...";
				// Placeholder for minification
			}

			spinner.succeed("Project built successfully!");

			console.log(chalk.green("\n✅ Build completed!"));
			console.log(chalk.gray("Output directory: dist/"));

			if (options.watch) {
				console.log(chalk.cyan("\n👀 Watching for changes..."));
				// Placeholder for watch mode
			}
		} catch (error) {
			spinner.fail("Build failed");
			console.error(chalk.red("Error:"), error);
			process.exit(1);
		}
	});
