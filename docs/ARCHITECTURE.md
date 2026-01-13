# System Architecture Document

**Project**: WhatsApp Agent Platform
**Version**: 1.0
**Date**: 2026-01-12
**Status**: Draft

## Executive Summary

The WhatsApp Agent Platform is a multi-tenant conversational AI system that enables businesses to deploy intelligent agents on WhatsApp. The architecture supports both text and voice conversations through integration with Kapso and Pipecat Cloud, providing enterprise-grade features including human handoff, cost monitoring, and quality assurance. 

The system is designed for rapid development with a local-first approach using Ollama for development and cloud LLMs for production. It employs a graph-based conversation orchestration engine with type-safe tool definitions, persistent memory, and automatic checkpointing. The platform scales horizontally and maintains complete tenant isolation while supporting comprehensive monitoring and cost controls.

## Architecture Goals

- **Goal 1**: Developer Experience - Enable developers to build and test agents locally in under 5 minutes without external dependencies
- **Goal 2**: Scalability - Support 10+ concurrent tenants with linear resource scaling based on conversation volume, not tenant count
- **Goal 3**: Reliability - Provide 99.9% uptime with automatic failure recovery through checkpointing and fallback mechanisms
- **Goal 4**: Cost Efficiency - Reduce operational costs through semantic caching and automatic model fallback strategies
- **Goal 5**: Quality Assurance - Maintain conversation quality through automated LLM-based evaluation integrated with CI/CD
- **Goal 6**: Extensibility - Allow custom tool integration and per-tenant customization without code changes

## System Context

### Actors

- **End User**: WhatsApp user interacting with the agent
  - Responsibilities: Send messages, make voice calls, receive responses
  - Access: WhatsApp mobile/web application

- **Developer**: Technical user building and testing agents
  - Responsibilities: Create agent logic, define tools, test locally
  - Access: CLI tools, local development environment, code editor

- **Administrator**: Platform operator managing deployments
  - Responsibilities: Configure tenants, monitor costs, set budgets
  - Access: Configuration files, monitoring dashboard, deployment tools

- **Human Agent**: Customer support representative
  - Responsibilities: Handle escalated conversations, resolve complex issues
  - Access: Helpdesk platform (Zendesk/Intercom/Freshdesk)

- **Quality Analyst**: Business user reviewing agent performance
  - Responsibilities: Review transcripts, validate quality metrics
  - Access: Monitoring dashboard, transcript logs

### External Systems

- **WhatsApp Business API**: Message delivery platform
  - Purpose: Send/receive WhatsApp messages and media
  - Protocol: HTTPS webhooks via Kapso integration

- **Pipecat Cloud**: Voice conversation infrastructure
  - Purpose: Handle WhatsApp voice calls with speech processing
  - Protocol: SIP/RTP for voice, HTTPS for control plane

- **Cloud LLM Providers**: AI inference services
  - Purpose: Generate conversational responses
  - Protocol: HTTPS REST APIs (OpenAI, Anthropic)

- **Helpdesk Platforms**: Human agent systems
  - Purpose: Manage escalated conversations
  - Protocol: REST APIs (Zendesk v2, Intercom, Freshdesk v2)

## Component Architecture

### High-Level Components

```
┌─────────────────────┐     ┌─────────────────────┐     ┌─────────────────────┐
│                     │     │                     │     │                     │
│  WhatsApp Gateway   │────▶│  Message Router     │────▶│ Conversation Engine │
│                     │     │                     │     │                     │
└─────────────────────┘     └─────────────────────┘     └─────────────────────┘
           │                           │                           │
           │                           │                           │
           ▼                           ▼                           ▼
┌─────────────────────┐     ┌─────────────────────┐     ┌─────────────────────┐
│                     │     │                     │     │                     │
│   Voice Gateway     │     │  Tenant Registry    │     │   Tool Registry     │
│                     │     │                     │     │                     │
└─────────────────────┘     └─────────────────────┘     └─────────────────────┘
           │                                                       │
           │                                                       │
           ▼                                                       ▼
┌─────────────────────┐     ┌─────────────────────┐     ┌─────────────────────┐
│                     │     │                     │     │                     │
│  Memory Store       │     │   Cost Monitor      │     │  Quality Evaluator  │
│                     │     │                     │     │                     │
└─────────────────────┘     └─────────────────────┘     └─────────────────────┘
```

### Component 1: WhatsApp Gateway

