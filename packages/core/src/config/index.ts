/**
 * Configuration Module
 * Exports configuration loading and validation
 */

export type {
	BotConfiguration,
	KeywordConfig,
	LoadConfigurationOptions,
	PromptConfig,
	RecommendationConfig,
	ThresholdConfig,
	YAMLParser,
} from "./loader.js";
export {
	BotConfigurationSchema,
	KeywordConfigSchema,
	loadConfiguration,
	loadConfigurationSync,
	PromptConfigSchema,
	RecommendationConfigSchema,
	SimpleYAMLParser,
	ThresholdConfigSchema,
} from "./loader.js";
