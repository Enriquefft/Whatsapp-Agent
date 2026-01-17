/**
 * T110: Retrieval node
 *
 * A built-in node for retrieving relevant documents from a vector store
 * based on the conversation context.
 */

import type { ConversationState } from '../../types/state.js';
import type { Message } from '../../types/message.js';
import { defineNode, type GraphNode, type NodeContext } from '../node.js';

/**
 * Document retrieved from vector store
 */
export interface RetrievedDocument {
  /** Unique document identifier */
  id: string;
  /** Document content */
  content: string;
  /** Similarity score (0-1, higher is better) */
  score: number;
  /** Document metadata */
  metadata?: Record<string, unknown>;
}

/**
 * Vector store interface for retrieval
 *
 * This is a minimal interface that should be implemented by
 * vector store providers (e.g., Pinecone, Qdrant, ChromaDB).
 */
export interface VectorStore {
  /** Search for similar documents */
  search(query: string, options?: {
    topK?: number;
    minScore?: number;
    filter?: Record<string, unknown>;
  }): Promise<RetrievedDocument[]>;

  /** Embed a query (optional, some stores do this internally) */
  embed?(text: string): Promise<number[]>;
}

/**
 * Configuration for the retrieval node
 */
export interface RetrieveNodeConfig<S = ConversationState> {
  /** Vector store to retrieve from */
  vectorStore: VectorStore;
  /** Maximum number of documents to retrieve (default: 5) */
  topK?: number;
  /** Minimum similarity score threshold (default: 0) */
  minScore?: number;
  /** Field to get query from (default: last message content) */
  queryField?: keyof S | string;
  /** Custom query extractor */
  getQuery?: (state: S) => string;
  /** Field to store retrieved documents (default: 'retrievedDocuments') */
  outputField?: keyof S | string;
  /** Additional metadata filters */
  filter?: Record<string, unknown> | ((state: S) => Record<string, unknown>);
  /** Node name (default: 'retrieve') */
  name?: string;
  /** Node ID (default: 'retrieve') */
  id?: string;
  /** Custom retry policy */
  retryPolicy?: {
    maxAttempts: number;
    backoffMs: number;
  };
  /** Timeout in milliseconds (default: 30000) */
  timeout?: number;
}

/**
 * Create a retrieval node
 *
 * @example
 * ```typescript
 * const retrieveNode = createRetrieveNode({
 *   vectorStore: myVectorStore,
 *   topK: 5,
 *   minScore: 0.7,
 *   outputField: 'context',
 * });
 *
 * // Use in a graph
 * graph.addNode(retrieveNode);
 * ```
 */
export function createRetrieveNode<S extends ConversationState = ConversationState>(
  config: RetrieveNodeConfig<S>
): GraphNode<S> {
  const {
    vectorStore,
    topK = 5,
    minScore = 0,
    queryField,
    getQuery,
    outputField = 'retrievedDocuments',
    filter,
    name = 'retrieve',
    id = 'retrieve',
    retryPolicy,
    timeout = 30000,
  } = config;

  return defineNode<S>({
    id,
    name,
    retryPolicy: retryPolicy ?? {
      maxAttempts: 3,
      backoffMs: 200,
    },
    timeout,

    async execute(state: S, context: NodeContext): Promise<Partial<S>> {
      // Extract query text
      const query = extractQuery(state, {
        ...(queryField !== undefined && { queryField }),
        ...(getQuery !== undefined && { getQuery }),
      });

      if (!query) {
        context.logger?.warn?.('No query text found for retrieval');
        return { [outputField]: [] } as Partial<S>;
      }

      // Build filter if needed
      const searchFilter = buildFilter(state, filter);

      try {
        context.logger?.debug?.(`Retrieving documents for query: ${query.slice(0, 100)}...`);

        // Search the vector store
        const documents = await vectorStore.search(query, {
          topK,
          minScore,
          ...(searchFilter !== undefined && { filter: searchFilter }),
        });

        context.logger?.debug?.(`Retrieved ${documents.length} documents`);

        return { [outputField]: documents } as Partial<S>;
      } catch (error) {
        context.logger?.error?.('Retrieval failed', { error });
        return { [outputField]: [] } as Partial<S>;
      }
    },
  });
}

/**
 * Extract query text from state
 */
function extractQuery<S extends ConversationState>(
  state: S,
  options: {
    queryField?: keyof S | string;
    getQuery?: (state: S) => string;
  }
): string {
  // Use custom extractor if provided
  if (options.getQuery) {
    return options.getQuery(state);
  }

  // Use specified query field
  if (options.queryField) {
    const value = state[options.queryField as keyof S];
    return typeof value === 'string' ? value : '';
  }

  // Default: get last user message content
  const messages = state.messages ?? [];
  const lastUserMessage = [...messages]
    .reverse()
    .find((m: Message) => m.role === 'user');

  return lastUserMessage?.content ?? '';
}

/**
 * Build the search filter
 */