**Responsibility**: Handle incoming WhatsApp messages and status updates via Kapso webhooks

**Interfaces**:
- Input: HTTP POST webhooks from Kapso with WhatsApp message payloads
- Output: Normalized message objects to Message Router

**Dependencies**: 
- Kapso SDK for webhook signature verification
- Message Router for forwarding normalized messages

**Technology**: Framework-agnostic adapters (Next.js, Hono, Express)

### Component 2: Voice Gateway

**Responsibility**: Handle WhatsApp voice calls through Pipecat Cloud integration

**Interfaces**:
- Input: SIP/RTP voice streams from WhatsApp
- Output: Audio streams to Speech-to-Text, Text-to-Speech responses

**Dependencies**:
- Pipecat Cloud for voice infrastructure
- Conversation Engine for processing transcribed text

**Technology**: WebRTC/SIP integration, async audio streaming

### Component 3: Message Router

**Responsibility**: Extract tenant context and route messages to appropriate conversation handlers

**Interfaces**:
- Input: Normalized messages from gateways
- Output: Tenant-scoped messages to Conversation Engine

**Dependencies**:
- Tenant Registry for phone number to tenant mapping
- Conversation Engine for message processing

**Technology**: Event-driven message bus pattern

### Component 4: Conversation Engine

**Responsibility**: Execute graph-based conversation logic with state management

**Interfaces**:
- Input: User messages with tenant context
- Output: Agent responses, state updates, tool invocations

**Dependencies**:
- Tool Registry for available tools
- Memory Store for conversation persistence
- LLM providers for response generation

**Technology**: State machine with graph orchestration

### Component 5: Tool Registry

**Responsibility**: Manage type-safe tool definitions and execution

**Interfaces**:
- Input: Tool invocation requests with validated inputs
- Output: Tool execution results with type safety

**Dependencies**: External APIs and services for tool functionality

**Technology**: Zod schema validation, async function execution

### Component 6: Memory Store

**Responsibility**: Persist conversation history and state with tenant isolation

**Interfaces**:
- Input: Conversation events, state snapshots
- Output: Historical messages, checkpoints

**Dependencies**: Storage backend (Redis/PostgreSQL/In-memory)

**Technology**: Key-value store with tenant namespacing

### Component 7: Tenant Registry

**Responsibility**: Maintain tenant configurations and phone number mappings

**Interfaces**:
- Input: Tenant configuration files/environment variables
- Output: Tenant configuration objects

**Dependencies**: Configuration storage system

**Technology**: In-memory cache with file/env var backing

### Component 8: Cost Monitor

**Responsibility**: Track usage, enforce budgets, and implement cost optimization

**Interfaces**:
- Input: LLM API usage events, message counts
- Output: Cost metrics, budget enforcement decisions

**Dependencies**: 
- Time-series storage for metrics
- Alert system for notifications

**Technology**: Event streaming with aggregation pipelines

### Component 9: Quality Evaluator

**Responsibility**: Assess conversation quality using LLM-as-Judge patterns

**Interfaces**:
- Input: Conversation transcripts, evaluation criteria
- Output: Quality scores, regression detection

**Dependencies**: Cloud LLM providers for evaluation

**Technology**: Batch processing with statistical analysis

## Data Architecture

### Entities

#### Entity 1: Conversation

**Purpose**: Represents a complete conversation between user and agent

**Attributes**:
- `conversation_id` (string): Unique identifier
- `tenant_id` (string): Tenant ownership
- `user_phone` (string): WhatsApp phone number
- `channel` (enum): text|voice
- `created_at` (timestamp): Conversation start time
- `updated_at` (timestamp): Last activity time
- `status` (enum): active|completed|handed_off

**Relationships**:
- Has many Messages
- Has many Checkpoints
- Belongs to Tenant

**Constraints**:
- Unique: conversation_id
- Required: All fields

#### Entity 2: Message

**Purpose**: Individual message within a conversation

**Attributes**:
- `message_id` (string): Unique identifier
- `conversation_id` (string): Parent conversation
- `sender` (enum): user|agent|system
- `content` (string): Message text
- `media_url` (string?): Optional media attachment
- `timestamp` (timestamp): Message time
- `metadata` (json): Additional message data

**Relationships**:
- Belongs to Conversation

**Constraints**:
- Unique: message_id
- Required: All except media_url

#### Entity 3: Tenant

**Purpose**: Isolated customer configuration

