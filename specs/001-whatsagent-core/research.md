# Research: WhatsAgent Core Library

**Branch**: `001-whatsagent-core` | **Date**: 2026-01-15
**Purpose**: Resolve technical decisions and document best practices for implementation

## Technology Decisions

### 1. LLM Provider Abstraction

**Decision**: Use Vercel AI SDK as the unified LLM provider interface

**Rationale**:
- Provides consistent API across all major LLM providers (Anthropic, OpenAI, Google, Ollama)
- Built-in streaming support essential for conversational UX
- Tool/function calling abstraction works across providers
- Active maintenance and TypeScript-first design
- Already used successfully in similar WhatsApp agent projects

**Alternatives Considered**:
- LangChain.js: More features but heavier, less TypeScript-native
- Direct provider SDKs: More control but requires maintaining multiple integrations
- LiteLLM: Python-first, TypeScript support limited

### 2. Schema Validation

**Decision**: Use Zod for all schema validation

**Rationale**:
- TypeScript-first with excellent type inference
- Runtime validation essential for webhook payloads and LLM tool parameters
- Composable schemas enable complex state definitions
- Works seamlessly with Vercel AI SDK's tool definitions
- Lighter than alternatives (joi, yup) with better TS support

**Alternatives Considered**:
- TypeBox: Good performance but less community adoption
- io-ts: Functional style less familiar to target audience
- AJV + JSON Schema: More verbose, less TypeScript integration

### 3. Graph Orchestration Pattern

**Decision**: Implement LangGraph-inspired state machine with custom TypeScript implementation

**Rationale**:
- LangGraph patterns proven for conversational AI workflows
- Custom implementation avoids Python dependency and bundle size
- Enables deep integration with checkpointing and recovery
- State reducers pattern aligns with Redux mental model (familiar to JS devs)
- Can optimize for WhatsApp-specific patterns (24h windows, media handling)

**Alternatives Considered**:
- XState: Excellent but overkill for conversation flows, steeper learning curve
- LangGraph.js: Still experimental, tied to LangChain ecosystem
- Custom FSM: Too simple for complex multi-turn workflows

**Implementation Pattern**:
```typescript
// Node execution model
type NodeFunction<S> = (state: S, context: NodeContext) => Promise<Partial<S>>;

// Edge evaluation
type EdgeCondition<S> = (state: S) => boolean;

// Reducer pattern for state updates
type Reducer<T> = (current: T, update: T) => T;
const reducers = {
  messages: (c, u) => [...c, ...u],      // append
  entities: (c, u) => ({ ...c, ...u }),  // merge
  context: (c, u) => u,                   // replace
};
```

### 4. Kapso Integration Approach

**Decision**: Wrap Kapso SDK with typed abstractions; auto-verify signatures

**Rationale**:
- Kapso handles Meta API complexity (webhooks, verification, templates)
- Typed wrapper ensures compile-time safety for message types
- Automatic signature verification prevents security footguns
- Abstraction layer enables mock Kapso for testing

**Key Integration Points**:
- Webhook receiver with signature verification
- Message sender (all 12+ message types)
- Conversation window tracking
- Media upload/download
- Template management

**Alternatives Considered**:
- Direct Meta Cloud API: Constitution prohibits (Principle II)
- Other WhatsApp providers (Twilio, MessageBird): Less feature-complete for AI agents

### 5. Voice Integration via Pipecat

**Decision**: Integrate Pipecat Cloud for voice; provide local testing with browser mic

**Rationale**:
- Pipecat Cloud handles WebRTC complexity
- Supports multiple STT/TTS providers (Deepgram, ElevenLabs, etc.)
- Manual Kapso configuration required (documented in quickstart)
- Local testing enables voice logic validation without production setup

**Integration Pattern**:
```typescript
voice: {
  enabled: true,
  voiceAgentId: process.env.KAPSO_VOICE_AGENT_ID,
  onIncomingCall: async (call) => ({ accept: true }),
  onCallEnd: async (call, transcript) => { /* save transcript */ },
  localConfig: {  // Development only
    stt: { provider: "whisper-local" },
    tts: { provider: "mlx-audio" },
    testInterface: { type: "web", port: 7860 },
  },
}
```

**Alternatives Considered**:
- Twilio Voice: More complex setup, less AI-native
- Daily.co: Good but Pipecat already integrated with Kapso
- Custom WebRTC: Massive complexity, not core value

### 6. Memory Provider Interface

**Decision**: Define abstract MemoryProvider interface with in-memory default

**Rationale**:
- In-memory for development aligns with Ollama-first principle
- Interface enables Redis/PostgreSQL/Upstash without core changes
- Conversation-scoped with tenant isolation for multi-tenant
- Checkpointing built into memory contract

