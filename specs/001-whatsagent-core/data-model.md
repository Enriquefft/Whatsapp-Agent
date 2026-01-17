# Data Model: WhatsAgent Core Library

**Branch**: `001-whatsagent-core` | **Date**: 2026-01-15
**Source**: Entities from spec.md Key Entities section

## Entity Definitions

### Agent

The core entity representing a WhatsApp AI agent instance.

```typescript
interface Agent {
  // Identity
  id: string;                          // Auto-generated UUID

  // LLM Configuration
  model: LanguageModel;                // Vercel AI SDK model instance
  systemPrompt: string;                // Agent persona and instructions
  channelPrompts?: {                   // Channel-specific prompt additions
    text?: string;
    voice?: string;
  };

  // Tools
  tools: Tool[];                       // Available tools/functions

  // Orchestration
  orchestration?: {
    type: "simple" | "graph";
    stateSchema?: ZodSchema;           // Zod schema for state validation
    nodes?: Record<string, NodeFunction>;
    edges?: Edge[];
    checkpointer?: CheckpointerConfig;
  };

  // Integrations
  kapso?: KapsoConfig;                 // WhatsApp via Kapso
  voice?: VoiceConfig;                 // Pipecat integration
  memory?: MemoryConfig;               // State persistence
  rag?: RAGConfig;                     // Retrieval augmented generation

  // Guardrails
  guardrails?: GuardrailsConfig;

  // Observability
  observability?: ObservabilityConfig;

  // Cost Controls
  costs?: CostConfig;

  // Multi-Tenant
  resolveTenant?: (webhook: WebhookEvent) => Promise<Tenant | null>;
  tenantConfig?: (tenant: Tenant) => Partial<AgentConfig>;

  // Runtime (populated after creation)
  simulator: Simulator;                // Local testing interface
  handlers: FrameworkHandlers;         // HTTP handlers for frameworks
}
```

### Conversation

A thread of messages between a user and the agent.

```typescript
interface Conversation {
  // Identity
  id: string;                          // Kapso conversation ID or generated
  userId: string;                       // WhatsApp user ID (wa_id)
  tenantId?: string;                    // Multi-tenant isolation

  // Metadata
  channel: "text" | "voice";           // Current channel (can switch)
  phoneNumberId: string;               // Business phone number
  startedAt: Date;
  lastMessageAt: Date;

  // WhatsApp-specific
  conversationWindow?: {               // 24-hour customer service window
    expiresAt: Date;
    type: "user_initiated" | "business_initiated";
  };

  // State
  messages: Message[];                 // Conversation history
  state?: ConversationState;           // Current orchestration state
  metadata: Record<string, unknown>;   // Custom metadata

  // Lifecycle
  status: "active" | "handed_off" | "closed";
  handoffDetails?: HandoffDetails;
}
```

### Message

An individual communication unit within a conversation.

```typescript
interface Message {
  // Identity
  id: string;                          // Kapso message ID or generated
  conversationId: string;

  // Content
  role: "user" | "assistant" | "system" | "tool";
  content: string | null;              // Text content (null for media-only)

  // Media (optional)
  media?: {
    type: "image" | "video" | "audio" | "document" | "sticker";
    url: string;
    mimeType: string;
    caption?: string;
    filename?: string;
  };

  // Interactive (optional)
  interactive?: {
    type: "buttons" | "list" | "cta_url" | "flow";
    payload: Record<string, unknown>;
    selectedId?: string;               // User's selection
  };

  // Location (optional)
  location?: {
    latitude: number;
    longitude: number;
    name?: string;
    address?: string;
  };

  // Tool calls (for assistant messages)
  toolCalls?: ToolCall[];
  toolResults?: ToolResult[];

  // Metadata
  channel: "text" | "voice";
  timestamp: Date;
  status: "pending" | "sent" | "delivered" | "read" | "failed";

  // Cost tracking
  tokenUsage?: {
    prompt: number;
    completion: number;
    total: number;
  };
}
```

