# Implementation Plan: WhatsApp Agent Platform

**Created**: 2026-01-12
**Version**: 1.0
**Estimated Duration**: 8 Weeks

## Overview

This plan outlines the development of the WhatsApp Agent Platform, a multi-tenant system for deploying intelligent agents. The approach follows a "Local-First" strategy, prioritizing a robust developer experience (DX) with offline tooling (Ollama, Simulator) before moving to production integrations (Kapso, Pipecat). The core architecture relies on a graph-based conversation engine with strict type safety and persistent state management.

## Milestones

### Milestone 1: Foundation & Local Development (Week 1-2)

**Goal**: Enable developers to bootstrap a project, define basic agents, and test them locally without external dependencies.

**Deliverables**:
- CLI tool (`create-whatsagent`) for project scaffolding
- Local Simulator web interface for testing
- Ollama integration for local inference
- Basic "Hello World" agent implementation

**Success Criteria**:
- [ ] `bunx create-whatsagent` generates a working project in < 30s
- [ ] Simulator supports text chat with the local agent
- [ ] Agent responds using local Ollama instance
- [ ] No external API keys required for this phase

**Tasks**: T001-T005

---

### Milestone 2: Core Conversation Engine (Week 3-4)

**Goal**: Implement the robust, graph-based orchestration engine with state management and tool execution.

**Deliverables**:
- Graph Orchestrator (State Machine)
- Type-safe Tool Registry (Zod)
- Conversation Memory Manager
- Checkpointing System

**Success Criteria**:
- [ ] Complex flows (branching, loops) execute correctly
- [ ] Tools validate inputs/outputs via Zod schemas
- [ ] Conversation state persists across server restarts
- [ ] Execution recovers from failure using checkpoints

**Tasks**: T006-T010

---

### Milestone 3: Production Readiness & Quality (Week 5-6)

**Goal**: Prepare for deployment with Kapso integration, multi-tenancy, and automated quality assurance.

**Deliverables**:
- Kapso Webhook Handler (WhatsApp Gateway)
- Multi-tenant Context Resolver
- Redis/PostgreSQL Memory Adapters
- LLM-as-Judge Evaluation Framework

**Success Criteria**:
- [ ] Webhooks processed within 500ms (P99)
- [ ] Single deployment handles multiple tenants via configuration
- [ ] Quality evaluator produces relevance/faithfulness scores
- [ ] Media messages handled correctly

**Tasks**: T011-T015

---

### Milestone 4: Advanced Features (Week 7-8)

**Goal**: Add voice capabilities and operational controls.

**Deliverables**:
- Voice Gateway (Pipecat Integration)
- Cost Monitoring & Budgeting Service
- Human Handoff Logic

**Success Criteria**:
- [ ] Voice calls routed and transcribed successfully
- [ ] Voice latency < 500ms
- [ ] Cost limits enforced per tenant
- [ ] Seamless handoff to human agents

**Tasks**: T016-T019

---

## Task Summary

### Milestone 1

- [X] T001 [M1] Implement CLI Project Scaffolding - depends: none - complexity: medium [P]
- [ ] T002 [M1] Implement Local LLM Client (Ollama) - depends: T001 - complexity: medium
- [ ] T003 [M1] Build Local Web Simulator - depends: T001 - complexity: medium [P]
- [ ] T004 [M1] Create Basic Agent Loop - depends: T002 - complexity: medium
- [ ] T005 [M1] Setup Dev Environment Config - depends: none - complexity: low [P]

### Milestone 2

- [ ] T006 [M2] Implement Tool Registry with Zod - depends: T001 - complexity: medium [P]
- [ ] T007 [M2] Build Graph Orchestration Engine - depends: T004 - complexity: high
- [ ] T008 [M2] Implement Memory Manager Interface - depends: T004 - complexity: medium
- [ ] T009 [M2] Implement State Checkpointing - depends: T007, T008 - complexity: high
- [ ] T010 [M2] Add Core Logic Unit Tests - depends: T007 - complexity: medium

### Milestone 3

- [ ] T011 [M3] Implement Kapso Webhook Gateway - depends: T004 - complexity: high
- [ ] T012 [M3] Implement Multi-tenant Context Resolver - depends: T011 - complexity: medium
- [ ] T013 [M3] Create Redis/PG Memory Adapters - depends: T008 - complexity: medium [P]
- [ ] T014 [M3] Build LLM-as-Judge Evaluator - depends: T002 - complexity: high [P]
- [ ] T015 [M3] Implement Media Message Handling - depends: T011 - complexity: medium

