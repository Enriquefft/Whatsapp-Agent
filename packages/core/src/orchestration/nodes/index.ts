/**
 * Built-in Graph Nodes
 *
 * Pre-built nodes for common conversation workflow tasks.
 */

// Classification nodes (T109)
export {
	type BinaryClassifyNodeConfig,
	type ClassificationResult,
	type ClassifyNodeConfig,
	createBinaryClassifyNode,
	createClassifyNode,
	createHybridClassifyNode,
	createMultiClassifyNode,
	type HybridClassificationResult,
	type HybridClassifyNodeConfig,
	type MultiClassifyNodeConfig,
} from "./classify.js";
// Generation nodes (T111)
export {
	createGenerateNode,
	createRAGGenerateNode,
	createStreamGenerateNode,
	createStructuredGenerateNode,
	type GenerateNodeConfig,
	type GenerationResult,
	type RAGGenerateNodeConfig,
	type StreamGenerateNodeConfig,
	type StructuredGenerateNodeConfig,
} from "./generate.js";
// Retrieval nodes (T110)
export {
	createHybridRetrieveNode,
	createRetrieveNode,
	createRetrieveWithRerankNode,
	type FormatContextConfig,
	formatRetrievedContext,
	type HybridRetrieveConfig,
	type KeywordSearch,
	type Reranker,
	type RetrievedDocument,
	type RetrieveNodeConfig,
	type RetrieveWithRerankConfig,
	type VectorStore,
} from "./retrieve.js";

// Validation nodes (T112)
export {
	createCompositeValidator,
	createConditionalValidator,
	createEmailValidator,
	createPhoneValidator,
	createRangeValidator,
	createRequiredFieldsValidator,
	createValidateNode,
	createValidationLoopNode,
	type ValidateNodeConfig,
	type ValidationLoopConfig,
	type ValidationNodeResult,
} from "./validate.js";
