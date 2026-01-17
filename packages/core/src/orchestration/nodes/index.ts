/**
 * Built-in Graph Nodes
 *
 * Pre-built nodes for common conversation workflow tasks.
 */

// Classification nodes (T109)
export {
  type ClassifyNodeConfig,
  type MultiClassifyNodeConfig,
  type BinaryClassifyNodeConfig,
  type ClassificationResult,
  createClassifyNode,
  createMultiClassifyNode,
  createBinaryClassifyNode,
} from './classify.js';

// Retrieval nodes (T110)
export {
  type RetrieveNodeConfig,
  type RetrieveWithRerankConfig,
  type HybridRetrieveConfig,
  type RetrievedDocument,
  type VectorStore,
  type Reranker,
  type KeywordSearch,
  type FormatContextConfig,
  createRetrieveNode,
  createRetrieveWithRerankNode,
  createHybridRetrieveNode,
  formatRetrievedContext,
} from './retrieve.js';

// Generation nodes (T111)
export {
  type GenerateNodeConfig,
  type StreamGenerateNodeConfig,
  type RAGGenerateNodeConfig,
  type StructuredGenerateNodeConfig,
  type GenerationResult,
  createGenerateNode,
  createStreamGenerateNode,
  createRAGGenerateNode,
  createStructuredGenerateNode,
} from './generate.js';

// Validation nodes (T112)
export {
  type ValidateNodeConfig,
  type ValidationLoopConfig,
  type ValidationNodeResult,
  createValidateNode,
  createRequiredFieldsValidator,
  createEmailValidator,
  createPhoneValidator,
  createRangeValidator,
  createValidationLoopNode,
  createConditionalValidator,
  createCompositeValidator,
} from './validate.js';
