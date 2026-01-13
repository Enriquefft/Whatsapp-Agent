# Feature Specification: Build Conversation Logic

**Priority**: High
**Status**: Draft
**Created**: 2026-01-12

## Overview

This feature enables developers to implement sophisticated WhatsApp agent behavior through a composable system of tools, persistent memory, and state-driven orchestration. The conversation logic layer provides the foundation for agents to execute actions, maintain context across turns, and handle complex multi-step workflows with type safety and reliability.

## User Stories

### Story 1: Define Type-Safe Tools

As a developer,
I want to define tools with Zod schemas that provide compile-time and runtime type safety,
So that I can confidently integrate external APIs and business logic without runtime type errors.

**Acceptance Criteria**:
- [ ] Tools can be defined with Zod schemas for input validation
- [ ] Tool execution enforces schema validation before invocation
- [ ] Type errors are caught at development time through TypeScript inference
- [ ] Tool execution results are type-checked against return schemas
- [ ] Invalid tool inputs return descriptive validation errors

### Story 2: Persist Conversation Memory

As a developer,
I want conversation memory to persist automatically across turns,
So that agents can maintain context and provide coherent multi-turn interactions.

**Acceptance Criteria**:
- [ ] Memory stores conversation history with message metadata
- [ ] Memory persists between agent restarts
- [ ] Memory can be queried by conversation ID
- [ ] Memory includes both user messages and agent responses
- [ ] Memory supports custom metadata attachment to turns

### Story 3: Orchestrate with Graph Logic

As a developer,
I want to define conversation flows using graph-based orchestration,
So that I can implement complex branching logic and conditional workflows.

**Acceptance Criteria**:
- [ ] Graphs support multiple nodes with named states
- [ ] Transitions between nodes can be conditional
- [ ] State is passed between nodes during execution
- [ ] Graphs can loop back to previous nodes
- [ ] Terminal nodes can end conversation flows

### Story 4: Validate State at Runtime

As a developer,
I want state schemas validated at runtime during graph execution,
So that I can catch data inconsistencies early and prevent corrupted state propagation.

**Acceptance Criteria**:
- [ ] State schemas are defined using Zod
- [ ] Schema validation occurs before entering each graph node
- [ ] Validation errors halt execution with descriptive messages
- [ ] State transformations are validated against output schemas
- [ ] Invalid state transitions are prevented

### Story 5: Recover from Failures with Checkpointing

As a developer,
I want conversation state checkpointed automatically,
So that agents can recover from failures without losing progress.

**Acceptance Criteria**:
- [ ] Checkpoints save after each successful state transition
- [ ] Checkpoints include full conversation state and graph position
- [ ] Failed executions can resume from last checkpoint
- [ ] Checkpoint storage is configurable
- [ ] Checkpoint history is prunable by age or count

## Functional Requirements

### Core Requirements

- **FR-001**: System SHALL provide a tool definition API that accepts Zod schemas for input and output validation
- **FR-002**: System SHALL validate tool inputs against schemas before execution and return validation errors without invoking the tool
- **FR-003**: System SHALL provide TypeScript type inference for tool inputs and outputs based on Zod schemas
- **FR-004**: System SHALL persist conversation memory with message content, timestamps, sender, and metadata
- **FR-005**: System SHALL support memory retrieval by conversation ID with optional filtering by timestamp range
- **FR-006**: System SHALL provide a graph definition API supporting nodes, edges, and conditional routing
- **FR-007**: System SHALL execute graph nodes sequentially while passing state between nodes
- **FR-008**: System SHALL evaluate transition conditions and route to appropriate next nodes
- **FR-009**: System SHALL validate state against schemas before entering each graph node
- **FR-010**: System SHALL halt execution on schema validation failures with detailed error information
- **FR-011**: System SHALL create checkpoints automatically after each successful state transition
- **FR-012**: System SHALL persist checkpoints with conversation ID, graph position, state snapshot, and timestamp
- **FR-013**: System SHALL support resuming execution from the most recent checkpoint on failure
- **FR-014**: System SHALL expose checkpoint configuration for storage backend selection

### Edge Cases

- **EC-001**: If tool execution throws an exception, system SHALL log error, preserve state, and return error to orchestration layer
- **EC-002**: If memory storage fails during persistence, system SHALL retry up to 3 times before returning error
- **EC-003**: If graph execution reaches a node with no outbound edges and no terminal flag, system SHALL log warning and treat as terminal
- **EC-004**: If state validation fails mid-graph, system SHALL preserve last valid checkpoint and not corrupt existing state
- **EC-005**: If checkpoint storage is unavailable, system SHALL continue execution but log degraded mode warning
- **EC-006**: If multiple conditional edges evaluate to true, system SHALL take the first matching edge in definition order
- **EC-007**: If circular graph logic exceeds maximum iteration limit (configurable, default 100), system SHALL halt with loop detection error
- **EC-008**: If tool returns data not matching output schema, system SHALL treat as validation error and not update state

