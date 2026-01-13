/**
 * Basic project structure tests
 */

import { describe, it, expect } from "@jest/globals";

describe("Project Structure", () => {
	it("should have package.json with required fields", async () => {
		const fs = await import("fs");
		const packageJson = JSON.parse(fs.readFileSync("package.json", "utf8"));
		expect(packageJson.name).toBe("whatsapp-agent");
		expect(packageJson.version).toBeDefined();
		expect(packageJson.scripts).toHaveProperty("build");
		expect(packageJson.scripts).toHaveProperty("dev");
		expect(packageJson.scripts).toHaveProperty("test");
	});

	it("should have TypeScript configuration", async () => {
		const fs = await import("fs");
		const tsConfigText = fs.readFileSync("tsconfig.json", "utf8");
		expect(tsConfigText).toContain("target");
		expect(tsConfigText).toContain("ES2022");
		expect(tsConfigText).toContain("strict");
		expect(tsConfigText).toContain("src/**/*");
	});

	it("should have Biome configuration", async () => {
		const fs = await import("fs");
		const biomeConfigText = fs.readFileSync("biome.jsonc", "utf8");
		expect(biomeConfigText).toContain("formatter");
		expect(biomeConfigText).toContain("linter");
		expect(biomeConfigText).toContain("enabled");
	});
});

describe("CLI Commands", () => {
	it("should have CLI directory structure", async () => {
		const fs = await import("fs");
		expect(fs.existsSync("src/cli")).toBe(true);
		expect(fs.existsSync("src/cli/commands")).toBe(true);
	});

	it("should have create command file", async () => {
		const fs = await import("fs");
		expect(fs.existsSync("src/cli/commands/create.ts")).toBe(true);
	});

	it("should have dev command file", async () => {
		const fs = await import("fs");
		expect(fs.existsSync("src/cli/commands/dev.ts")).toBe(true);
	});

	it("should have build command file", async () => {
		const fs = await import("fs");
		expect(fs.existsSync("src/cli/commands/build.ts")).toBe(true);
	});
});

describe("Simulator", () => {
	it("should have simulator directory", async () => {
		const fs = await import("fs");
		expect(fs.existsSync("src/simulator")).toBe(true);
	});

	it("should have simulator index file", async () => {
		const fs = await import("fs");
		expect(fs.existsSync("src/simulator/index.ts")).toBe(true);
	});
});

describe("Core Structure", () => {
	it("should have all core directories", async () => {
		const fs = await import("fs");
		const coreDirs = [
			"core",
			"tools",
			"flows",
			"memory",
			"config",
			"types",
			"utils",
		];

		coreDirs.forEach((dir) => {
			expect(fs.existsSync(`src/${dir}`)).toBe(true);
			expect(fs.existsSync(`src/${dir}/index.ts`)).toBe(true);
		});
	});
});