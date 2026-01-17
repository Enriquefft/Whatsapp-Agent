/**
 * Vector Store Provider Interface
 * Contract for RAG document storage and retrieval
 */

import { z } from "zod";

// =============================================================================
// Document Schema
// =============================================================================

export const DocumentMetadataSchema = z.object({
  source: z.string(),
  title: z.string().optional(),
  chunk: z.number().int().nonnegative().optional(),
  createdAt: z.date(),
}).passthrough(); // Allow custom metadata

export const DocumentSchema = z.object({
  id: z.string(),
  tenantId: z.string().optional(),
  content: z.string().max(10000),
  embedding: z.array(z.number()).optional(),
  metadata: DocumentMetadataSchema,
});

export type Document = z.infer<typeof DocumentSchema>;

// =============================================================================
// Retrieval Types
// =============================================================================

export const RetrieveOptionsSchema = z.object({
  topK: z.number().int().positive().default(5),
  scoreThreshold: z.number().min(0).max(1).default(0.7),
  filter: z.record(z.unknown()).optional(),
  hybrid: z.object({
    enabled: z.boolean().default(false),
    alpha: z.number().min(0).max(1).default(0.5), // 0 = keyword only, 1 = semantic only
  }).optional(),
  rerank: z.object({
    enabled: z.boolean().default(false),
    provider: z.enum(["cohere", "cross-encoder"]).optional(),
    topN: z.number().int().positive().optional(),
  }).optional(),
  tenantId: z.string().optional(),
});

export type RetrieveOptions = z.infer<typeof RetrieveOptionsSchema>;

export const ScoredDocumentSchema = DocumentSchema.extend({
  score: z.number().min(0).max(1),
  rerankedScore: z.number().min(0).max(1).optional(),
});

export type ScoredDocument = z.infer<typeof ScoredDocumentSchema>;

export const RetrievalResultSchema = z.object({
  documents: z.array(ScoredDocumentSchema),
  query: z.string(),
  options: RetrieveOptionsSchema,
  latencyMs: z.number().nonnegative(),
  cached: z.boolean(),
});

export type RetrievalResult = z.infer<typeof RetrievalResultSchema>;

// =============================================================================
// Vector Store Provider Interface
// =============================================================================

export interface VectorStoreProvider {
  /**
   * Provider identifier
   */
  readonly name: string;

  /**
   * Initialize the provider (connect to service, etc.)
   */
  initialize(): Promise<void>;

  /**
   * Clean up resources
   */
  close(): Promise<void>;

  // =========================================================================
  // Document Operations
  // =========================================================================

  /**
   * Add documents to the vector store
   * @param documents - Documents to add (embeddings generated if not provided)
   */
  addDocuments(documents: Document[]): Promise<void>;

  /**
   * Update existing documents
   * @param documents - Documents with updated content/metadata
   */
  updateDocuments(documents: Document[]): Promise<void>;

  /**
   * Delete documents by IDs
   * @param ids - Document IDs to delete
   * @param tenantId - Optional tenant isolation
   */
  deleteDocuments(ids: string[], tenantId?: string): Promise<void>;

  /**
   * Delete all documents for a tenant
   * @param tenantId - Tenant ID
   */
  deleteTenantDocuments(tenantId: string): Promise<void>;

  /**
   * Get document by ID
   * @param id - Document ID
   * @param tenantId - Optional tenant isolation
   */
  getDocument(id: string, tenantId?: string): Promise<Document | null>;

  // =========================================================================
  // Retrieval Operations
  // =========================================================================

  /**
   * Retrieve documents by semantic similarity
   * @param query - Search query (text)
   * @param options - Retrieval options
   */
  retrieve(query: string, options?: Partial<RetrieveOptions>): Promise<RetrievalResult>;

  /**
   * Retrieve documents by embedding vector
   * @param embedding - Query embedding
   * @param options - Retrieval options
   */
  retrieveByEmbedding(
    embedding: number[],
    options?: Partial<RetrieveOptions>
  ): Promise<RetrievalResult>;

  // =========================================================================
  // Index Management
  // =========================================================================

  /**
   * Get index statistics
   */
  getStats(): Promise<VectorStoreStats>;

  /**
   * Clear all documents (use with caution)
   */
  clearAll(): Promise<void>;
}

export interface VectorStoreStats {
  totalDocuments: number;
  indexSize: number; // bytes
  dimensions: number;
  tenantCounts?: Record<string, number>;
}

// =============================================================================
// Embedding Provider Interface
// =============================================================================

export interface EmbeddingProvider {
  /**
   * Provider identifier
   */
  readonly name: string;

  /**
   * Model identifier
   */
  readonly model: string;