## Non-Functional Requirements

- **NFR-001**: Tool execution SHALL complete within configurable timeout (default 30 seconds) or be cancelled
- **NFR-002**: Memory read operations SHALL complete in under 100ms for conversations with up to 1000 turns
- **NFR-003**: State validation SHALL add less than 10ms overhead per graph node transition
- **NFR-004**: Checkpoint creation SHALL be asynchronous and not block graph execution
- **NFR-005**: System SHALL support at least 100 concurrent conversation orchestrations on standard hardware
- **NFR-006**: Memory storage SHALL support pluggable backends (in-memory, Redis, PostgreSQL)
- **NFR-007**: Graph definitions SHALL be serializable to JSON for persistence and version control
- **NFR-008**: Tool definitions SHALL support async execution with Promise-based APIs

## Success Criteria

- **SC-001**: Developers can define and execute tools with zero runtime type errors in 95% of implementations
- **SC-002**: Memory retrieval latency remains under 100ms for 99th percentile of queries
- **SC-003**: State validation catches 100% of schema violations before corrupting conversation state
- **SC-004**: Checkpoint recovery restores conversation state successfully in 99.9% of failure scenarios
- **SC-005**: Graph orchestration supports workflows with at least 50 nodes without performance degradation
- **SC-006**: Tool execution timeout prevents runaway operations in 100% of cases

## Dependencies

- `set-up-local-development-environment.md` - Development environment must be configured before building conversation logic
- `test-agent-quality.md` - Testing framework must validate conversation logic implementations
- **External**: WhatsApp Business API for message handling
- **External**: Storage backend (Redis, PostgreSQL, or in-memory) for memory and checkpoints

## Out of Scope

- User interface for visualizing graph execution (may be added in future versions)
- Automatic graph optimization or performance tuning
- Built-in natural language understanding (NLU) - developers provide their own NLU tools
- Pre-built tool library - developers define domain-specific tools
- Distributed graph execution across multiple nodes
- Real-time graph debugging or step-through execution

## Open Questions

- Should checkpoint pruning be automatic or manual?
- What is the maximum recommended graph size before performance degrades?
- Should tool execution support retries with exponential backoff by default?
- How should cyclic graph detection be configurable (max iterations, timeout, or both)?
- Should memory support semantic search or only exact ID lookup?

## Acceptance Scenarios

### Scenario 1: Define and Execute Type-Safe Tool

**Given**: Developer has defined a tool with Zod schema `z.object({ query: z.string() })`
**When**: Agent invokes tool with valid input `{ query: "product pricing" }`
**Then**: Tool executes successfully and returns typed result without validation errors

### Scenario 2: Invalid Tool Input

**Given**: Tool expects `z.object({ amount: z.number() })`
**When**: Agent invokes tool with `{ amount: "fifty" }`
**Then**: System returns validation error before tool execution and logs descriptive Zod error message

### Scenario 3: Persist and Retrieve Memory

**Given**: Conversation has 10 turns with messages from user and agent
**When**: Agent restarts and loads conversation by ID
**Then**: All 10 turns are retrieved with correct order, content, timestamps, and metadata

### Scenario 4: Graph Conditional Routing

**Given**: Graph has node A with edges to B (condition: `state.approved === true`) and C (condition: `state.approved === false`)
**When**: Node A completes with state `{ approved: true }`
**Then**: Graph transitions to node B and skips node C

### Scenario 5: State Validation Failure

**Given**: Node B expects state schema `z.object({ userId: z.string() })`
**When**: Node A produces state `{ userId: 12345 }` (number instead of string)
**Then**: System halts execution before entering node B and logs schema validation error

### Scenario 6: Checkpoint Recovery

**Given**: Graph execution reaches node C and creates checkpoint
**When**: System crashes after checkpoint but before node D
**Then**: On restart, system resumes from checkpoint at node C without re-executing nodes A and B

### Scenario 7: Circular Graph Detection

**Given**: Graph has nodes A → B → C → A forming a cycle
**When**: Graph executes for 101 iterations (exceeding default limit of 100)
**Then**: System halts with loop detection error and preserves last valid state

### Scenario 8: Tool Timeout

**Given**: Tool is configured with 5-second timeout
**When**: Tool execution takes 6 seconds
**Then**: System cancels tool execution, returns timeout error, and does not update state with partial results