**Attributes**:
- `tenant_id` (string): Unique identifier
- `name` (string): Display name
- `phone_number_id` (string): WhatsApp number
- `system_prompt` (string): Agent instructions
- `enabled_tools` (array): Available tool IDs
- `config` (json): Additional settings

**Relationships**:
- Has many Conversations
- Has many CostRecords

**Constraints**:
- Unique: tenant_id, phone_number_id
- Required: All fields

#### Entity 4: CostRecord

**Purpose**: Track usage and costs per tenant

**Attributes**:
- `record_id` (string): Unique identifier
- `tenant_id` (string): Tenant ownership
- `timestamp` (timestamp): Usage time
- `resource_type` (enum): llm_tokens|api_calls|voice_minutes
- `quantity` (number): Usage amount
- `cost_usd` (decimal): Calculated cost
- `metadata` (json): Additional details

**Relationships**:
- Belongs to Tenant

**Constraints**:
- Unique: record_id
- Required: All fields

#### Entity 5: Checkpoint

**Purpose**: Conversation state snapshot for recovery

**Attributes**:
- `checkpoint_id` (string): Unique identifier
- `conversation_id` (string): Parent conversation
- `graph_state` (json): Current graph position
- `conversation_state` (json): Application state
- `created_at` (timestamp): Checkpoint time

**Relationships**:
- Belongs to Conversation

**Constraints**:
- Unique: checkpoint_id
- Required: All fields

### Data Flow

```
User Message → WhatsApp → Kapso Webhook → Gateway → Router → Engine
                                                               ↓
Dashboard ← Memory Store ← State Update ← Tool Execution ← LLM Call
    ↑                                                          ↓
    └──────── Cost Monitor ← Usage Tracking ← Response → User
```

## API Contracts

### API 1: WhatsApp Webhook Handler

**Purpose**: Receive incoming WhatsApp messages from Kapso

**Request**:
```
Method: POST
Path: /api/webhooks/whatsapp
Headers:
  X-Kapso-Signature: {signature}
  Content-Type: application/json
Body:
  {
    "type": "message",
    "metadata": {
      "phone_number_id": "123456789",
      "message_id": "msg_abc123"
    },
    "message": {
      "from": "+1234567890",
      "text": "Hello agent",
      "timestamp": "2026-01-12T10:00:00Z"
    }
  }
```

**Response**:
```
Status: 200 OK
Body:
  {
    "status": "accepted"
  }
```

**Error Cases**:
- 401: Invalid signature - Webhook signature verification failed
- 404: Unknown tenant - Phone number not registered
- 429: Rate limited - Too many requests from same number
- 500: Server error - Internal processing failure

### API 2: Human Handoff Transfer

**Purpose**: Transfer conversation to human agent

**Request**:
```
Method: POST
Path: /api/handoff/transfer
Headers:
  Authorization: Bearer {internal_token}
Body:
  {
    "conversation_id": "conv_123",
    "reason": "customer_request",
    "priority": "high",
    "metadata": {
      "sentiment_score": -0.8,
      "failed_intents": 3
    }
  }
```

**Response**:
```
Status: 200 OK
Body:
  {
    "ticket_id": "ZENDESK-12345",
    "queue_position": 3,
    "estimated_wait": 180
  }
```

**Error Cases**:
- 400: Invalid conversation - Conversation not found or already transferred
- 503: Service unavailable - Helpdesk platform unreachable
- 507: No agents available - All agents offline

### API 3: Cost Usage Query

**Purpose**: Retrieve usage metrics and costs

**Request**:
```
Method: GET
Path: /api/costs/usage
Headers:
  Authorization: Bearer {admin_token}
Query:
  tenant_id=tenant_123
  start_date=2026-01-01
  end_date=2026-01-12
  group_by=day
```

**Response**:
```
Status: 200 OK
Body:
  {
    "tenant_id": "tenant_123",
    "period": {
      "start": "2026-01-01T00:00:00Z",
      "end": "2026-01-12T23:59:59Z"
    },
    "total_cost_usd": 45.67,
    "usage_by_day": [
      {
        "date": "2026-01-01",
        "llm_tokens": 50000,
        "api_calls": 200,
        "cost_usd": 4.50
      }
    ],
    "budget_status": {
      "daily_limit": 10.00,
      "monthly_limit": 300.00,
      "daily_used": 4.50,
      "monthly_used": 45.67
    }
  }
```

