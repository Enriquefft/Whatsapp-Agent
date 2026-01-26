/**
 * Configuration Loader Unit Tests
 */

import { describe, expect, test } from "bun:test";
import { writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
	BotConfigurationSchema,
	type KeywordConfig,
	KeywordConfigSchema,
	loadConfiguration,
	loadConfigurationSync,
	PromptConfigSchema,
	RecommendationConfigSchema,
	SimpleYAMLParser,
	ThresholdConfigSchema,
} from "../../src/config/loader.js";

describe("Configuration Loader", () => {
	describe("SimpleYAMLParser", () => {
		const parser = new SimpleYAMLParser();

		test("should parse simple key-value pairs", () => {
			const yaml = `
name: test
version: 1.0
enabled: true
`;
			const result = parser.parse(yaml);
			expect(result).toEqual({
				name: "test",
				version: 1.0,
				enabled: true,
			});
		});

		test("should parse nested objects", () => {
			const yaml = `
database:
  host: localhost
  port: 5432
  credentials:
    username: admin
    password: secret
`;
			const result = parser.parse(yaml) as Record<string, unknown>;
			expect(result.database).toEqual({
				host: "localhost",
				port: 5432,
				credentials: {
					username: "admin",
					password: "secret",
				},
			});
		});

		test("should parse arrays", () => {
			const yaml = `
fruits:
  - apple
  - banana
  - orange
numbers:
  - 1
  - 2
  - 3
`;
			const result = parser.parse(yaml);
			expect(result).toEqual({
				fruits: ["apple", "banana", "orange"],
				numbers: [1, 2, 3],
			});
		});

		test("should parse multiline strings", () => {
			const yaml = `
description: |
  This is a long
  multiline description
  with multiple lines
`;
			const result = parser.parse(yaml);
			expect(result).toEqual({
				description: "This is a long\nmultiline description\nwith multiple lines",
			});
		});

		test("should handle comments", () => {
			const yaml = `
# This is a comment
name: test
# Another comment
version: 1.0
`;
			const result = parser.parse(yaml);
			expect(result).toEqual({
				name: "test",
				version: 1.0,
			});
		});

		test("should parse boolean values", () => {
			const yaml = `
enabled: true
disabled: false
`;
			const result = parser.parse(yaml);
			expect(result).toEqual({
				enabled: true,
				disabled: false,
			});
		});

		test("should parse null values", () => {
			const yaml = `
value: null
`;
			const result = parser.parse(yaml);
			expect(result).toEqual({
				value: null,
			});
		});

		test("should parse numbers", () => {
			const yaml = `
integer: 42
float: 3.14
negative: -10
`;
			const result = parser.parse(yaml);
			expect(result).toEqual({
				integer: 42,
				float: 3.14,
				negative: -10,
			});
		});

		test("should handle quoted strings", () => {
			const yaml = `
single: 'hello'
double: "world"
`;
			const result = parser.parse(yaml);
			expect(result).toEqual({
				single: "hello",
				double: "world",
			});
		});

		test("should ignore empty lines", () => {
			const yaml = `
name: test

version: 1.0

enabled: true
`;
			const result = parser.parse(yaml);
			expect(result).toEqual({
				name: "test",
				version: 1.0,
				enabled: true,
			});
		});
	});

	describe("Zod Schemas", () => {
		describe("KeywordConfigSchema", () => {
			test("should validate flat keyword arrays", () => {
				const config: KeywordConfig = {
					greetings: ["hello", "hi", "hey"],
					farewells: ["bye", "goodbye"],
				};

				const result = KeywordConfigSchema.parse(config);
				expect(result).toEqual(config);
			});

			test("should validate nested keyword objects", () => {
				const config: KeywordConfig = {
					symptoms: {
						fever: ["fiebre", "calentura"],
						pain: ["dolor", "duele"],
					},
				};

				const result = KeywordConfigSchema.parse(config);
				expect(result).toEqual(config);
			});

			test("should reject invalid keyword config", () => {
				const invalid = {
					keywords: 123, // Should be array or object
				};

				expect(() => KeywordConfigSchema.parse(invalid)).toThrow();
			});
		});

		describe("PromptConfigSchema", () => {
			test("should validate prompt strings", () => {
				const config = {
					systemPrompt: "You are a helpful assistant",
					greeting: "Hello! How can I help?",
				};

				const result = PromptConfigSchema.parse(config);
				expect(result).toEqual(config);
			});

			test("should reject non-string prompts", () => {
				const invalid = {
					systemPrompt: 123,
				};

				expect(() => PromptConfigSchema.parse(invalid)).toThrow();
			});
		});

		describe("ThresholdConfigSchema", () => {
			test("should validate flat thresholds", () => {
				const config = {
					maxAttempts: 3,
					timeout: 5000,
				};

				const result = ThresholdConfigSchema.parse(config);
				expect(result).toEqual(config);
			});

			test("should validate nested thresholds", () => {
				const config = {
					severity: {
						high: 80,
						medium: 50,
						low: 0,
					},
				};

				const result = ThresholdConfigSchema.parse(config);
				expect(result).toEqual(config);
			});
		});

		describe("RecommendationConfigSchema", () => {
			test("should validate recommendation arrays", () => {
				const config = {
					fever: ["Rest", "Hydrate", "Monitor temperature"],
					pain: ["Apply ice", "Take medication"],
				};

				const result = RecommendationConfigSchema.parse(config);
				expect(result).toEqual(config);
			});
		});

		describe("BotConfigurationSchema", () => {
			test("should validate complete bot configuration", () => {
				const config = {
					keywords: {
						greetings: ["hello", "hi"],
					},
					prompts: {
						systemPrompt: "You are helpful",
					},
					thresholds: {
						maxAttempts: 3,
					},
					recommendations: {
						general: ["Be patient", "Listen carefully"],
					},
				};

				const result = BotConfigurationSchema.parse(config);
				expect(result).toEqual(config);
			});

			test("should allow custom fields", () => {
				const config = {
					keywords: {},
					prompts: {},
					thresholds: {},
					custom: {
						apiKey: "secret",
						features: ["feature1", "feature2"],
					},
				};

				const result = BotConfigurationSchema.parse(config);
				expect(result).toEqual(config);
			});

			test("should make recommendations optional", () => {
				const config = {
					keywords: {},
					prompts: {},
					thresholds: {},
				};

				const result = BotConfigurationSchema.parse(config);
				expect(result.recommendations).toBeUndefined();
			});
		});
	});

	describe("loadConfiguration", () => {
		test("should load YAML configuration from file", async () => {
			const yaml = `
keywords:
  greetings:
    - hello
    - hi
prompts:
  systemPrompt: You are helpful
thresholds:
  maxAttempts: 3
recommendations:
  general:
    - Be patient
`;

			const tmpFile = join(tmpdir(), `test-${Date.now()}.yaml`);
			await writeFile(tmpFile, yaml, "utf-8");

			const config = await loadConfiguration({ path: tmpFile });

			expect(config.keywords).toEqual({
				greetings: ["hello", "hi"],
			});
			expect(config.prompts.systemPrompt).toBe("You are helpful");
			expect(config.thresholds.maxAttempts).toBe(3);
		});

		test("should load JSON configuration from file", async () => {
			const json = JSON.stringify({
				keywords: {
					greetings: ["hello"],
				},
				prompts: {
					systemPrompt: "Test",
				},
				thresholds: {
					max: 5,
				},
			});

			const tmpFile = join(tmpdir(), `test-${Date.now()}.json`);
			await writeFile(tmpFile, json, "utf-8");

			const config = await loadConfiguration({ path: tmpFile });

			expect(config.keywords.greetings).toEqual(["hello"]);
		});

		test("should auto-detect format from extension", async () => {
			const yaml = "keywords: {}\nprompts: {}\nthresholds: {}";
			const tmpFile = join(tmpdir(), `test-${Date.now()}.yml`);
			await writeFile(tmpFile, yaml, "utf-8");

			await expect(loadConfiguration({ path: tmpFile })).resolves.toBeDefined();
		});

		test("should use custom YAML parser if provided", async () => {
			const yaml = "keywords: {}\nprompts: {}\nthresholds: {}";
			const tmpFile = join(tmpdir(), `test-${Date.now()}.yaml`);
			await writeFile(tmpFile, yaml, "utf-8");

			let customParserCalled = false;
			const customParser = {
				parse: (content: string) => {
					customParserCalled = true;
					return new SimpleYAMLParser().parse(content);
				},
			};

			await loadConfiguration({
				path: tmpFile,
				yamlParser: customParser,
			});

			expect(customParserCalled).toBe(true);
		});

		test("should throw on file not found", async () => {
			await expect(
				loadConfiguration({ path: "/nonexistent/file.yaml" })
			).rejects.toThrow("Failed to read configuration file");
		});

		test("should throw on invalid YAML", async () => {
			const invalid = "invalid: yaml: content: [";
			const tmpFile = join(tmpdir(), `test-${Date.now()}.yaml`);
			await writeFile(tmpFile, invalid, "utf-8");

			// SimpleYAMLParser will parse this but might produce unexpected results
			// A more robust parser like js-yaml would throw
			await expect(loadConfiguration({ path: tmpFile })).rejects.toThrow();
		});

		test("should throw on validation error with helpful message", async () => {
			const invalid = `
keywords: "not an object"
prompts: {}
thresholds: {}
`;
			const tmpFile = join(tmpdir(), `test-${Date.now()}.yaml`);
			await writeFile(tmpFile, invalid, "utf-8");

			try {
				await loadConfiguration({ path: tmpFile });
				expect.unreachable("Should have thrown validation error");
			} catch (error) {
				expect(error).toBeInstanceOf(Error);
				const err = error as Error;
				expect(err.message).toContain("Configuration validation failed");
				expect(err.message).toContain("keywords");
				expect(err.message).toContain(tmpFile);
			}
		});
	});

	describe("loadConfigurationSync", () => {
		test("should validate pre-loaded configuration", () => {
			const config = {
				keywords: {
					test: ["value"],
				},
				prompts: {
					system: "prompt",
				},
				thresholds: {
					max: 10,
				},
			};

			const result = loadConfigurationSync(config);
			expect(result).toEqual(config);
		});

		test("should throw on invalid configuration", () => {
			const invalid = {
				keywords: "invalid",
			};

			expect(() => loadConfigurationSync(invalid)).toThrow(
				"Configuration validation failed"
			);
		});

		test("should use custom schema if provided", () => {
			const customSchema = BotConfigurationSchema;
			const config = {
				keywords: {},
				prompts: {},
				thresholds: {},
			};

			const result = loadConfigurationSync(config, customSchema);
			expect(result).toEqual(config);
		});
	});

	describe("Real-world configuration", () => {
		test("should load Pausiva-like configuration", async () => {
			const yaml = `
keywords:
  symptoms:
    fiebre:
      - fiebre
      - calentura
      - temperatura
    dolor:
      - dolor
      - duele
      - molestia
  highRisk:
    - sangre
    - desmayo
    - convulsion

prompts:
  systemPrompt: |
    Eres Pausiva, un asistente virtual médico.
    Habla en español de manera cálida y profesional.

thresholds:
  severity:
    high: 80
    medium: 50
  negotiation:
    maxAttempts: 2

recommendations:
  fiebre:
    - Toma tu temperatura cada 4 horas
    - Mantente hidratado
    - Descansa lo suficiente
  dolor:
    - Identifica la ubicación exacta
    - Evalúa la intensidad del 1 al 10
`;

			const tmpFile = join(tmpdir(), `pausiva-${Date.now()}.yaml`);
			await writeFile(tmpFile, yaml, "utf-8");

			const config = await loadConfiguration({ path: tmpFile });

			// Verify structure
			expect(config.keywords.symptoms).toBeDefined();
			expect(config.keywords.symptoms).toHaveProperty("fiebre");
			expect(config.keywords.symptoms).toHaveProperty("dolor");
			expect(config.keywords.highRisk).toEqual(["sangre", "desmayo", "convulsion"]);

			// Verify multiline prompt
			expect(config.prompts.systemPrompt).toContain("Eres Pausiva");
			expect(config.prompts.systemPrompt).toContain("\\n");

			// Verify nested thresholds
			expect(config.thresholds.severity).toEqual({
				high: 80,
				medium: 50,
			});

			// Verify recommendations
			expect(config.recommendations?.fiebre).toHaveLength(3);
			expect(config.recommendations?.dolor).toHaveLength(2);
		});
	});
});
