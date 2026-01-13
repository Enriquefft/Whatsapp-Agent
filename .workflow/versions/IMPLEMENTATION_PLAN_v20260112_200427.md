# Implementation Plan: WhatsApp Agent Platform

**Created**: 2025-01-12
**Version**: 1.0
**Estimated Duration**: 8 weeks

## Overview

Build a multi-tenant WhatsApp conversational AI platform with local-first development, supporting text/voice conversations, human handoff, cost monitoring, and automated quality assurance. Implementation follows test-first approach with parallel execution opportunities.

## Milestones

### Milestone 1: Foundation & Local Development (Week 1-2)

**Goal**: Establish development environment, core architecture, and local testing capabilities

**Deliverables**:
- CLI tool for project initialization
- Local development server with WhatsApp simulator
- Base architecture with dependency injection
- Ollama integration for local LLM inference
- TypeScript configuration and tooling

**Success Criteria**:
- [ ] Developers can bootstrap new project in < 5 minutes
- [ ] Local WhatsApp simulator works without external APIs
- [ ] Ollama integration provides LLM responses locally
- [ ] TypeScript compilation and linting configured

**Tasks**: T001-T015

---

### Milestone 2: Conversation Engine (Week 3-4)

**Goal**: Implement core conversation logic with tools, memory, and state management

**Deliverables**:
- Graph-based conversation orchestration
- Tool definition system with Zod validation
- Persistent memory with checkpointing
- State management with recovery
- Base agent implementation

**Success Criteria**:
- [ ] Tool system validates inputs/outputs with Zod schemas
- [ ] Conversations maintain context across turns
- [ ] State persists and recovers from failures
- [ ] Memory system stores and retrieves information

**Tasks**: T016-T030

---

### Milestone 3: Multi-tenancy & Production (Week 5-6)

**Goal**: Add tenant isolation and production deployment capabilities

**Deliverables**:
- Multi-tenant architecture with isolation
- Kapso integration for WhatsApp
- Deployment configuration
- Environment-specific settings
- Tenant configuration system

**Success Criteria**:
- [ ] Single deployment serves multiple tenants
- [ ] Complete tenant data isolation
- [ ] Kapso webhook integration works
- [ ] Production deployment successful

**Tasks**: T031-T045

---

### Milestone 4: Advanced Features & Quality (Week 7-8)

**Goal**: Implement voice, handoff, monitoring, and quality assurance

**Deliverables**:
- Voice call support via Pipecat Cloud
- Human handoff system
- Cost monitoring and controls
- Quality evaluation framework
- Complete documentation

**Success Criteria**:
- [ ] Voice calls route to Pipecat Cloud
- [ ] Human handoff triggers work correctly
- [ ] Cost tracking accurate to within 5%
- [ ] Quality tests integrated with CI/CD

**Tasks**: T046-T060

## Task Summary

**IMPORTANT**: This checklist format is required for the build system to parse and execute tasks.

### Milestone 1

- [ ] T001 [M1] Setup project structure and build configuration (depends: none)
- [ ] T002 [M1] Create CLI tool with create command (depends: T001) [P]
- [ ] T003 [M1] Implement WhatsApp simulator for local development (depends: T001) [P]
- [ ] T004 [M1] Write CLI tests for project initialization (depends: T002)
- [ ] T005 [M1] Write WhatsApp simulator tests (depends: T003)
- [ ] T006 [M1] Configure TypeScript and development tooling (depends: T001)
- [ ] T007 [M1] Setup dependency injection container (depends: T006)
- [ ] T008 [M1] Integrate Ollama for local LLM inference (depends: T007)
- [ ] T009 [M1] Write Ollama integration tests (depends: T008)
- [ ] T010 [M1] Create base configuration system (depends: T007) [P]
- [ ] T011 [M1] Implement logging infrastructure (depends: T007) [P]
- [ ] T012 [M1] Setup error handling framework (depends: T007) [P]
- [ ] T013 [M1] Create example agent configurations (depends: T008)
- [ ] T014 [M1] Write integration tests for local setup (depends: T013)
- [ ] T015 [M1] Create developer documentation (depends: T014)

### Milestone 2