**Error Cases**:
- 400: Invalid date range - Start date after end date
- 401: Unauthorized - Invalid or missing token
- 404: Tenant not found - Unknown tenant ID

## Technology Decisions

### Decision 1: TypeScript for Type Safety

**Decision**: TypeScript as primary development language

**Rationale**:
- Reason 1: Compile-time type checking reduces runtime errors by 70%
- Reason 2: Superior IDE support with autocompletion improves developer productivity
- Reason 3: Zod integration provides runtime validation matching static types

**Trade-offs**:
- Advantage: Catch errors before deployment
- Disadvantage: Additional build step and learning curve

**Alternatives Considered**: 
- JavaScript: No type safety
- Python: Less mature async ecosystem for web services

### Decision 2: Graph-Based Conversation Orchestration

**Decision**: Directed graph for conversation flow management

**Rationale**:
- Reason 1: Visual representation matches business logic
- Reason 2: Supports complex branching and loops naturally
- Reason 3: State transitions are explicit and testable

**Trade-offs**:
- Advantage: Flexible flow control without code changes
- Disadvantage: More complex than linear scripts

**Alternatives Considered**:
- Linear scripts: Too rigid for complex conversations
- Rule engines: Difficult to visualize and debug

### Decision 3: Ollama for Local Development

**Decision**: Ollama as default local LLM provider

**Rationale**:
- Reason 1: Zero external dependencies for development
- Reason 2: Free and runs on standard hardware
- Reason 3: API compatible with production LLMs

**Trade-offs**:
- Advantage: Instant local testing without API keys
- Disadvantage: Lower quality than cloud LLMs

**Alternatives Considered**:
- Cloud LLMs only: Requires internet and costs money
- Mock LLM: Not realistic for testing

### Decision 4: Multi-Provider LLM Support

**Decision**: Abstract LLM interface supporting multiple providers

**Rationale**:
- Reason 1: Avoid vendor lock-in
- Reason 2: Cost optimization through model selection
- Reason 3: Fallback options for reliability

**Trade-offs**:
- Advantage: Flexibility to switch providers
- Disadvantage: Additional abstraction layer

**Alternatives Considered**:
- Single provider: Risk of service disruption
- Self-hosted only: Limited model quality

### Decision 5: Semantic Caching Strategy

**Decision**: Content-based cache using semantic similarity

**Rationale**:
- Reason 1: 15-30% cost reduction from cache hits
- Reason 2: Improved response times for common queries
- Reason 3: Works across paraphrased questions

**Trade-offs**:
- Advantage: Significant cost savings
- Disadvantage: Additional complexity and storage

**Alternatives Considered**:
- Exact match caching: Too low hit rate
- No caching: Higher operational costs

## Security Architecture

### Authentication

- **Method**: API Key authentication for external webhooks, JWT for internal services
- **Flow**: 
  1. Kapso webhooks verified using HMAC signature
  2. Internal services use short-lived JWT tokens
  3. Admin APIs require separate authentication

### Authorization

- **Model**: Tenant-based isolation with RBAC for administrators
- **Rules**: 
  - Tenants can only access their own data
  - Administrators have read access to all tenants
  - Write operations require explicit permissions

### Data Protection

- **At Rest**: AES-256 encryption for sensitive fields (API keys, conversation content)
- **In Transit**: TLS 1.2+ for all external connections
- **Secrets Management**: Environment variables for development, HashiCorp Vault or cloud KMS for production

## Deployment Architecture

### Environments

- **Development**: Local machine with Ollama, in-memory storage
- **Staging**: Cloud deployment with test WhatsApp numbers
- **Production**: Multi-region deployment with load balancing

### Infrastructure

```
┌─────────────────┐      ┌─────────────────┐      ┌─────────────────┐
│                 │      │                 │      │                 │
│  Load Balancer  │─────▶│   App Servers   │─────▶│    Database     │
│                 │      │   (Stateless)   │      │   (Primary)     │
└─────────────────┘      └─────────────────┘      └─────────────────┘
         │                        │                         │
         │                        │                         │
         ▼                        ▼                         ▼
┌─────────────────┐      ┌─────────────────┐      ┌─────────────────┐
│                 │      │                 │      │                 │
│      CDN        │      │  Cache Layer    │      │  Read Replicas  │
│                 │      │    (Redis)      │      │                 │
└─────────────────┘      └─────────────────┘      └─────────────────┘
```

## Non-Functional Requirements

### Performance

