# Feature Specification: WhatsAgent Core Library

**Feature Branch**: `001-whatsagent-core`
**Created**: 2026-01-15
**Status**: Draft
**Input**: User description: "WhatsAgent TypeScript library for deploying production-grade AI agents on WhatsApp with Ollama-first development, Kapso integration, graph-based orchestration, voice support, and built-in evaluation framework"

## Clarifications

### Session 2026-01-15

- Q: What is the default state persistence behavior for dev vs production? → A: In-memory default for dev; production requires explicit provider config
- Q: Who handles webhook signature verification? → A: Library automatically verifies Kapso webhook signatures; invalid requests rejected
- Q: Is RAG integration in-scope and how? → A: Core feature built into createWhatsAppAgent; users can extend or replace the RAG system

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Local Text Agent Development (Priority: P1)

A startup developer wants to build and test a WhatsApp AI agent locally without needing API keys or external services. They install the library, write a simple agent configuration, and interact with it through a local simulator to validate their conversational logic before committing to any cloud costs.

**Why this priority**: This is the core value proposition—zero-cost local development enables rapid prototyping and removes the barrier to entry. Without this, developers must pay for API access from day one, which is the primary pain point being solved.

**Independent Test**: Can be fully tested by running a local development server with Ollama and interacting via CLI or web simulator. Delivers immediate value by allowing complete agent development without external dependencies.

**Acceptance Scenarios**:

1. **Given** a developer has Node.js and Ollama installed, **When** they create a minimal agent configuration with a system prompt, **Then** they can send messages and receive responses through the local simulator within 5 minutes of setup.
2. **Given** a local agent is running, **When** the developer sends a text message via CLI, **Then** the agent responds using the local Ollama model without requiring any API keys.
3. **Given** a local agent with tools defined, **When** a user message triggers tool usage, **Then** the tool executes and the response incorporates the tool output.

---

### User Story 2 - Production Deployment with Kapso (Priority: P2)

A developer has validated their agent locally and wants to deploy it to handle real WhatsApp conversations. They add Kapso credentials to their configuration and deploy their agent with minimal code changes, letting Kapso handle all WhatsApp infrastructure complexities.

**Why this priority**: After local development, production deployment is the natural next step. Kapso abstraction is essential for the library's value—without it, developers face weeks of Meta API integration work.

**Independent Test**: Can be tested by configuring Kapso credentials and receiving/responding to actual WhatsApp messages. Delivers value by enabling real customer interactions.

**Acceptance Scenarios**:

1. **Given** a working local agent and Kapso API key, **When** the developer adds Kapso configuration and deploys, **Then** the agent receives webhooks from WhatsApp messages and responds automatically.
2. **Given** a production agent is deployed, **When** a WhatsApp user sends a message, **Then** the agent responds within 5 seconds (P95) with appropriate content.
3. **Given** a production agent, **When** the agent needs to send media (images, documents), **Then** the Kapso client handles media upload and delivery seamlessly.

---

### User Story 3 - Graph-Based Workflow Orchestration (Priority: P3)

An enterprise engineer needs to build complex conversational workflows with branching logic, state persistence, and recovery from failures. They define a state machine with nodes, edges, and conditional transitions that checkpoint state for reliability.

**Why this priority**: Complex workflows differentiate this library from simple chatbots. Essential for enterprise use cases but depends on basic agent functionality being stable first.

**Independent Test**: Can be tested by defining a multi-step workflow and verifying state transitions, checkpointing, and recovery after simulated failures.

**Acceptance Scenarios**:

1. **Given** a graph-based agent configuration, **When** a conversation progresses through multiple nodes, **Then** state is checkpointed after each node execution.
2. **Given** a checkpoint exists for a conversation, **When** the agent process restarts, **Then** the conversation resumes from the last checkpointed state.
3. **Given** a graph with conditional edges, **When** the state matches a condition, **Then** execution flows to the correct next node.

---