- [ ] T016 [M2] Define core conversation interfaces (depends: T007)
- [ ] T017 [M2] Implement graph-based conversation orchestration (depends: T016)
- [ ] T018 [M2] Create tool definition system with Zod schemas (depends: T016) [P]
- [ ] T019 [M2] Write tool system unit tests (depends: T018)
- [ ] T020 [M2] Implement conversation state management (depends: T017)
- [ ] T021 [M2] Create persistent memory system (depends: T020)
- [ ] T022 [M2] Implement automatic checkpointing (depends: T021)
- [ ] T023 [M2] Write state management tests (depends: T020)
- [ ] T024 [M2] Write memory system tests (depends: T021)
- [ ] T025 [M2] Write checkpointing tests (depends: T022)
- [ ] T026 [M2] Create base agent class with tool execution (depends: T018, T020)
- [ ] T027 [M2] Implement conversation context management (depends: T021) [P]
- [ ] T028 [M2] Create built-in tool library (depends: T018) [P]
- [ ] T029 [M2] Write agent integration tests (depends: T026, T027, T028)
- [ ] T030 [M2] Create conversation examples and documentation (depends: T029)

### Milestone 3

- [ ] T031 [M3] Design multi-tenant data architecture (depends: T016)
- [ ] T032 [M3] Implement tenant identification from webhooks (depends: T031)
- [ ] T033 [M3] Create tenant isolation middleware (depends: T032)
- [ ] T034 [M3] Write tenant isolation tests (depends: T033)
- [ ] T035 [M3] Implement per-tenant configuration system (depends: T033) [P]
- [ ] T036 [M3] Create tenant management API (depends: T033) [P]
- [ ] T037 [M3] Integrate Kapso for WhatsApp messaging (depends: T026)
- [ ] T038 [M3] Implement webhook handling for Kapso (depends: T037)
- [ ] T039 [M3] Write Kapso integration tests (depends: T038)
- [ ] T040 [M3] Create deployment configuration for multiple frameworks (depends: T037)
- [ ] T041 [M3] Implement environment-specific settings (depends: T040) [P]
- [ ] T042 [M3] Setup production logging and monitoring (depends: T041) [P]
- [ ] T043 [M3] Write deployment tests (depends: T040)
- [ ] T044 [M3] Create production deployment guide (depends: T043)
- [ ] T045 [M3] Perform end-to-end multi-tenant testing (depends: T044)

### Milestone 4

- [ ] T046 [M4] Integrate Pipecat Cloud for voice calls (depends: T037)
- [ ] T047 [M4] Implement voice-text context preservation (depends: T046)
- [ ] T048 [M4] Write voice integration tests (depends: T047)
- [ ] T049 [M4] Implement human handoff trigger system (depends: T026) [P]
- [ ] T050 [M4] Create handoff routing logic (depends: T049)
- [ ] T051 [M4] Write handoff system tests (depends: T050)
- [ ] T052 [M4] Implement token usage tracking (depends: T026) [P]
- [ ] T053 [M4] Create cost calculation engine (depends: T052)
- [ ] T054 [M4] Implement budget enforcement (depends: T053)
- [ ] T055 [M4] Create cost monitoring dashboard (depends: T053) [P]
- [ ] T056 [M4] Implement semantic caching for cost reduction (depends: T052) [P]
- [ ] T057 [M4] Write cost control tests (depends: T054, T056)
- [ ] T058 [M4] Create LLM-based quality evaluation framework (depends: T026)
- [ ] T059 [M4] Integrate quality tests with CI/CD (depends: T058)
- [ ] T060 [M4] Create complete platform documentation (depends: T059)

---

## Detailed Task Specifications

### Task Format

- **ID**: T001
- **Milestone**: M1
- **Priority**: High | Medium | Low
- **Type**: Setup | Core | Integration | Test | Documentation
- **Parallel**: Yes/No (can run parallel with other tasks)
- **Dependencies**: [Task IDs this depends on]
- **Estimated Effort**: [Hours or complexity points]

---

### Phase 1: Setup & Foundation

#### T001 - Setup Project Structure and Build Configuration

**Description**: Initialize monorepo structure with proper directory layout and build tools

**Dependencies**: None

**Acceptance Criteria**:
- [ ] Directory structure matches architecture (src/, tests/, docs/, examples/)
- [ ] Package.json with scripts for build, test, dev
- [ ] Biome.jsonc configured for linting and formatting
- [ ] Git hooks for pre-commit validation
- [ ] Flake.nix for reproducible development environment

**Files**: `/package.json, /biome.jsonc, /flake.nix, /.gitignore`

**Required tests**:
- Build process completes successfully
- Linting catches style violations
- Development environment activates with direnv

**Parallel**: Yes

---

#### T002 - Create CLI Tool with Create Command

**Description**: Build CLI tool using Commander.js for project initialization

**Dependencies**: T001