### State (ConversationState)

The current context of a conversation for graph orchestration.

```typescript
interface ConversationState {
  // Graph position
  currentNode: string;                 // Current node ID ("START", "END", or custom)
  previousNodes: string[];             // Execution history

  // Conversation context
  messages: Message[];                 // Accumulated messages
  intent?: string;                     // Classified intent
  entities: Record<string, unknown>;   // Extracted entities

  // RAG context
  retrievedDocuments?: Document[];     // RAG results for current turn

  // Validation
  isValid?: boolean;                   // Output validation status
  validationAttempts: number;          // Retry counter

  // Identity (denormalized for convenience)
  userId: string;
  conversationId: string;
  tenantId?: string;
  channel: "text" | "voice";

  // Timestamps
  startedAt: Date;
  updatedAt: Date;

  // Checkpointing
  checkpointId?: string;               // Last checkpoint ID
}
```

### Checkpoint

A persisted snapshot of conversation state.

```typescript
interface Checkpoint {
  // Identity
  id: string;                          // UUID
  conversationId: string;
  tenantId?: string;

  // State snapshot
  state: ConversationState;            // Full state at checkpoint time

  // Metadata
  nodeId: string;                      // Node that triggered checkpoint
  createdAt: Date;
  expiresAt?: Date;                    // TTL for cleanup

  // Recovery
  recoverable: boolean;                // Can resume from this checkpoint
  errorState?: {                       // If checkpointed due to error
    error: string;
    stack?: string;
    nodeId: string;
  };
}
```

### Node

A processing unit in the graph orchestrator.

```typescript
interface Node {
  // Identity
  id: string;                          // Unique node identifier
  name: string;                        // Human-readable name

  // Execution
  execute: NodeFunction;               // Async function processing state

  // Configuration
  retryPolicy?: {
    maxAttempts: number;
    backoffMs: number;
  };
  timeout?: number;                    // Execution timeout in ms
}

type NodeFunction = (
  state: ConversationState,
  context: NodeContext
) => Promise<Partial<ConversationState>>;

interface NodeContext {
  agent: Agent;
  conversation: Conversation;
  tools: Tool[];
  memory: MemoryProvider;
  rag?: RAGProvider;
  logger: Logger;
}
```

### Edge

A transition between nodes in the graph.

```typescript
interface Edge {
  // Connection
  from: string;                        // Source node ID (or "START")
  to: string;                          // Target node ID (or "END")

  // Condition (optional - unconditional if omitted)
  when?: EdgeCondition;

  // Metadata
  priority?: number;                   // Evaluation order (higher first)
  label?: string;                      // Human-readable description
}

type EdgeCondition = (state: ConversationState) => boolean;
```

### Tool

A callable function available to the agent.

```typescript
interface Tool {
  // Identity
  name: string;                        // Unique tool name
  description: string;                 // LLM-visible description

  // Schema
  parameters: ZodSchema;               // Input validation schema

  // Execution
  execute: ToolExecutor;

  // Configuration
  channelRestrictions?: ("text" | "voice")[];  // Limit to specific channels
  requiresConfirmation?: boolean;      // Ask user before executing
  timeout?: number;                    // Execution timeout
}

type ToolExecutor = (
  params: Record<string, unknown>,
  context: ToolContext
) => Promise<unknown>;

interface ToolContext {
  conversationId: string;
  userId: string;
  tenantId?: string;
  channel: "text" | "voice";
  agent: Agent;
}
```

### Tenant

An isolated customer/organization in multi-tenant deployments.

```typescript
interface Tenant {
  // Identity
  id: string;
  name: string;

  // WhatsApp mapping
  phoneNumberId: string;               // Kapso phone number ID

  // Configuration overrides
  systemPrompt?: string;               // Custom system prompt
  tools?: Tool[];                      // Tenant-specific tools
  rag?: RAGConfig;                     // Tenant-specific RAG

  // Resource limits
  limits?: {
    dailyBudget?: number;
    monthlyBudget?: number;
    maxConversations?: number;
  };

  // Metadata
  metadata: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}
```