### User Story 4 - Voice Agent Integration (Priority: P4)

A customer support team wants their WhatsApp agent to handle voice calls in addition to text messages. They configure Pipecat Cloud integration and the agent seamlessly handles both channels while maintaining conversation context.

**Why this priority**: Voice is a differentiating feature but requires text functionality to be solid first. Many use cases are text-only, making this valuable but not foundational.

**Independent Test**: Can be tested by initiating a voice call through WhatsApp and verifying the agent handles speech-to-text, processing, and text-to-speech correctly.

**Acceptance Scenarios**:

1. **Given** a voice-enabled agent configuration, **When** a user initiates a WhatsApp call, **Then** the agent accepts and begins a voice conversation.
2. **Given** an ongoing voice call, **When** the user speaks, **Then** the agent processes speech and responds vocally within 500ms latency (P95).
3. **Given** a user has had both text and voice interactions, **When** they switch channels, **Then** the agent remembers the full conversation history.

---

### User Story 5 - Built-in Quality Evaluation (Priority: P5)

An AI/ML engineer wants to ensure their agent maintains quality over time. They configure LLM-as-Judge evaluation with custom metrics and run regression tests as part of their CI/CD pipeline to catch quality degradation before deployment.

**Why this priority**: Quality assurance prevents production issues but requires a working agent to evaluate. Critical for enterprise adoption but builds on top of core functionality.

**Independent Test**: Can be tested by running evaluation against a test dataset and verifying scores meet defined thresholds.

**Acceptance Scenarios**:

1. **Given** an evaluation configuration with test datasets, **When** the evaluator runs, **Then** it produces scores for each configured metric.
2. **Given** evaluation thresholds are defined, **When** scores fall below thresholds, **Then** the evaluation exits with failure status for CI/CD integration.
3. **Given** a custom metric is defined, **When** evaluation runs, **Then** the custom metric is computed alongside built-in metrics.

---

### User Story 6 - Multi-Tenant Support (Priority: P6)

An enterprise platform engineer needs to deploy a single agent instance that serves multiple tenants, each with their own configuration, system prompts, and tools. They configure tenant resolution based on phone number and the agent dynamically loads tenant-specific settings.

**Why this priority**: Multi-tenancy is essential for SaaS deployments and enterprise adoption but represents an advanced use case that builds on single-tenant functionality.

**Independent Test**: Can be tested by sending messages from different phone numbers and verifying tenant-specific responses.

**Acceptance Scenarios**:

1. **Given** a multi-tenant configuration with tenant resolution logic, **When** a message arrives, **Then** the correct tenant configuration is loaded.
2. **Given** tenants have different system prompts, **When** each tenant interacts with the agent, **Then** responses reflect their specific prompt.
3. **Given** tenants have isolated memory, **When** conversations occur, **Then** one tenant cannot access another's conversation history.

---

### Edge Cases

- What happens when Ollama is not running locally? System provides clear error message directing user to install/start Ollama.
- What happens when Kapso webhook verification fails? System rejects the request and logs the security event.
- What happens when a graph node fails during execution? System saves error state to checkpoint and allows retry or human review.
- What happens when conversation context exceeds the model's token limit? System applies configured strategy (truncate, summarize, or sliding window).
- What happens when voice latency exceeds acceptable thresholds? System gracefully degrades or notifies the user of delays.
- What happens when a user sends unsupported media types? System acknowledges receipt and explains limitations.
- What happens when cost budget is exceeded? System applies configured fallback behavior (switch model, queue message, or notify user).

## Requirements *(mandatory)*

### Functional Requirements

#### Core Agent Framework
- **FR-001**: System MUST provide a single `createWhatsAppAgent` function that accepts configuration and returns a fully-functional agent instance.
- **FR-002**: System MUST support Ollama as the default LLM provider for local development with no API keys required.
- **FR-003**: System MUST support cloud LLM providers (Anthropic Claude, OpenAI GPT, Google Gemini) for production deployments.
- **FR-004**: System MUST accept a system prompt that defines the agent's persona and behavior.
- **FR-005**: System MUST support tool/function definitions with parameter schemas and execution handlers.