### Milestone 4

- [ ] T016 [M4] Implement Voice Gateway (Pipecat) - depends: T011 - complexity: high
- [ ] T017 [M4] Create Cost Monitoring Service - depends: T002 - complexity: medium [P]
- [ ] T018 [M4] Implement Human Handoff Logic - depends: T007 - complexity: medium
- [ ] T019 [M4] Conduct End-to-End Performance Tests - depends: T016 - complexity: high

---

## Detailed Task Specifications

### Phase 1: Setup & Foundation

#### T001 - Implement CLI Project Scaffolding

**Description**: Create the `create` command in CLI to generate project structure (package.json, tsconfig, etc.).

**Milestone**: M1
**Dependencies**: None
**Acceptance Criteria**:
- [ ] `create` command generates full folder structure
- [ ] Generates valid `package.json` with SDK dependencies
- [ ] Generates `tsconfig.json` with strict mode
- [ ] Creates a sample `src/agent.ts`

**Files**: `src/cli/commands/create.ts`, `src/cli/templates/**/*`
**Complexity**: Medium
**Parallel**: Yes

#### T002 - Implement Local LLM Client (Ollama)

**Description**: Create the LLM abstraction layer with Ollama as the first provider.

**Milestone**: M1
**Dependencies**: T001
**Acceptance Criteria**:
- [ ] Connects to default Ollama port 11434
- [ ] Supports streaming responses
- [ ] Handles connection errors gracefully
- [ ] Allows model selection via config

**Files**: `src/lib/llm/index.ts`, `src/lib/llm/providers/ollama.ts`
**Complexity**: Medium
**Parallel**: No

#### T003 - Build Local Web Simulator

**Description**: Create a React/Next.js based web UI that mimics WhatsApp for local testing.

**Milestone**: M1
**Dependencies**: T001
**Acceptance Criteria**:
- [ ] Chat interface with send/receive capability
- [ ] Displays agent status (typing, online)
- [ ] Supports basic text messages
- [ ] Websocket connection to local dev server

**Files**: `src/simulator/**/*`
**Complexity**: Medium
**Parallel**: Yes

#### T004 - Create Basic Agent Loop

**Description**: Implement the minimal "Request -> Context -> LLM -> Response" loop.

**Milestone**: M1
**Dependencies**: T002
**Acceptance Criteria**:
- [ ] Receives text input
- [ ] Maintains basic in-memory history
- [ ] Generates response using T002
- [ ] Returns response to caller

**Files**: `src/core/agent.ts`, `src/core/loop.ts`
**Complexity**: Medium
**Parallel**: No

#### T005 - Setup Dev Environment Config

**Description**: Setup `biome.json`, `jest.config.js`, and git hooks.

**Milestone**: M1
**Dependencies**: None
**Acceptance Criteria**:
- [ ] Biome linting/formatting rules configured
- [ ] Jest configured for TS
- [ ] Pre-commit hooks active

**Files**: `biome.json`, `package.json`
**Complexity**: Low
**Parallel**: Yes

---

### Phase 2: Core Conversation Engine

#### T006 - Implement Tool Registry with Zod

**Description**: Create a registry that accepts Zod schemas for tools and handles validation.

**Milestone**: M2
**Dependencies**: T001
**Acceptance Criteria**:
- [ ] `defineTool` helper validates inputs against schema
- [ ] Runtime validation throws clear errors
- [ ] Tools can be registered globally or per-agent

**Files**: `src/tools/registry.ts`, `src/tools/definition.ts`
**Complexity**: Medium
**Parallel**: Yes

#### T007 - Build Graph Orchestration Engine

**Description**: Implement the Directed Acyclic Graph (DAG) engine for conversation flows.

**Milestone**: M2
**Dependencies**: T004
**Acceptance Criteria**:
- [ ] Support Node and Edge definitions
- [ ] Conditional edge traversal based on state
- [ ] State injection into nodes
- [ ] Cycle detection (configurable limit)

**Files**: `src/core/graph/engine.ts`, `src/core/graph/types.ts`
**Complexity**: High
**Parallel**: No

