# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

WhatsAgent is a TypeScript monorepo for building enterprise-grade AI agents on WhatsApp. It uses Turborepo for monorepo management with Bun as the primary runtime.

## Core Principles

1. **Ollama-First Development** - Local dev works without API keys using Ollama
2. **Kapso-Native** - Kapso is the exclusive WhatsApp provider (no direct Meta API)
3. **Graph-Based Orchestration** - State machines with checkpointing for complex flows
4. **Channel-Agnostic** - Same tools work across text and voice
5. **Extensibility** - Pluggable providers for memory, vector stores, and frameworks
6. **Typesafety** - We use ts strict, we should NEVER use 'Any' type and we should never use 'as' type casting ('as const' is correct & desired). Our types must be as refined & trimmed down as possible at every point.
7. **Robust Fixes** - No temporary 'bandaid' fixes are allowed, only robust ones which fix the underlying issues & prevent future ones, any kind of rework or breaking changes is allowed.
7. **enterprise-grade** - Every choice made must keep in mind that this is enterprise-grade software

## Commands

```bash
# Install dependencies
bun install

# Build all packages
bun run build

# Run tests (uses Bun's test runner)
bun run test
bun run test:unit          # Unit tests only
bun run test:integration   # Integration tests only

# Lint and format (uses Biome)
bun run lint               # Check for issues
bun run lint:fix           # Auto-fix issues
bun run format             # Format code

# Type checking
bun run typecheck

# Run a single test file
bun test packages/core/tests/unit/kapso-window-tracker.test.ts
```

## Architecture

### Monorepo Structure

```
packages/
├── core/           # Main package: whatsagent
├── adapters/       # Framework adapters (Next.js, Hono, Express, Fastify, Elysia)
├── memory/         # Memory providers (Redis, PostgreSQL, Upstash, Drizzle)
├── vector/         # Vector stores (Pinecone, Chroma, Qdrant, pgvector)
├── handoff/        # Human handoff (Zendesk, Intercom, Freshdesk)
├── evals/          # @whatsagent/evals evaluation framework
└── cli/            # CLI tool
```

### Core Package Architecture (`packages/core/src/`)

- **agent/** - Agent factory, lifecycle, message handlers, graph integration
- **orchestration/** - Graph-based workflow engine with nodes, edges, checkpointing, and state management
- **flows/** - FlowBuilder DSL for defining conversation workflows
- **kapso/** - WhatsApp integration via Kapso (webhook handler, API client, message parsing)
- **simulator/** - Local development simulators (CLI REPL and web UI)
- **memory/** - Memory provider interface and in-memory implementation
- **llm/** - LLM provider factory (Ollama, Anthropic, OpenAI, Google)
- **tools/** - Tool registry, executor, and context management
- **types/** - Core type definitions (Agent, Message, Conversation, State, Checkpoint, Tool)

### Key Patterns

**Agent Creation**: Use `createWhatsAppAgent()` with config object. Supports simple mode (direct LLM calls) and graph mode (stateful workflows).

**Graph Mode**: Use `createGraphConfig()` and `createFlow()` for multi-step workflows with checkpointing:
```typescript
const flow = createFlow('name')
  .start('nodeA')
  .node('nodeA', nodeFn)
  .edge('nodeA', 'nodeB')
  .end('nodeB')
  .build();
```

**Tools**: Define with `defineTool()` using Zod schemas for parameters.

**Parameter Provenance System**: Prevents LLMs from hallucinating tool parameters by requiring explicit user input. Use `requireUserInput()` to mark parameters that must come from the user:
```typescript
const lookupOrder = defineTool({
  name: "lookup_order",
  parameters: z.object({
    orderId: requireUserInput(z.string(), {
      clarificationPrompt: "What's your order ID?",
      extractionPatterns: [/ORD-\d+/i],
    }).describe("Order ID to look up"),
  }),
  execute: async ({ orderId }) => { /* ... */ },
});
```
This automatically validates parameters, extracts from conversation history, and asks users for clarification when needed.

**Kapso Integration**: Use `createKapsoIntegration()` for production WhatsApp connectivity.

## Testing

Tests are organized by type:
- `tests/unit/` - Unit tests for isolated modules
- `tests/integration/` - Cross-component integration tests
- `tests/contract/` - External API contract tests (Kapso, LLM providers)
- `tests/e2e/` - End-to-end workflow tests (uses Playwright for web UI)

## TypeScript Configuration

Strict TypeScript is enforced with all strict flags enabled including `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`. The codebase uses ESM modules with `"type": "module"`.