#### Local Development
- **FR-006**: System MUST include a CLI-based simulator for text conversations.
- **FR-007**: System MUST include a web-based simulator accessible at a configurable local port.
- **FR-008**: System MUST operate fully offline when using Ollama.
- **FR-009**: System MUST provide a development server command that starts simulator endpoints.

#### Kapso Integration
- **FR-010**: System MUST use Kapso as the exclusive WhatsApp connectivity provider.
- **FR-011**: System MUST handle Kapso webhook events for incoming messages.
- **FR-011a**: System MUST automatically verify Kapso webhook signatures on all incoming requests; invalid signatures MUST be rejected with appropriate HTTP status and logged as security events.
- **FR-012**: System MUST support all Kapso message types: text, image, video, audio, document, sticker, location, contacts, interactive buttons, interactive lists.
- **FR-013**: System MUST support sending template messages through Kapso.
- **FR-014**: System MUST track conversation windows (24-hour customer service window) via Kapso.

#### Graph Orchestration
- **FR-015**: System MUST support graph-based state machine definitions with nodes and edges.
- **FR-016**: System MUST execute graph nodes in sequence based on edge conditions.
- **FR-017**: System MUST support conditional edges that evaluate state to determine next node.
- **FR-018**: System MUST checkpoint state after each node execution using configurable providers (memory, Redis, PostgreSQL).
- **FR-019**: System MUST support state reducers for customizing how state updates are merged.
- **FR-020**: System MUST recover conversations from checkpoints after process restart.

#### Voice Integration
- **FR-021**: System MUST support voice calls through Pipecat Cloud integration.
- **FR-022**: System MUST provide callbacks for incoming call handling (accept/reject logic).
- **FR-023**: System MUST maintain conversation context across text and voice channels.
- **FR-024**: System MUST support local voice testing with browser microphone input.
- **FR-025**: System MUST support channel-specific prompts (e.g., shorter responses for voice).

#### Memory Management
- **FR-026**: System MUST support pluggable memory providers (in-memory, Redis, PostgreSQL, Upstash, Drizzle).
- **FR-026a**: System MUST default to in-memory provider for development mode; production deployments MUST require explicit provider configuration (no silent fallback to in-memory).
- **FR-027**: System MUST manage conversation context window size with configurable strategies (truncate, summarize, sliding window).
- **FR-028**: System MUST persist conversation history for configured retention periods.

#### RAG Integration
- **FR-028a**: System MUST support RAG configuration as a core feature within `createWhatsAppAgent`.
- **FR-028b**: System MUST support pluggable vector store providers (Pinecone, Chroma, Qdrant, pgvector).
- **FR-028c**: System MUST support configurable retrieval parameters (topK, score threshold, hybrid search).
- **FR-028d**: System MUST support optional reranking of retrieved results.
- **FR-028e**: System MUST support citation generation with configurable formats.
- **FR-028f**: System MUST allow users to extend the default RAG implementation with custom retrieval logic.
- **FR-028g**: System MUST allow users to fully replace the RAG system with a custom implementation via a defined interface.

#### Guardrails
- **FR-029**: System MUST validate input length against configurable maximum.
- **FR-030**: System MUST detect and optionally redact PII (credit cards, SSN, phone numbers).
- **FR-031**: System MUST detect prompt injection attempts.
- **FR-032**: System MUST validate output against toxicity thresholds.
- **FR-033**: System MUST enforce topic restrictions (allowed/blocked topics).

#### Human Handoff
- **FR-034**: System MUST detect handoff triggers (keywords, sentiment, failure count, confidence threshold).
- **FR-035**: System MUST integrate with helpdesk providers (Zendesk, Intercom, Freshdesk) for handoff queue management.
- **FR-036**: System MUST support voice call transfer to human agents.