**Acceptance Criteria**:
- [ ] CLI executable as `npx create-whatsapp-agent`
- [ ] Interactive prompts for project name, directory, options
- [ ] Generates complete project structure from templates
- [ ] Copies example configurations and agents
- [ ] Runs npm/yarn install automatically

**Files**: `src/commands/create.ts, src/lib/cli.ts, templates/`

**Required tests**:
- CLI generates valid project structure
- All template files copied correctly
- Dependencies installed successfully
- Generated project runs without errors

**Parallel**: Yes

---

#### T003 - Implement WhatsApp Simulator for Local Development

**Description**: Create local server that simulates WhatsApp webhooks and API

**Dependencies**: T001

**Acceptance Criteria**:
- [ ] HTTP server accepts webhook format matching Kapso
- [ ] Web UI for sending test messages
- [ ] Displays agent responses in real-time
- [ ] Supports text and simulated voice inputs
- [ ] Persists conversation history in memory

**Files**: `src/lib/simulator/server.ts, src/lib/simulator/ui.html`

**Required tests**:
- Simulator accepts standard WhatsApp webhook payloads
- Messages route to agent and return responses
- UI updates reflect conversation state
- Voice simulation generates appropriate events

**Parallel**: Yes

---

#### T008 - Integrate Ollama for Local LLM Inference

**Description**: Create Ollama client with fallback handling

**Dependencies**: T007

**Acceptance Criteria**:
- [ ] Auto-detects Ollama availability
- [ ] Downloads models if not present
- [ ] Implements streaming responses
- [ ] Graceful fallback if Ollama unavailable
- [ ] Configurable model selection

**Files**: `src/lib/llm/ollama.ts, src/lib/llm/interfaces.ts`

**Required tests**:
- Ollama client connects when available
- Model download triggered for missing models
- Streaming responses work correctly
- Fallback behavior when Ollama offline

**Parallel**: No

---

### Phase 2: Conversation Engine

#### T017 - Implement Graph-based Conversation Orchestration

**Description**: Build state machine for conversation flow using XState or custom implementation

**Dependencies**: T016

**Acceptance Criteria**:
- [ ] Define conversation states (greeting, listening, processing, responding)
- [ ] State transitions based on events
- [ ] Automatic checkpointing at state changes
- [ ] Recovery from any state
- [ ] Visualization of conversation graph

**Files**: `src/lib/conversation/graph.ts, src/lib/conversation/states.ts`

**Required tests**:
- State transitions follow defined rules
- Invalid transitions rejected
- Checkpoints created at each state change
- Recovery restores exact state

**Parallel**: No

---

#### T018 - Create Tool Definition System with Zod Schemas

**Description**: Implement type-safe tool system with validation

**Dependencies**: T016

**Acceptance Criteria**:
- [ ] Tool interface with name, description, input/output schemas
- [ ] Zod schemas validate all inputs/outputs
- [ ] Runtime validation with helpful error messages
- [ ] Tool registry with discovery mechanism
- [ ] Async tool execution support

**Files**: `src/lib/tools/definition.ts, src/lib/tools/registry.ts`

**Required tests**:
- Tools validate inputs before execution
- Invalid inputs produce clear errors
- Output validation catches contract violations
- Registry allows tool discovery by tags

**Parallel**: Yes

---

### Phase 3: Multi-tenancy & Production

#### T032 - Implement Tenant Identification from Webhooks

**Description**: Extract and validate tenant ID from incoming webhooks

**Dependencies**: T031

**Acceptance Criteria**:
- [ ] Extract phone_number_id from webhook metadata
- [ ] Map phone numbers to tenant IDs
- [ ] Cache tenant lookups for performance
- [ ] Handle unknown phone numbers gracefully
- [ ] Audit log tenant identification

**Files**: `src/lib/tenant/identifier.ts, src/lib/tenant/mapper.ts`

**Required tests**:
- Correct tenant extracted from various webhook formats
- Unknown phone numbers handled appropriately
- Cache improves lookup performance
- Audit logs contain tenant info

**Parallel**: No

---

#### T037 - Integrate Kapso for WhatsApp Messaging

**Description**: Implement Kapso client for sending/receiving messages

**Dependencies**: T026

**Acceptance Criteria**:
- [ ] Initialize with KAPSO_API_KEY environment variable
- [ ] Send text messages with proper formatting
- [ ] Handle delivery receipts and read receipts
- [ ] Support rich message types (images, documents)
- [ ] Implement retry logic for failures

**Files**: `src/lib/integrations/kapso.ts, src/lib/integrations/whatsapp-types.ts`

