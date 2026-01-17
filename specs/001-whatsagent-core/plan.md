# Implementation Plan: WhatsAgent Core Library

**Branch**: `001-whatsagent-core` | **Date**: 2026-01-15 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-whatsagent-core/spec.md`

## Summary

WhatsAgent is a TypeScript library for deploying production-grade AI agents on WhatsApp. The core value proposition is Ollama-first local development (zero API costs), with Kapso as the exclusive WhatsApp connectivity provider. The library provides graph-based conversation orchestration with checkpointing, voice integration via Pipecat Cloud, built-in LLM-as-Judge evaluation, and extensive extensibility through pluggable providers for memory, vector stores, and framework adapters.

## Technical Context

**Language/Version**: TypeScript 5.x with strict mode, targeting ES2022+
**Primary Dependencies**:
- Vercel AI SDK (LLM provider abstraction)
- Zod (schema validation)
- ollama-ai-provider (local development)
- @ai-sdk/anthropic, @ai-sdk/openai, @ai-sdk/google (production LLMs)
- Hono (lightweight HTTP for adapters)

**Storage**:
- Development: In-memory (default)
- Production: Redis, PostgreSQL, Upstash (pluggable via provider interface)
- Vector stores: Pinecone, Chroma, Qdrant, pgvector (pluggable)

**Testing**: Bun test (unit/integration), Playwright (E2E simulator testing)

**Target Platform**: Node.js 20+, Bun 1.0+, Deno, Cloudflare Workers (via Web Standard adapters)

**Project Type**: Monorepo with core package + optional provider packages

**Performance Goals**:
- 1000 msg/s per instance
- Text response < 5s P95 (cloud), < 2s P95 (Ollama)
- Voice latency < 500ms P95
- Webhook ack < 500ms P99
- Checkpoint save < 50ms P99

**Constraints**:
- Zero external dependencies for local dev (Ollama only)
- Must work offline when using Ollama
- Production requires explicit provider configuration (no silent fallbacks)

**Scale/Scope**:
- Target: 10,000+ deployments
- Multi-tenant: 10+ tenants per instance
- Conversation history: 90 days retention

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Evidence |
|-----------|--------|----------|
| I. Ollama-First Development | ✅ PASS | FR-002, FR-008: Ollama default, offline operation required |
| II. Kapso-Native Integration | ✅ PASS | FR-010, FR-011a: Kapso exclusive, auto signature verification |
| III. Graph-Based Orchestration | ✅ PASS | FR-015-020: State machines, checkpointing, reducers, recovery |
| IV. Channel-Agnostic Design | ✅ PASS | FR-023, FR-025: Shared context, channel-specific prompts only |
| V. Built-in Quality Evaluation | ✅ PASS | FR-037-041: Cloud LLM judges, metrics, CI/CD exit codes |
| VI. Extensibility Without Lock-in | ✅ PASS | FR-026, FR-028b, FR-028g: Pluggable providers, replaceable RAG |

**DX Standards Check**:
- ✅ Time to first message < 5 minutes (SC-001)
- ✅ Production deployment < 4 hours (SC-008)
- ✅ Test suite < 30 seconds (SC-009)
- ✅ 100% API documentation (SC-011)

**Quality Standards Check**:
- ✅ TDD required (project standard)
- ✅ Contract tests for Kapso/Pipecat
- ✅ Performance targets defined in SC-002 through SC-007

**Security Standards Check**:
- ✅ Webhook signature verification (FR-011a)
- ✅ PII detection/redaction (FR-030)
- ✅ Log redaction (FR-047)
- ✅ Prompt injection detection (FR-031)

## Project Structure

### Documentation (this feature)

```text
specs/001-whatsagent-core/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
│   ├── agent-config.ts  # Configuration schema
│   ├── kapso-webhook.ts # Webhook event types
│   ├── memory.ts        # Memory provider interface
│   ├── vector-store.ts  # Vector store interface
│   └── evaluation.ts    # Evaluation API types
└── tasks.md             # Phase 2 output (/speckit.tasks)
```

### Source Code (repository root)

```text
packages/
├── core/                          # whatsagent (main package)
│   ├── src/
│   │   ├── agent/                 # createWhatsAppAgent, agent lifecycle
│   │   ├── orchestration/         # Graph executor, nodes, edges, state
│   │   ├── kapso/                 # Kapso client, webhook handling
│   │   ├── voice/                 # Pipecat integration, voice handlers
│   │   ├── llm/                   # LLM provider abstraction
│   │   ├── tools/                 # Tool registry, defineTool
│   │   ├── memory/                # Memory interface, in-memory provider
│   │   ├── rag/                   # RAG interface, default implementation
│   │   ├── guardrails/            # Input/output validation
│   │   ├── handoff/               # Human handoff logic
│   │   ├── flows/                 # Conversation flow builder
│   │   ├── observability/         # Logging, tracing, metrics
│   │   ├── costs/                 # Budget tracking, fallback
│   │   └── simulator/             # CLI and web simulator
│   └── tests/
│       ├── unit/
│       ├── integration/
│       └── contract/
│
├── adapters/                      # Framework adapters
│   ├── nextjs/                    # @whatsagent/nextjs
│   ├── hono/                      # @whatsagent/hono
│   ├── express/                   # @whatsagent/express
│   ├── fastify/                   # @whatsagent/fastify
│   ├── elysia/                    # @whatsagent/elysia
│   └── web/                       # @whatsagent/web (Deno, Bun, CF Workers)
│
├── memory/                        # Memory providers
│   ├── redis/                     # @whatsagent/memory-redis
│   ├── postgres/                  # @whatsagent/memory-postgres
│   ├── upstash/                   # @whatsagent/memory-upstash
│   └── drizzle/                   # @whatsagent/memory-drizzle
│
├── vector/                        # Vector store providers
│   ├── pinecone/                  # @whatsagent/vector-pinecone
│   ├── chroma/                    # @whatsagent/vector-chroma
│   ├── qdrant/                    # @whatsagent/vector-qdrant
│   └── pgvector/                  # @whatsagent/vector-pgvector
│
├── handoff/                       # Handoff providers
│   ├── zendesk/                   # @whatsagent/handoff-zendesk
│   ├── intercom/                  # @whatsagent/handoff-intercom
│   └── freshdesk/                 # @whatsagent/handoff-freshdesk
│
├── evals/                         # @whatsagent/evals
│   └── src/
│       ├── evaluator/
│       ├── metrics/
│       └── simulation/
│
└── cli/                           # whatsagent CLI
    └── src/
        ├── commands/
        │   ├── dev.ts
        │   ├── init.ts
        │   └── eval.ts
        └── index.ts