#### Evaluation Framework
- **FR-037**: System MUST provide an evaluator that uses cloud LLM judges for quality assessment.
- **FR-038**: System MUST support built-in metrics: relevance, faithfulness, hallucination, toxicity, response time.
- **FR-039**: System MUST support custom evaluation metrics with user-defined prompts.
- **FR-040**: System MUST run evaluation against configured test datasets.
- **FR-041**: System MUST exit with failure status when evaluation scores fall below thresholds (for CI/CD integration).

#### Cost Controls
- **FR-042**: System MUST track usage costs by user, conversation, and channel.
- **FR-043**: System MUST enforce budget limits (daily, monthly, per-user, per-conversation).
- **FR-044**: System MUST support fallback to cheaper models when approaching budget limits.
- **FR-045**: System MUST support semantic caching to reduce redundant LLM calls.

#### Observability
- **FR-046**: System MUST support structured JSON logging with configurable levels.
- **FR-047**: System MUST redact sensitive fields (phone numbers, emails) from logs.
- **FR-048**: System MUST support OpenTelemetry tracing.
- **FR-049**: System MUST support Langfuse integration for LLM observability.
- **FR-050**: System MUST expose Prometheus metrics.

#### Framework Adapters
- **FR-051**: System MUST provide adapters for major web frameworks: Next.js, Hono, Elysia, Fastify, Express.
- **FR-052**: System MUST provide a Web Standard handler for Deno, Bun, and Cloudflare Workers.

#### Multi-Tenant Support
- **FR-053**: System MUST support tenant resolution from webhook metadata.
- **FR-054**: System MUST support per-tenant configuration (system prompts, tools, memory prefix).
- **FR-055**: System MUST isolate tenant data in memory and checkpoints.

### Key Entities

- **Agent**: The core entity representing a WhatsApp AI agent with its configuration, LLM provider, tools, and behavioral settings.
- **Conversation**: A thread of messages between a user and the agent, identified by conversation ID, spanning text and voice channels.
- **Message**: An individual communication unit (text, media, interactive) with sender, timestamp, and channel metadata.
- **State**: The current context of a conversation including messages, current node, extracted entities, and validation status.
- **Checkpoint**: A persisted snapshot of conversation state for recovery and debugging.
- **Node**: A processing unit in the graph orchestrator that performs specific logic (classify, retrieve, generate, validate).
- **Edge**: A transition between nodes with optional conditions based on state.
- **Tool**: A callable function available to the agent with defined parameters and execution logic.
- **Tenant**: An isolated customer/organization in multi-tenant deployments with their own configuration.
- **Evaluation**: A quality assessment run producing scores across configured metrics for a test dataset.
- **Document**: A retrievable content unit stored in a vector store, with embeddings, metadata, and source reference.
- **RetrievalResult**: A ranked set of documents returned from RAG queries, optionally reranked and scored.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Developers can create and interact with a local text agent within 5 minutes of installation with zero API costs.
- **SC-002**: Production agents respond to text messages within 5 seconds (P95 latency).
- **SC-003**: Voice agents maintain conversation latency under 500ms (P95).
- **SC-004**: System processes 1000 messages per second per instance under load.
- **SC-005**: Webhook acknowledgment completes within 500ms (P99).
- **SC-006**: Checkpoint save operations complete within 50ms (P99).
- **SC-007**: Message processing succeeds for 99.9% of valid requests.
- **SC-008**: Time from local development to production deployment is under 4 hours for new developers.
- **SC-009**: Local test suite of 100 tests completes within 30 seconds.
- **SC-010**: Evaluation framework achieves 80%+ correlation with human judgment using cloud LLM judges.
- **SC-011**: 100% of public APIs are documented with examples.
- **SC-012**: Enterprise teams can onboard new tenants in under 2 days (reduced from 2 weeks).
- **SC-013**: Agents achieve 95%+ evaluation scores on regression test datasets before deployment.