  /**
   * Embedding dimensions
   */
  readonly dimensions: number;

  /**
   * Generate embedding for text
   * @param text - Text to embed
   */
  embed(text: string): Promise<number[]>;

  /**
   * Generate embeddings for multiple texts (batch)
   * @param texts - Texts to embed
   */
  embedBatch(texts: string[]): Promise<number[][]>;
}

// =============================================================================
// Reranker Interface
// =============================================================================

export interface Reranker {
  /**
   * Provider identifier
   */
  readonly name: string;

  /**
   * Rerank documents based on query relevance
   * @param query - Original query
   * @param documents - Documents to rerank
   * @param topN - Number of top documents to return
   */
  rerank(
    query: string,
    documents: ScoredDocument[],
    topN?: number
  ): Promise<ScoredDocument[]>;
}

// =============================================================================
// RAG Provider Interface (High-Level)
// =============================================================================

export interface RAGProvider {
  /**
   * Provider identifier
   */
  readonly name: string;

  /**
   * Initialize RAG system
   */
  initialize(): Promise<void>;

  /**
   * Clean up resources
   */
  close(): Promise<void>;

  // =========================================================================
  // Core RAG Operations
  // =========================================================================

  /**
   * Retrieve relevant documents for a query
   * @param query - User query
   * @param options - Retrieval options
   */
  retrieve(query: string, options?: Partial<RetrieveOptions>): Promise<RetrievalResult>;

  /**
   * Add documents to the knowledge base
   * @param documents - Documents to add
   */
  addDocuments(documents: Document[]): Promise<void>;

  /**
   * Delete documents from the knowledge base
   * @param ids - Document IDs to delete
   */
  deleteDocuments(ids: string[]): Promise<void>;

  // =========================================================================
  // Citation Generation
  // =========================================================================

  /**
   * Generate citations for retrieved documents
   * @param result - Retrieval result
   * @param format - Citation format
   */
  generateCitations(
    result: RetrievalResult,
    format: "inline" | "footnote" | "append"
  ): Citation[];
}

export interface Citation {
  documentId: string;
  source: string;
  title?: string;
  snippet: string;
  relevanceScore: number;
  position?: number; // Position in response for inline citations
}

// =============================================================================
// RAG Configuration
// =============================================================================

export interface RAGConfig {
  vectorStore: {
    provider: "pinecone" | "chroma" | "qdrant" | "pgvector";
    config: Record<string, unknown>;
  };
  embedding: {
    provider: "openai" | "cohere" | "huggingface";
    model: string;
    config?: Record<string, unknown>;
  };
  retrieval?: Partial<RetrieveOptions>;
  citations?: {
    enabled: boolean;
    format: "inline" | "footnote" | "append";
    includeSnippets: boolean;
  };
}

// =============================================================================
// Custom RAG Interface (for user extension/replacement)
// =============================================================================

/**
 * Interface for custom RAG implementations
 * Users can implement this to fully replace the default RAG system
 */
export interface CustomRAGProvider extends RAGProvider {
  /**
   * Custom retrieval logic
   * Override to implement custom retrieval pipeline
   */
  customRetrieve?(
    query: string,
    context: RAGContext
  ): Promise<RetrievalResult>;

  /**
   * Custom document processing before storage
   * Override to implement custom chunking, cleaning, etc.
   */
  processDocuments?(documents: Document[]): Promise<Document[]>;

  /**
   * Custom post-processing of retrieval results
   * Override to implement custom filtering, augmentation, etc.
   */
  postProcess?(result: RetrievalResult, context: RAGContext): Promise<RetrievalResult>;
}

export interface RAGContext {
  conversationId: string;
  userId: string;
  tenantId?: string;
  previousQueries?: string[];
  conversationContext?: string;
}

// =============================================================================
// Provider Factories
// =============================================================================

export interface VectorStoreFactory {
  /**
   * Create a vector store provider
   */
  create(
    provider: "pinecone" | "chroma" | "qdrant" | "pgvector",
    config: Record<string, unknown>
  ): VectorStoreProvider;
}

export interface EmbeddingFactory {
  /**
   * Create an embedding provider
   */
  create(
    provider: "openai" | "cohere" | "huggingface",
    model: string,
    config?: Record<string, unknown>
  ): EmbeddingProvider;
}

export interface RAGFactory {
  /**
   * Create a RAG provider from configuration
   */
  create(config: RAGConfig): RAGProvider;

  /**
   * Create a RAG provider with custom implementation
   */
  createCustom(
    config: RAGConfig,
    customProvider: Partial<CustomRAGProvider>
  ): RAGProvider;
}