function buildFilter<S>(
  state: S,
  filter?: Record<string, unknown> | ((state: S) => Record<string, unknown>)
): Record<string, unknown> | undefined {
  if (!filter) return undefined;

  if (typeof filter === 'function') {
    return filter(state);
  }

  return filter;
}

// =============================================================================
// Context Formatting
// =============================================================================

/**
 * Configuration for context formatting
 */
export interface FormatContextConfig {
  /** Maximum total characters */
  maxChars?: number;
  /** Separator between documents */
  separator?: string;
  /** Include document scores */
  includeScores?: boolean;
  /** Include document metadata */
  includeMetadata?: boolean;
  /** Template for each document */
  documentTemplate?: (doc: RetrievedDocument, index: number) => string;
}

/**
 * Format retrieved documents into a context string
 *
 * @example
 * ```typescript
 * const context = formatRetrievedContext(documents, {
 *   maxChars: 2000,
 *   separator: '\n---\n',
 * });
 * ```
 */
export function formatRetrievedContext(
  documents: RetrievedDocument[],
  config?: FormatContextConfig
): string {
  const {
    maxChars = 4000,
    separator = '\n\n',
    includeScores = false,
    includeMetadata = false,
    documentTemplate,
  } = config ?? {};

  let result = '';
  let currentLength = 0;

  for (let i = 0; i < documents.length; i++) {
    const doc = documents[i];
    if (!doc) continue;

    // Format the document
    let formatted: string;

    if (documentTemplate) {
      formatted = documentTemplate(doc, i);
    } else {
      formatted = doc.content;

      if (includeScores) {
        formatted = `[Score: ${doc.score.toFixed(2)}] ${formatted}`;
      }

      if (includeMetadata && doc.metadata) {
        const meta = JSON.stringify(doc.metadata);
        formatted = `${formatted}\n[Metadata: ${meta}]`;
      }
    }

    // Check if we'd exceed the limit
    const addition = i > 0 ? separator + formatted : formatted;
    if (currentLength + addition.length > maxChars) {
      // Try to add a truncated version
      const remaining = maxChars - currentLength - (i > 0 ? separator.length : 0);
      if (remaining > 100) {
        result += (i > 0 ? separator : '') + formatted.slice(0, remaining) + '...';
      }
      break;
    }

    result += addition;
    currentLength = result.length;
  }

  return result;
}

// =============================================================================
// Retrieval with Reranking
// =============================================================================

/**
 * Reranker interface
 */
export interface Reranker {
  /** Rerank documents based on query */
  rerank(
    query: string,
    documents: RetrievedDocument[]
  ): Promise<RetrievedDocument[]>;
}

/**
 * Configuration for retrieval with reranking
 */
export interface RetrieveWithRerankConfig<S = ConversationState>
  extends RetrieveNodeConfig<S> {
  /** Reranker to use */
  reranker: Reranker;
  /** Number of documents to retrieve before reranking */
  initialTopK?: number;
  /** Final number of documents after reranking */
  finalTopK?: number;
}

/**
 * Create a retrieval node with reranking
 *
 * @example
 * ```typescript
 * const retrieveNode = createRetrieveWithRerankNode({
 *   vectorStore: myVectorStore,
 *   reranker: myReranker,
 *   initialTopK: 20,
 *   finalTopK: 5,
 * });
 * ```
 */
export function createRetrieveWithRerankNode<S extends ConversationState = ConversationState>(
  config: RetrieveWithRerankConfig<S>
): GraphNode<S> {
  const {
    vectorStore,
    reranker,
    initialTopK = 20,
    finalTopK = 5,
    minScore = 0,
    queryField,
    getQuery,
    outputField = 'retrievedDocuments',
    filter,
    name = 'retrieve-rerank',
    id = 'retrieve-rerank',
    retryPolicy,
    timeout = 60000, // Longer timeout for reranking
  } = config;

  return defineNode<S>({
    id,
    name,
    retryPolicy: retryPolicy ?? {
      maxAttempts: 2,
      backoffMs: 500,
    },
    timeout,

    async execute(state: S, context: NodeContext): Promise<Partial<S>> {
      const query = extractQuery(state, {
        ...(queryField !== undefined && { queryField }),
        ...(getQuery !== undefined && { getQuery }),
      });

      if (!query) {
        return { [outputField]: [] } as Partial<S>;
      }

      const searchFilter = buildFilter(state, filter);

      try {
        // Initial retrieval
        context.logger?.debug?.('Performing initial retrieval...');
        const initialDocs = await vectorStore.search(query, {
          topK: initialTopK,
          minScore,
          ...(searchFilter !== undefined && { filter: searchFilter }),
        });

        if (initialDocs.length === 0) {
          return { [outputField]: [] } as Partial<S>;
        }

        // Rerank
        context.logger?.debug?.(`Reranking ${initialDocs.length} documents...`);
        const rerankedDocs = await reranker.rerank(query, initialDocs);

        // Take top results
        const finalDocs = rerankedDocs.slice(0, finalTopK);

        context.logger?.debug?.(`Final ${finalDocs.length} documents after reranking`);

        return { [outputField]: finalDocs } as Partial<S>;
      } catch (error) {
        context.logger?.error?.('Retrieval with reranking failed', { error });
        return { [outputField]: [] } as Partial<S>;
      }
    },
  });
}