**Required tests**:
- Kapso client initializes with valid API key
- Messages sent successfully
- Retries happen on transient failures
- Rich media handled correctly

**Parallel**: No

---

### Phase 4: Advanced Features

#### T046 - Integrate Pipecat Cloud for Voice Calls

**Description**: Route WhatsApp voice calls through Pipecat Cloud

**Dependencies**: T037

**Acceptance Criteria**:
- [ ] Detect voice call webhooks from Kapso
- [ ] Establish Pipecat Cloud session
- [ ] Stream audio bidirectionally
- [ ] Generate transcripts for records
- [ ] Handle call termination cleanly

**Files**: `src/lib/voice/pipecat.ts, src/lib/voice/transcription.ts`

**Required tests**:
- Voice webhooks trigger Pipecat session
- Audio streams establish successfully
- Transcripts generated accurately
- Context preserved between voice/text

**Parallel**: No

---

#### T052 - Implement Token Usage Tracking

**Description**: Track LLM token consumption for all API calls

**Dependencies**: T026

**Acceptance Criteria**:
- [ ] Intercept all LLM API calls
- [ ] Count input and output tokens
- [ ] Store per conversation/user/tenant
- [ ] Support multiple model pricing
- [ ] Real-time usage aggregation

**Files**: `src/lib/monitoring/token-tracker.ts, src/lib/monitoring/usage-store.ts`

**Required tests**:
- Token counts match LLM API reports
- Usage aggregates correctly by dimension
- Multiple models tracked independently
- Real-time updates within 1 second

**Parallel**: Yes

---

#### T058 - Create LLM-based Quality Evaluation Framework

**Description**: Build automated quality assessment using LLM-as-Judge

**Dependencies**: T026

**Acceptance Criteria**:
- [ ] Evaluate on relevance, faithfulness, toxicity
- [ ] Configurable evaluation prompts
- [ ] Batch evaluation support
- [ ] Score aggregation and reporting
- [ ] Integration hooks for CI/CD

**Files**: `src/lib/quality/evaluator.ts, src/lib/quality/dimensions.ts`

**Required tests**:
- Evaluations produce consistent scores
- All dimensions assessed correctly
- Batch processing maintains accuracy
- CI/CD integration blocks on failures

**Parallel**: No

---

## Execution Strategy

### Test-First Approach

1. Write interface tests before implementation
2. Use test doubles for external dependencies
3. Achieve 80% coverage before marking complete
4. Integration tests for all API boundaries

### Parallel Execution

Tasks marked **Parallel: Yes** can be worked on simultaneously by different team members or agents.

**Example Parallel Groups**:
- **Group A**: T002, T003 (CLI and simulator, no shared code)
- **Group B**: T010, T011, T012 (Independent infrastructure)
- **Group C**: T035, T036 (Separate tenant features)

### Dependency Management

**Dependency Graph**:
```
T001 (Setup)
  ├─> T002 (CLI) ──> T004 (CLI Tests)
  ├─> T003 (Simulator) ──> T005 (Simulator Tests)
  └─> T006 (TypeScript)
        └─> T007 (DI Container)
              ├─> T008 (Ollama) ──> T009 (Ollama Tests)
              ├─> T010 (Config)
              ├─> T011 (Logging)
              └─> T012 (Error Handling)
```

### Risk Mitigation

**Risk 1**: Ollama not available on all developer machines
- **Mitigation**: Implement mock LLM for testing
- **Contingency**: Provide cloud LLM option for development

**Risk 2**: Kapso API changes or instability
- **Mitigation**: Abstract behind interface, version lock API
- **Contingency**: Build direct WhatsApp Business API integration

**Risk 3**: Multi-tenant data leakage
- **Mitigation**: Automated tenant isolation tests
- **Contingency**: Deploy separate instances per tenant

---

## Quality Gates

### Gate 1: After Milestone 1

**Criteria**:
- [ ] Local development works without external APIs
- [ ] Project initialization under 5 minutes
- [ ] All unit tests passing
- [ ] TypeScript strict mode enabled

**Actions if Failed**: Block M2 start, fix development experience

### Gate 2: After Milestone 2

**Criteria**:
- [ ] Conversation state persists across restarts
- [ ] Tool validation prevents runtime errors
- [ ] Memory system handles 1000+ items
- [ ] 80% test coverage achieved

**Actions if Failed**: No production features until core stable

### Gate 3: After Milestone 3

