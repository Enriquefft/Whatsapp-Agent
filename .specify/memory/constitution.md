<!--
  SYNC IMPACT REPORT
  ====================
  Version Change: N/A → 1.0.0 (initial ratification)

  Added Sections:
  - Core Principles (6 principles)
  - Developer Experience Standards
  - Quality & Testing Standards
  - Governance

  Removed Sections: None (initial creation)

  Templates Requiring Updates:
  - .specify/templates/plan-template.md ✅ Already has Constitution Check section
  - .specify/templates/spec-template.md ✅ Compatible (no changes needed)
  - .specify/templates/tasks-template.md ✅ Compatible (no changes needed)

  Follow-up TODOs: None
-->

# WhatsAgent Constitution

## Core Principles

### I. Ollama-First Development

Local development MUST be the default experience for text agents. No API keys or external services
are required for basic agent development and testing.

- All core features MUST work with Ollama as the LLM provider
- The local simulator MUST provide a complete development experience
- Production cloud providers (Anthropic, OpenAI, Google) are optional additions
- Development mode MUST default to in-memory state with no external dependencies

**Rationale**: Zero-cost local development removes barriers to entry and enables rapid prototyping
without API expenses. Developers validate logic locally before committing to cloud costs.

### II. Kapso-Native Integration

Kapso is the EXCLUSIVE WhatsApp connectivity provider. No direct Meta API integration is permitted.

- All WhatsApp interactions MUST route through Kapso
- Webhook signature verification MUST be automatic and enforced
- The library MUST abstract all Meta API complexity behind the Kapso client
- Multi-tenant support MUST use Kapso's phone number configuration

**Rationale**: Kapso abstraction eliminates weeks of Meta API integration work, handles compliance,
and provides production-ready infrastructure that individual developers cannot replicate.

### III. Graph-Based Orchestration

Complex conversational workflows MUST use explicit state machines with checkpointing and recovery.

- State schemas MUST be defined using Zod for runtime validation
- Graph nodes MUST be independently testable functions
- State MUST be checkpointed after each node execution
- Conversations MUST recover from checkpoints after process restart
- State reducers MUST define how updates are merged (append, replace, merge)

**Rationale**: Graph-based orchestration enables complex multi-turn conversations with reliability.
Checkpointing ensures conversations survive failures and enables debugging production issues.

### IV. Channel-Agnostic Design

The same tools and business logic MUST work across text and voice channels.

- Tools MUST NOT assume a specific channel (text or voice)
- State MUST persist and be shared across channel switches
- Channel-specific adaptations (e.g., response length) MUST be configuration-driven
- A single `conversationId` MUST identify interactions across all channels

**Rationale**: Duplicate logic across channels creates maintenance burden and inconsistent behavior.
Users expect seamless transitions between text and voice within a single conversation.

### V. Built-in Quality Evaluation

Agent quality MUST be measurable through LLM-as-Judge evaluation with CI/CD integration.

- Evaluation MUST use cloud LLM judges (not local models) for reliable correlation with human judgment
- Built-in metrics MUST include: relevance, faithfulness, hallucination, toxicity, response time
- Custom metrics MUST be definable with user-provided judge prompts
- Evaluation MUST exit with failure status when scores fall below thresholds
- Regression test datasets MUST be supported for continuous quality monitoring

**Rationale**: Quality assurance prevents production degradation. Cloud judges provide 80%+ correlation
with human judgment versus poor correlation from local models.

### VI. Extensibility Without Lock-in

Core systems MUST be extensible and replaceable by users.

- Memory providers MUST be pluggable (in-memory, Redis, PostgreSQL, Upstash, Drizzle)
- Vector stores MUST be pluggable (Pinecone, Chroma, Qdrant, pgvector)
- The RAG system MUST allow extension or complete replacement via defined interfaces
- Framework adapters MUST be provided for major web frameworks (Next.js, Hono, Express, etc.)
- Guardrails, handoff, and observability MUST be configurable or replaceable

**Rationale**: No single infrastructure choice fits all deployments. Users must adapt the library
to their existing stack without forking or fighting opinionated defaults.

## Developer Experience Standards

The library MUST prioritize developer experience with these measurable targets:

- Time to first local message: < 5 minutes from installation
- Time to production deployment: < 4 hours for new developers
- Local test suite (100 tests): < 30 seconds execution
- 100% public API documentation with runnable examples
- Clear error messages that direct users to solutions

Development commands MUST be minimal:
- `npx whatsagent dev` - Start local development with simulator
- `npx whatsagent dev --voice` - Include voice testing interface
- Single configuration object for agent definition

## Quality & Testing Standards

All contributions MUST meet these quality gates:

- New features MUST include tests that fail before implementation (TDD)
- Integration tests MUST cover cross-component interactions
- Contract tests MUST verify external API integrations (Kapso, Pipecat)
- Performance tests MUST validate latency targets:
  - Text response (Ollama): < 2s P95
  - Text response (Cloud): < 5s P95
  - Voice latency: < 500ms P95
  - Webhook acknowledgment: < 500ms P99
  - Checkpoint save: < 50ms P99

Security requirements:
- Webhook signatures MUST be verified automatically
- PII detection and redaction MUST be available
- Sensitive fields MUST be redacted from logs
- Prompt injection detection MUST be available

## Governance

This constitution supersedes all other development practices for the WhatsAgent project.

**Amendment Process**:
1. Proposed changes MUST be documented with rationale
2. Changes MUST demonstrate alignment with core value propositions
3. Breaking changes to principles require MAJOR version bump
4. New principles or material expansions require MINOR version bump
5. Clarifications and wording fixes require PATCH version bump

**Compliance**:
- All PRs MUST verify compliance with applicable principles
- Constitution violations MUST be justified in the Complexity Tracking section of implementation plans
- Runtime guidance documents MUST not contradict constitution principles

**Version**: 1.0.0 | **Ratified**: 2026-01-15 | **Last Amended**: 2026-01-15