#### T008 - Implement Memory Manager Interface

**Description**: Define the abstract memory interface and an in-memory implementation.

**Milestone**: M2
**Dependencies**: T004
**Acceptance Criteria**:
- [ ] `ConversationMemory` interface defined
- [ ] `addMessage`, `getHistory`, `clear` methods
- [ ] In-memory adapter for local dev

**Files**: `src/memory/interface.ts`, `src/memory/adapters/memory.ts`
**Complexity**: Medium
**Parallel**: No

#### T009 - Implement State Checkpointing

**Description**: Mechanism to snapshot graph state after transitions.

**Milestone**: M2
**Dependencies**: T007, T008
**Acceptance Criteria**:
- [ ] Save full state tree to storage
- [ ] Resume execution from last checkpoint ID
- [ ] Automatic saving on node completion

**Files**: `src/core/graph/checkpoint.ts`
**Complexity**: High
**Parallel**: No

---

### Phase 3: Production Readiness

#### T011 - Implement Kapso Webhook Gateway

**Description**: Build the HTTP handler for Kapso (WhatsApp) webhooks.

**Milestone**: M3
**Dependencies**: T004
**Acceptance Criteria**:
- [ ] Verifies HMAC signatures
- [ ] Parses different message types (Text, Image)
- [ ] Responds 200 OK < 500ms
- [ ] Normalizes payload to internal format

**Files**: `src/core/gateways/whatsapp.ts`, `src/lib/kapso.ts`
**Complexity**: High
**Parallel**: No

#### T012 - Implement Multi-tenant Context Resolver

**Description**: Logic to identify tenant based on `phone_number_id`.

**Milestone**: M3
**Dependencies**: T011
**Acceptance Criteria**:
- [ ] Extracts ID from webhook metadata
- [ ] Loads correct tenant config/tools
- [ ] Isolates memory storage by tenant namespace

**Files**: `src/core/tenant/resolver.ts`
**Complexity**: Medium
**Parallel**: No

#### T013 - Create Redis/PG Memory Adapters

**Description**: Persistent storage implementations for production.

**Milestone**: M3
**Dependencies**: T008
**Acceptance Criteria**:
- [ ] Redis adapter implementation
- [ ] Connection pooling and error handling
- [ ] Data serialization/deserialization

**Files**: `src/memory/adapters/redis.ts`, `src/memory/adapters/postgres.ts`
**Complexity**: Medium
**Parallel**: Yes

---

### Phase 4: Advanced Features

#### T016 - Implement Voice Gateway (Pipecat)

**Description**: Integration with Pipecat for handling voice streams.

**Milestone**: M4
**Dependencies**: T011
**Acceptance Criteria**:
- [ ] Connects to Pipecat WebSocket/REST API
- [ ] Handles STT (Speech-to-Text) events
- [ ] Sends TTS (Text-to-Speech) responses
- [ ] Syncs context with text channel

**Files**: `src/core/gateways/voice.ts`
**Complexity**: High
**Parallel**: No

## Execution Strategy

### Test-First Approach
- **Unit Tests**: Required for T006 (Tools), T007 (Graph), T011 (Gateway logic).
- **Integration Tests**: Required for T013 (DB Adapters), T016 (Voice).

### Risk Mitigation
- **Risk**: Ollama not installed on dev machine.
    - *Mitigation*: CLI checks for binary, offers install link.
- **Risk**: Graph complexity leads to loops.
    - *Mitigation*: Hard loop limit (default 100) in engine.
- **Risk**: WhatsApp API latency.
    - *Mitigation*: Async queue for processing, immediate 200 OK ack.

## Quality Gates

### Gate 1: After M1
- [ ] `bun start` launches simulator and agent responds to "Hello".
- [ ] Code coverage > 60%

### Gate 2: After M2
- [ ] Complex graph flow (3+ nodes, 1 branch) passes automated test.
- [ ] Memory persists across restart.

### Gate 3: After M3
- [ ] Webhook p99 latency < 500ms.
- [ ] Tenant isolation verified (Tenant A cannot see Tenant B data).

## Resource Allocation
- **Developer 1**: Core Engine (Graph, Memory)
- **Developer 2**: Integrations (CLI, Kapso, Pipecat)
- **AI Agent**: Unit test generation, Boilerplate code (Adapters)