**Criteria**:
- [ ] Multi-tenant isolation verified
- [ ] Zero tenant data cross-contamination
- [ ] Production deployment successful
- [ ] Kapso integration stable for 24 hours

**Actions if Failed**: Revert to single-tenant until fixed

### Gate 4: After Milestone 4

**Criteria**:
- [ ] Voice calls maintain context with text
- [ ] Cost tracking accurate within 5%
- [ ] Quality scores above threshold
- [ ] All documentation complete

**Actions if Failed**: Feature flags for problematic features

---

## Testing Strategy

### Unit Tests

- **Scope**: All pure functions, classes, tools
- **Framework**: Vitest with TypeScript
- **Target Coverage**: 80% lines, 70% branches
- **Run Frequency**: On every commit, pre-push

### Integration Tests

- **Scope**: API boundaries, external services
- **Framework**: Supertest for HTTP, custom for WebSockets
- **Target Coverage**: All happy paths + main error cases
- **Run Frequency**: On PR, before merge

### End-to-End Tests

- **Scope**: Complete conversation flows
- **Framework**: Playwright with WhatsApp simulator
- **Target Coverage**: 10 critical user journeys
- **Run Frequency**: Before deployment, nightly

### Quality Tests

- **Scope**: Agent response quality
- **Framework**: LLM-as-Judge with configurable rubrics
- **Target Coverage**: Sample of production conversations
- **Run Frequency**: On deployment, daily in production

---

## Technical Debt Management

### Acceptable Debt

- Simulator UI can be basic HTML (polish later)
- Limited voice codec support initially
- Basic cost dashboard (enhance incrementally)

### Unacceptable Debt

- No input validation (security risk)
- Skipping tenant isolation (data leak risk)
- Missing error handling (poor UX)
- No tests for financial calculations

---

## Documentation Requirements

### Code Documentation

- [ ] All public APIs with JSDoc
- [ ] Architecture decision records (ADRs)
- [ ] Complex algorithms explained inline
- [ ] Tool development guide

### User Documentation

- [ ] Quick start guide (< 5 min to first agent)
- [ ] Tool creation tutorial
- [ ] Deployment guide per platform
- [ ] Troubleshooting common issues

### API Documentation

- [ ] OpenAPI spec for HTTP APIs
- [ ] WebSocket event documentation
- [ ] Webhook payload examples
- [ ] Rate limits and quotas

---

## Deployment Plan

### Environments

1. **Local**: Ollama-based development
2. **Staging**: Cloud LLMs, single tenant
3. **Production**: Multi-tenant, full monitoring

### Rollout Strategy

- [ ] Feature flags for voice, handoff, quality
- [ ] Gradual tenant migration
- [ ] Canary deployment for 5% traffic
- [ ] Automated rollback on error spike

---

## Resource Allocation

### Team Size: 3 developers

**Allocation**:
- Developer 1: CLI, simulator, local dev (M1)
- Developer 2: Conversation engine, tools (M2)
- Developer 3: Multi-tenancy, production (M3)
- All: Advanced features (M4)

**AI Agent Allocation**:
- Claude Opus: Architecture, conversation engine
- Claude Sonnet: Standard features, integrations
- Claude Haiku: Documentation, simple utilities

---

## Timeline

```
Week 1-2:  M1 - Foundation  ████████░░░░░░░░
Week 3-4:  M2 - Core Engine ░░░░████████░░░░
Week 5-6:  M3 - Multi-tenant░░░░░░░░████████
Week 7-8:  M4 - Advanced    ░░░░░░░░░░░░████
```

---

## Assumptions

- Developers have Node.js 18+ and Docker installed
- Ollama can be installed on development machines
- Kapso API remains stable during development
- Pipecat Cloud available for voice features

## Constraints

- Must work offline for local development
- Single codebase serves all tenants
- Budget for cloud LLM costs in production
- 8-week timeline is fixed

## Open Questions

- [ ] Preferred cloud LLM provider for production?
- [ ] Specific frameworks for deployment examples?
- [ ] Required languages for voice support?
- [ ] Compliance requirements for data storage?

---

## Success Metrics

**Definition of Done for Project**:
- [ ] All FR requirements implemented
- [ ] Test coverage > 80%
- [ ] Local setup under 5 minutes
- [ ] Multi-tenant isolation verified
- [ ] Quality evaluation integrated
- [ ] Production deployment successful

**Key Performance Indicators**:
- Response time: < 200ms p95 (excluding LLM)
- Uptime: > 99.9%
- Token tracking accuracy: > 95%
- Developer onboarding: < 30 minutes
- Cost per conversation: < $0.10