examples/                          # Example implementations
├── local-dev/
├── nextjs-basic/
├── nextjs-voice/
└── multi-tenant/
```

**Structure Decision**: Monorepo using packages/ directory. Core functionality in `packages/core/`, with optional provider packages separated for tree-shaking and independent versioning. CLI in `packages/cli/`. This mirrors the PRD package structure and enables:
- Independent versioning of providers
- Tree-shaking (users only bundle what they import)
- Clear separation between core and optional integrations

## Complexity Tracking

> No constitution violations requiring justification.

All design decisions align with the 6 core principles:
- Monorepo structure enables extensibility (Principle VI)
- Provider packages are optional (Principle I - no forced dependencies)
- Single core package contains Kapso client (Principle II)
- Graph orchestration is built into core (Principle III)
- Channel abstraction in agent/ module (Principle IV)
- Evals package separate but integrated (Principle V)

## Phase 0: Research & Technical Decisions

**Status**: ✅ COMPLETED

All technical decisions documented in [research.md](./research.md):

| Decision Area | Choice | Rationale |
|---------------|--------|-----------|
| LLM Abstraction | Vercel AI SDK | TypeScript-first, multi-provider, streaming support |
| Schema Validation | Zod | Runtime validation, TypeScript inference, Vercel AI SDK integration |
| Graph Pattern | LangGraph-inspired custom | Proven patterns, TypeScript-native, optimized for WhatsApp |
| Kapso Integration | Typed wrapper + auto-verify | Safety, security, mock testing |
| Voice Integration | Pipecat Cloud + local testing | WebRTC abstraction, dev/prod parity |
| Memory Interface | Abstract provider pattern | Pluggable, in-memory default, tenant isolation |
| RAG Architecture | Core interface + replaceable | Default implementation, full extensibility |
| Evaluation | Separate package, cloud judges | 80%+ human correlation, CI/CD ready |
| Framework Adapters | Web Standard base + wrappers | Universal compatibility, thin abstractions |
| Testing Strategy | Bun test + contract tests | Fast, TypeScript-native, external API mocks |

**Key Insights**:
- Vercel AI SDK enables unified LLM interface across Ollama/Anthropic/OpenAI/Google
- Custom graph implementation avoids Python dependencies and enables WhatsApp-specific optimizations
- Abstract interfaces for all providers enable Constitution Principle VI (Extensibility)
- Cloud LLM judges are non-negotiable for reliable evaluation (Constitution Principle V)

## Phase 1: Design & Contracts

**Status**: ✅ COMPLETED

### Data Model

Complete entity definitions in [data-model.md](./data-model.md):

**Core Entities** (12 total):
- Agent, Conversation, Message, State (ConversationState)
- Checkpoint, Node, Edge, Tool
- Tenant, Evaluation, Document, RetrievalResult

**Key Relationships**:
- Agent → Tools (one-to-many)
- Conversation → Messages (one-to-many)
- Conversation → Checkpoints (one-to-many)
- State → Documents (RAG results, many-to-many)
- Tenant → Conversations (one-to-many, isolated)

**Validation Rules**:
- Zod schemas enforce runtime validation
- State machine node existence verified at runtime
- Tenant data isolation at memory provider level
- Message content OR media required (union type)

### API Contracts

Complete TypeScript contracts in [contracts/](./contracts/):

1. **agent-config.ts** (388 lines)
   - `AgentConfigSchema`: Complete Zod validation
   - `createWhatsAppAgent`: Factory function signature
   - All configuration sub-schemas (Kapso, Voice, Memory, RAG, etc.)
   - Framework handler interfaces

2. **kapso-webhook.ts** (522 lines)
   - Complete webhook event types (12 message types)
   - Signature verification interface
   - Parsed event types for agent processing
   - Status update and call event schemas

3. **memory.ts** (412 lines)
   - `MemoryProvider` interface (16 methods)
   - Conversation/Message/State/Checkpoint schemas
   - State reducers pattern
   - In-memory provider factory

4. **vector-store.ts** (284 lines)
   - `VectorStoreProvider` interface
   - `RAGProvider` interface (high-level)
   - `CustomRAGProvider` interface (extensibility)
   - Document/Retrieval schemas

5. **evaluation.ts** (438 lines)
   - `Evaluator` interface
   - Metric definitions (6 built-in + custom)
   - Dataset/TestCase schemas
   - Simulation testing interfaces

**Contract Validation**: All interfaces use Zod for runtime type safety

### Quickstart Guide

Developer onboarding in [quickstart.md](./quickstart.md):

**Sections**:
1. 5-minute local setup (Ollama + CLI)
2. Adding tools
3. Web simulator
4. Production deployment (Kapso)
5. Framework integrations (5 examples)
6. Graph orchestration
7. Voice integration
8. RAG integration
9. Evaluation & testing
10. Multi-tenant support
11. Common patterns (guardrails, handoff, costs)

**Target**: < 5 minutes to first local message (SC-001)

## Phase 2: Implementation Tasks

**Status**: ⏳ PENDING

Tasks will be generated using `/speckit.tasks` command based on:
- User stories from [spec.md](./spec.md) (6 stories, priorities P1-P6)
- Technical design from this plan
- Data model entities
- API contracts

**Expected Output**: [tasks.md](./tasks.md) with:
- Setup phase (project initialization)
- Foundational phase (blocking infrastructure)
- User story phases (P1 → P6, independently implementable)
- Polish phase (cross-cutting concerns)

**Implementation Order**: P1 (Local Dev) → P2 (Kapso) → P3 (Graph) → P4 (Voice) → P5 (Eval) → P6 (Multi-tenant)

---

## Next Steps

1. **Review this plan** for completeness and accuracy
2. **Run** `/speckit.tasks` to generate implementation tasks
3. **Begin implementation** starting with P1 (Local Text Agent Development)

**Estimated Effort**:
- P1 (Local Dev + Simulator): 2-3 weeks
- P2 (Kapso Integration): 1-2 weeks
- P3 (Graph Orchestration): 2-3 weeks
- P4 (Voice Integration): 2 weeks
- P5 (Evaluation Framework): 2 weeks
- P6 (Multi-Tenant): 1 week

**Total**: ~10-13 weeks for complete implementation (all 6 user stories)