// =============================================================================
// Hybrid Retrieval
// =============================================================================

/**
 * Keyword search interface
 */
export interface KeywordSearch {
  /** Search for documents by keywords */
  search(query: string, options?: {
    topK?: number;
    filter?: Record<string, unknown>;
  }): Promise<RetrievedDocument[]>;
}

/**
 * Configuration for hybrid retrieval
 */
export interface HybridRetrieveConfig<S = ConversationState>
  extends Omit<RetrieveNodeConfig<S>, 'vectorStore'> {
  /** Vector store for semantic search */
  vectorStore: VectorStore;
  /** Keyword search for exact matches */
  keywordSearch: KeywordSearch;
  /** Weight for vector search (0-1, default: 0.7) */
  vectorWeight?: number;
  /** Weight for keyword search (0-1, default: 0.3) */
  keywordWeight?: number;
}

/**
 * Create a hybrid retrieval node (vector + keyword)
 *
 * @example
 * ```typescript
 * const hybridNode = createHybridRetrieveNode({
 *   vectorStore: myVectorStore,
 *   keywordSearch: myKeywordSearch,
 *   vectorWeight: 0.7,
 *   keywordWeight: 0.3,
 * });
 * ```
 */
export function createHybridRetrieveNode<S extends ConversationState = ConversationState>(
  config: HybridRetrieveConfig<S>
): GraphNode<S> {
  const {
    vectorStore,
    keywordSearch,
    vectorWeight = 0.7,
    keywordWeight = 0.3,
    topK = 5,
    minScore = 0,
    queryField,
    getQuery,
    outputField = 'retrievedDocuments',
    filter,
    name = 'hybrid-retrieve',
    id = 'hybrid-retrieve',
    retryPolicy,
    timeout = 45000,
  } = config;

  return defineNode<S>({
    id,
    name,
    retryPolicy: retryPolicy ?? {
      maxAttempts: 2,
      backoffMs: 300,
    },
    timeout,

    async execute(state: S, context: NodeContext): Promise<Partial<S>> {
      const query = extractQuery(state, {
        ...(queryField !== undefined && { queryField }),
        ...(getQuery !== undefined && { getQuery }),
      });

      if (!query) {
        return { [outputField]: [] } as Partial<S>;
      }

      const searchFilter = buildFilter(state, filter);

      try {
        // Run both searches in parallel
        const [vectorResults, keywordResults] = await Promise.all([
          vectorStore.search(query, {
            topK: topK * 2, // Get more for merging
            minScore,
            ...(searchFilter !== undefined && { filter: searchFilter }),
          }),
          keywordSearch.search(query, {
            topK: topK * 2,
            ...(searchFilter !== undefined && { filter: searchFilter }),
          }),
        ]);

        // Merge and reweight results
        const merged = mergeResults(
          vectorResults,
          keywordResults,
          vectorWeight,
          keywordWeight
        );

        // Take top results
        const finalDocs = merged.slice(0, topK);

        context.logger?.debug?.(
          `Hybrid retrieval: ${vectorResults.length} vector + ${keywordResults.length} keyword = ${finalDocs.length} merged`
        );

        return { [outputField]: finalDocs } as Partial<S>;
      } catch (error) {
        context.logger?.error?.('Hybrid retrieval failed', { error });
        return { [outputField]: [] } as Partial<S>;
      }
    },
  });
}

/**
 * Merge results from vector and keyword search
 */
function mergeResults(
  vectorResults: RetrievedDocument[],
  keywordResults: RetrievedDocument[],
  vectorWeight: number,
  keywordWeight: number
): RetrievedDocument[] {
  const scoreMap = new Map<string, { doc: RetrievedDocument; score: number }>();

  // Add vector results with weight
  for (const doc of vectorResults) {
    const existing = scoreMap.get(doc.id);
    const weightedScore = doc.score * vectorWeight;

    if (existing) {
      existing.score += weightedScore;
    } else {
      scoreMap.set(doc.id, { doc, score: weightedScore });
    }
  }

  // Add keyword results with weight
  for (const doc of keywordResults) {
    const existing = scoreMap.get(doc.id);
    const weightedScore = doc.score * keywordWeight;

    if (existing) {
      existing.score += weightedScore;
    } else {
      scoreMap.set(doc.id, { doc, score: weightedScore });
    }
  }

  // Sort by combined score and return
  return Array.from(scoreMap.values())
    .sort((a, b) => b.score - a.score)
    .map(({ doc, score }) => ({ ...doc, score }));
}