### Evaluation

A quality assessment run.

```typescript
interface Evaluation {
  // Identity
  id: string;
  name: string;                        // Evaluation name/description

  // Configuration
  agent: Agent;
  judgeModel: LanguageModel;           // Cloud LLM for judging
  metrics: Metric[];
  dataset: EvaluationDataset;

  // Results
  results?: EvaluationResults;
  status: "pending" | "running" | "completed" | "failed";

  // Metadata
  startedAt?: Date;
  completedAt?: Date;
}

interface EvaluationResults {
  overall: number;                     // Aggregate score (0-1)
  metrics: Record<string, number>;     // Per-metric scores
  samples: EvaluationSample[];         // Individual test results
  passed: boolean;                     // Met all thresholds
}
```

### Document (RAG)

A retrievable content unit in a vector store.

```typescript
interface Document {
  // Identity
  id: string;
  tenantId?: string;                   // Multi-tenant isolation

  // Content
  content: string;                     // Document text
  embedding?: number[];                // Vector embedding

  // Metadata
  metadata: {
    source: string;                    // Origin URL or file path
    title?: string;
    chunk?: number;                    // If chunked from larger doc
    createdAt: Date;
    [key: string]: unknown;            // Custom metadata
  };
}
```

### RetrievalResult

Results from a RAG query.

```typescript
interface RetrievalResult {
  // Documents
  documents: ScoredDocument[];

  // Query metadata
  query: string;
  options: RetrieveOptions;

  // Performance
  latencyMs: number;
  cached: boolean;
}

interface ScoredDocument extends Document {
  score: number;                       // Similarity score (0-1)
  rerankedScore?: number;              // Score after reranking
}
```

## Relationships

```
Agent
├── has many → Tool
├── has one → KapsoConfig
├── has one → VoiceConfig
├── has one → MemoryProvider
├── has one → RAGProvider
├── has one → Simulator
└── resolves → Tenant (multi-tenant)

Conversation
├── belongs to → Agent
├── belongs to → Tenant (optional)
├── has many → Message
├── has one → ConversationState
└── has many → Checkpoint

Message
├── belongs to → Conversation
├── has many → ToolCall
└── has many → ToolResult

ConversationState
├── belongs to → Conversation
├── references → Node (currentNode)
└── has many → Document (retrievedDocuments)

Checkpoint
├── belongs to → Conversation
└── snapshots → ConversationState

Node
├── belongs to → Agent (orchestration)
└── connected by → Edge

Evaluation
├── references → Agent
├── has many → Metric
└── produces → EvaluationResults

Document
├── belongs to → Tenant (optional)
└── returned in → RetrievalResult
```

## State Transitions

### Conversation Lifecycle

```
[new message] → active
      ↓
[handoff triggered] → handed_off
      ↓
[resolved/timeout] → closed
```

### Graph Node Execution

```
START → [condition?] → node1 → [checkpoint] → [condition?] → node2 → ... → END
                              ↓ (on error)
                         [error checkpoint] → [retry or human review]
```

### Message Status

```
pending → sent → delivered → read
           ↓
         failed
```

## Validation Rules

| Entity | Rule | Enforcement |
|--------|------|-------------|
| Agent | systemPrompt required | Zod schema |
| Agent | At least one of kapso or simulator mode | Runtime check |
| Conversation | userId max 50 chars | Zod schema |
| Message | content or media required | Zod union |
| State | currentNode must exist in graph | Runtime validation |
| Tool | name must be alphanumeric + underscore | Zod regex |
| Tenant | phoneNumberId unique per agent | Memory provider |
| Document | content max 10,000 chars | Zod schema |