**Interface Design**:
```typescript
interface MemoryProvider {
  // Conversation memory
  getConversation(id: string): Promise<Conversation | null>;
  saveConversation(conv: Conversation): Promise<void>;

  // State checkpoints
  getCheckpoint(conversationId: string): Promise<State | null>;
  saveCheckpoint(conversationId: string, state: State): Promise<void>;

  // Context window management
  getMessages(conversationId: string, limit?: number): Promise<Message[]>;

  // Cleanup
  deleteConversation(id: string): Promise<void>;
}
```

**Alternatives Considered**:
- Prisma ORM: Too heavy for in-memory, forces DB schema decisions
- Direct Redis client: Not abstract enough for provider switching

### 7. RAG Architecture

**Decision**: Core RAG interface with default implementation; fully replaceable

**Rationale**:
- RAG is core feature per clarification session
- Default implementation handles common patterns (topK, threshold, hybrid)
- Interface allows complete replacement for custom retrieval
- Vector store providers separate from RAG logic

**Interface Design**:
```typescript
interface RAGProvider {
  retrieve(query: string, options?: RetrieveOptions): Promise<RetrievalResult>;
  addDocuments(docs: Document[]): Promise<void>;
  deleteDocuments(ids: string[]): Promise<void>;
}

interface RetrieveOptions {
  topK?: number;
  scoreThreshold?: number;
  filter?: Record<string, unknown>;
  hybrid?: { enabled: boolean; alpha: number };
  rerank?: { enabled: boolean; topN: number };
}
```

### 8. Evaluation Framework

**Decision**: Separate @whatsagent/evals package with cloud LLM judges

**Rationale**:
- Constitution requires cloud judges for 80%+ human correlation
- Separate package keeps core lightweight
- CI/CD integration via exit codes
- Built-in metrics + custom metric support

**Built-in Metrics**:
- Relevance (LLM judge)
- Faithfulness (LLM judge)
- Hallucination detection (LLM judge)
- Toxicity (classifier)
- Response time (timer)
- Tool accuracy (rule-based)

### 9. Framework Adapters

**Decision**: Thin adapters wrapping core webhook handler; Web Standard as base

**Rationale**:
- Web Standard (Request/Response) works everywhere
- Framework-specific adapters are thin wrappers
- Enables Deno, Bun, CF Workers with single implementation
- Users import only needed adapter

**Adapter Pattern**:
```typescript
// Core handler (Web Standard)
export function createWebHandler(agent: Agent): {
  fetch: (req: Request) => Promise<Response>;
};

// Framework adapter (thin wrapper)
// Next.js
export function createNextHandler(agent: Agent) {
  const handler = createWebHandler(agent);
  return { GET: handler.fetch, POST: handler.fetch };
}
```

### 10. Testing Strategy

**Decision**: Bun test for unit/integration, contract tests for external APIs

**Rationale**:
- Bun test fast, TypeScript-native, native bun integration
- Contract tests mock Kapso/Pipecat responses
- Integration tests use in-memory providers
- E2E tests use simulator with Playwright

**Test Structure**:
```
tests/
├── unit/           # Pure function tests
├── integration/    # Cross-module tests (in-memory)
├── contract/       # External API mocks (Kapso, Pipecat)
└── e2e/            # Simulator tests (Playwright)
```

## Best Practices

### Conversation State Management

1. **Immutable state updates**: Use reducers, never mutate
2. **Checkpoint after each node**: Enable recovery and debugging
3. **Tenant isolation**: Prefix keys with tenant ID
4. **Context window limits**: Apply strategy before LLM call

### Error Handling

1. **Graceful degradation**: Fall back to simpler responses on failure
2. **Retry with exponential backoff**: For transient errors
3. **Checkpoint error state**: Enable manual recovery
4. **User-friendly messages**: Never expose internal errors

### Security

1. **Verify all webhooks**: Never trust unsigned requests
2. **Redact PII in logs**: Use structured logging with redaction
3. **Rate limit by tenant**: Prevent abuse in multi-tenant
4. **Validate all LLM outputs**: Guard against injection

### Performance

1. **Stream responses**: Reduce time-to-first-byte
2. **Semantic caching**: Cache similar queries
3. **Lazy provider loading**: Only initialize used providers
4. **Connection pooling**: Reuse Redis/DB connections

## Open Questions (Resolved)

| Question | Resolution |
|----------|------------|
| Default state persistence? | In-memory for dev, explicit config for prod |
| Webhook signature verification? | Automatic in library, reject invalid |
| RAG integration scope? | Core feature, extensible and replaceable |
| Monorepo tooling? | Turborepo for caching, pnpm workspaces |
| Package publishing? | npm public registry (not GitHub Packages) |

## References

- [Vercel AI SDK Documentation](https://sdk.vercel.ai/docs)
- [Kapso API Documentation](https://docs.kapso.ai)
- [Pipecat Documentation](https://docs.pipecat.ai)
- [LangGraph Concepts](https://langchain-ai.github.io/langgraph/)
- [Zod Documentation](https://zod.dev)
