/**
 * Tools Module
 * Exports tool system components
 */

export { buildToolContext, mergeToolContext } from "./context.js";
export type { ExecuteOptions } from "./executor.js";
export {
	createToolExecutor,
	ParameterClarificationRequiredError,
	ToolExecutor,
} from "./executor.js";
export type { ProvenanceMetadata } from "./provenance.js";
export {
	allowInference,
	extractFromContext,
	requireUserInput,
} from "./provenance.js";
export { createToolRegistry, ToolRegistry } from "./registry.js";
export type {
	RouterContext,
	ToolAnalytics,
	ToolRouter,
	ToolRouterConfig,
	ToolSelectionEvent,
} from "./router.js";
export { createToolRouter } from "./router.js";