- **Target Response Time**: <500ms for text messages (P95)
- **Voice Response Time**: <500ms speech-to-response (P95)
- **Throughput**: 100 concurrent conversations per server
- **Concurrent Users**: 10,000 active conversations system-wide

### Scalability

- **Horizontal Scaling**: App servers scale based on CPU/memory
- **Vertical Scaling**: Database can scale to 64GB RAM
- **Bottlenecks**: LLM API rate limits (mitigated by caching)

### Reliability

- **Availability Target**: 99.9% uptime (43 minutes downtime/month)
- **Fault Tolerance**: Automatic failover for all components
- **Backup Strategy**: 
  - Continuous replication for database
  - Daily snapshots retained for 30 days
  - Point-in-time recovery to 5 minutes

## Development Guidelines

### Code Organization

```
whatsapp-agent/
├── src/
│   ├── components/
│   │   ├── gateways/      # External integrations
│   │   ├── engine/        # Core conversation logic
│   │   └── tools/         # Tool implementations
│   ├── services/
│   │   ├── tenant/        # Multi-tenancy
│   │   ├── memory/        # Storage abstraction
│   │   └── cost/          # Usage tracking
│   └── models/
│       ├── conversation.ts
│       ├── tenant.ts
│       └── message.ts
├── tests/
│   ├── unit/
│   ├── integration/
│   └── quality/
└── docs/
    ├── api/
    └── deployment/
```

### Testing Strategy

- **Unit Tests**: All business logic, especially tool execution and state management
- **Integration Tests**: API endpoints, external service integrations
- **E2E Tests**: Complete conversation flows including handoff and voice
- **Quality Tests**: LLM evaluation on regression dataset

### CI/CD Pipeline

1. **Lint and Type Check**: ESLint + TypeScript compiler
2. **Run Unit Tests**: Jest with coverage >80%
3. **Run Integration Tests**: Against test instances
4. **Quality Evaluation**: LLM-based evaluation on test conversations
5. **Build Docker Image**: Multi-stage build for production
6. **Deploy to Staging**: Automated deployment
7. **Run E2E Tests**: Against staging environment
8. **Deploy to Production**: Manual approval required

## Migration Strategy

For existing WhatsApp Business API users:

### Phase 1: Parallel Running

- Timeline: 2 weeks
- Scope: Run new system alongside existing
- Rollback Plan: Disable webhooks to revert

### Phase 2: Gradual Migration

- Timeline: 4 weeks
- Scope: Migrate tenants individually
- Rollback Plan: Per-tenant rollback capability

### Phase 3: Deprecation

- Timeline: 2 weeks
- Scope: Shut down old system
- Rollback Plan: Full data export available

## Monitoring and Observability

### Metrics

- **Business Metrics**: 
  - Messages per minute
  - Conversation completion rate
  - Human handoff rate
- **System Metrics**: 
  - CPU/Memory usage
  - Response time percentiles
  - Error rates by component
- **Application Metrics**: 
  - LLM token usage
  - Cache hit rates
  - Tool execution times

### Logging

- **Log Levels**: ERROR, WARN, INFO, DEBUG
- **Log Aggregation**: ELK stack or cloud logging service
- **Retention**: 
  - ERROR/WARN: 90 days
  - INFO: 30 days
  - DEBUG: 7 days

### Alerting

- **Critical Alerts**: 
  - Service down
  - Error rate >5%
  - Budget exceeded
- **Warning Alerts**: 
  - Response time degradation
  - High memory usage
  - Approaching budget limits

## Open Questions

- [ ] Should we implement message queue (Kafka/RabbitMQ) for webhook processing?
- [ ] What is the optimal checkpoint retention policy?
- [ ] Should we support custom LLM fine-tuning per tenant?
- [ ] How to handle GDPR data deletion requests efficiently?
- [ ] Should webhook endpoints be per-tenant or shared?

## Appendix

### Glossary

- **Checkpoint**: Snapshot of conversation state for recovery
- **Handoff**: Transfer from AI agent to human agent
- **Semantic Cache**: Content-based cache using similarity matching
- **Tenant**: Isolated customer instance within multi-tenant system

### References

- WhatsApp Business API Documentation: https://developers.facebook.com/docs/whatsapp
- Kapso Integration Guide: [Internal documentation]
- Pipecat Cloud Documentation: [Internal documentation]
- LLM Provider APIs: OpenAI, Anthropic documentation
