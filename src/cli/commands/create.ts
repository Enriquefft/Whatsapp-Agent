/**
 * Create command for initializing new WhatsApp agent projects
 */

import { Command } from "commander";
import chalk from "chalk";
import ora from "ora";
import inquirer from "inquirer";
import fs from "fs-extra";
import path from "path";

export const createCommand = new Command("create")
	.description("Create a new WhatsApp agent project")
	.argument("[name]", "Project name")
	.option("-t, --template <template>", "Template to use", "basic")
	.option("-d, --directory <directory>", "Output directory")
	.action(async (name, options) => {
		try {
			// Get project name if not provided
			if (!name) {
				const answers = await inquirer.prompt([
					{
						type: "input",
						name: "name",
						message: "What's your project name?",
						validate: (input: string) => {
							if (!input.trim()) {
								return "Project name is required";
							}
							if (!/^[a-zA-Z0-9-_]+$/.test(input)) {
								return "Project name can only contain letters, numbers, hyphens, and underscores";
							}
							return true;
						},
					},
				]);
				name = answers.name;
			}

			const targetDir = options.directory || path.resolve(process.cwd(), name);

			// Check if directory already exists
			if (await fs.pathExists(targetDir)) {
				const { overwrite } = await inquirer.prompt([
					{
						type: "confirm",
						name: "overwrite",
						message: `Directory ${targetDir} already exists. Overwrite?`,
						default: false,
					},
				]);

				if (!overwrite) {
					console.log(chalk.yellow("Operation cancelled."));
					return;
				}

				await fs.remove(targetDir);
			}

			const spinner = ora("Creating project...").start();

			// Create project structure
			await fs.ensureDir(targetDir);

			// Copy template files (placeholder)
			const templateDir = path.resolve(
				__dirname,
				"../../../templates",
				options.template,
			);
			if (await fs.pathExists(templateDir)) {
				await fs.copy(templateDir, targetDir);
			} else {
				// Create basic structure
				await createBasicStructure(targetDir, name);
			}

			spinner.succeed("Project created successfully!");

			// Show next steps
			console.log(chalk.green("\n✅ Project created successfully!\n"));
			console.log(chalk.cyan("Next steps:"));
			console.log(`  cd ${name}`);
			console.log("  npm install");
			console.log("  npm run dev");
			console.log("\n" + chalk.gray("Happy coding! 🚀"));
		} catch (error) {
			console.error(chalk.red("Error creating project:"), error);
			process.exit(1);
		}
	});

async function createBasicStructure(targetDir: string, name: string) {
	// Create basic package.json
	const packageJson = {
		name,
		version: "1.0.0",
		description: "WhatsApp Agent Project",
		main: "dist/index.js",
		type: "module",
		scripts: {
			build: "tsc",
			dev: "tsx watch src/index.ts",
			start: "node dist/index.js",
			test: "bun test",
			lint: "biome check --write .",
		},
		dependencies: {
			whatsagent: "^1.0.0",
			zod: "^3.22.4",
		},
		devDependencies: {
			typescript: "^5.3.0",
			tsx: "^4.6.0",
			biome: "^1.4.0",
		},
	};

	await fs.writeJson(path.join(targetDir, "package.json"), packageJson, {
		spaces: 2,
	});

	// Create basic source structure
	await fs.ensureDir(path.join(targetDir, "src"));

	// Create basic agent file
	const agentCode = `import { createWhatsAppAgent, defineTool } from "whatsagent";

// Define your tools here
const helloTool = defineTool({
  name: "hello",
  description: "Say hello to someone",
  parameters: z.object({
    name: z.string().describe("Name to greet"),
  }),
  execute: async ({ name }) => {
    return \`Hello, \${name}!\`;
  },
});

// Create your agent
const agent = createWhatsAppAgent({
  model: ollama("llama3.2"),
  tools: [helloTool],
  systemPrompt: "You are a helpful WhatsApp assistant.",
});

export { agent };
`;

	await fs.writeFile(path.join(targetDir, "src/agent.ts"), agentCode);

	// Create basic tsconfig.json
	const tsConfig = {
		compilerOptions: {
			target: "ES2022",
			module: "ESNext",
			moduleResolution: "bundler",
			strict: true,
			outDir: "./dist",
			rootDir: "./src",
			declaration: true,
			sourceMap: true,
		},
		include: ["src/**/*"],
		exclude: ["node_modules", "dist"],
	};

	await fs.writeJson(path.join(targetDir, "tsconfig.json"), tsConfig, {
		spaces: 2,
	});
}
