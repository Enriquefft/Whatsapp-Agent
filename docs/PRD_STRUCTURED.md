# Structured Product Requirements Document

## Project Title
WhatsAgent: TypeScript Library for Production-Grade AI Agents on WhatsApp

## Audiences

### Startup Developer
- **Role**: Full-stack developer at early-stage companies building conversational AI features
- **Needs**: Zero-cost local development, minimal API complexity, rapid deployment capability
- **Technical Level**: Intermediate

### Enterprise Platform Engineer
- **Role**: Technical lead responsible for deploying and maintaining conversational AI infrastructure
- **Needs**: Standardized deployment patterns, multi-tenant architecture, pre-production testing capabilities
- **Technical Level**: Advanced

### AI/ML Engineer
- **Role**: Specialist focused on building LangGraph pipelines and RAG systems
- **Needs**: Focus on agent logic without infrastructure overhead, local development workflow, production replay capability
- **Technical Level**: Advanced

### Development Team Using Framework
- **Role**: Engineering team integrating WhatsAgent into existing applications
- **Needs**: Framework-specific adapters, clear integration patterns, type safety
- **Technical Level**: Intermediate to Advanced

## Jobs To Be Done

1. **Develop WhatsApp AI Agents Without API Costs**
   - **When**: Starting a new conversational AI project
   - **I want to**: Build and test agents locally without cloud dependencies
   - **So I can**: Iterate quickly without incurring costs or managing API keys

2. **Deploy Production WhatsApp Agents**
   - **When**: Ready to serve real users on WhatsApp
   - **I want to**: Deploy my locally-tested agent to production with minimal changes
   - **So I can**: Go live quickly with confidence in behavior consistency

3. **Handle Complex Conversation Flows**
   - **When**: Building agents that require multi-step workflows
   - **I want to**: Define explicit state machines with checkpointing
   - **So I can**: Ensure reliability and enable conversation recovery

4. **Ensure Agent Quality**
   - **When**: Before deploying updates or during development
   - **I want to**: Automatically evaluate agent responses against quality metrics
   - **So I can**: Maintain consistent quality and catch regressions

5. **Support Voice and Text Channels**
   - **When**: Users want to interact via voice calls or text messages
   - **I want to**: Use the same agent logic across both channels
   - **So I can**: Provide seamless omnichannel experience

6. **Manage Multiple Customer Deployments**
   - **When**: Serving multiple tenants with different configurations
   - **I want to**: Deploy one codebase with per-tenant customization
   - **So I can**: Scale efficiently across customers

## Activities

### Activity 1: Set Up Local Development Environment

**Priority**: High

**Description**: Initialize a WhatsAgent project with Ollama for zero-API local development

**Acceptance Criteria**:
- [ ] Developer can create a new WhatsAgent project using CLI or manual setup
- [ ] Agent responds to messages using local Ollama model without any API keys
- [ ] Local simulator provides WhatsApp-like interface for testing
- [ ] First working agent achieved in under 5 minutes
- [ ] TypeScript types provide full IDE support

### Activity 2: Build Conversation Logic

**Priority**: High

**Description**: Implement agent behavior using tools, memory, and orchestration

**Acceptance Criteria**:
- [ ] Tools can be defined with Zod schemas and execute with type safety
- [ ] Memory persists across conversation turns
- [ ] Graph orchestration supports branching logic with state management
- [ ] State schemas are validated at runtime
- [ ] Checkpointing saves conversation state for recovery

### Activity 3: Test Agent Quality

**Priority**: High

**Description**: Evaluate agent responses using LLM-as-Judge framework

**Acceptance Criteria**:
- [ ] Cloud LLM judges evaluate responses for relevance, faithfulness, and toxicity
- [ ] Custom metrics can be defined with prompts and scoring functions
- [ ] Evaluation results correlate >80% with human judgment
- [ ] CI/CD integration fails builds when quality thresholds not met
- [ ] Regression datasets prevent quality degradation

### Activity 4: Deploy to Production

**Priority**: High

**Description**: Deploy agent to WhatsApp via Kapso integration

**Acceptance Criteria**:
- [ ] Agent connects to Kapso with single API key configuration
- [ ] All WhatsApp message types supported (text, media, interactive)
- [ ] Webhook processing acknowledges within 500ms P99
- [ ] Production deployment completed in under 4 hours
- [ ] Framework adapters work with Next.js, Hono, Express, and others

### Activity 5: Handle Voice Calls

**Priority**: Medium

**Description**: Enable voice conversations through WhatsApp calls

**Acceptance Criteria**:
- [ ] Voice calls route through Pipecat Cloud (requires manual Kapso setup)
- [ ] Same agent logic handles both text and voice channels
- [ ] Voice responses maintain sub-500ms latency P95
- [ ] Conversation state persists across channel switches
- [ ] Call transcripts are saved and accessible

### Activity 6: Monitor and Control Costs

**Priority**: Medium

**Description**: Track usage and implement cost control measures

**Acceptance Criteria**:
- [ ] Usage tracked per user, conversation, and channel
- [ ] Daily and monthly budget limits enforced
- [ ] Automatic fallback to cheaper models when approaching limits
- [ ] Semantic caching reduces duplicate LLM calls
- [ ] Cost dashboards provide real-time visibility

### Activity 7: Implement Multi-Tenant Support

**Priority**: Medium

**Description**: Configure per-tenant customization for multiple deployments

**Acceptance Criteria**:
- [ ] Single deployment serves multiple WhatsApp phone numbers
- [ ] Each tenant has isolated memory and configuration
- [ ] Tenant resolution happens automatically from webhook data
- [ ] Custom system prompts and tools per tenant
- [ ] 10+ tenants supported per instance

### Activity 8: Integrate Human Handoff

**Priority**: Low

**Description**: Transfer conversations to human agents when needed

**Acceptance Criteria**:
- [ ] Configurable triggers initiate handoff (keywords, sentiment, failures)
- [ ] Integration with Zendesk, Intercom, or Freshdesk
- [ ] Context and conversation history passed to human agent
- [ ] Voice calls can transfer to SIP endpoints
- [ ] Queue routing based on customer tier or issue type

## Out of Scope

- Direct Meta WhatsApp API integration (Kapso is the exclusive connectivity layer)
- WhatsApp Business account creation or phone number provisioning
- Custom STT/TTS model training or deployment
- Building LLM models or fine-tuning
- Real-time collaborative editing of agent configurations
- Visual flow builders or no-code interfaces
- Native mobile SDKs
- On-premise deployment options
- HIPAA compliance features
- Custom Kapso feature development

## Assumptions

- Developers have basic TypeScript/JavaScript knowledge
- Ollama can be installed on developer machines
- Production deployments have internet connectivity
- Kapso account and WhatsApp Business verification completed separately
- Cloud LLM API keys available for production use
- Redis or PostgreSQL available for production memory/checkpointing
- Developers responsible for Pipecat voice agent setup in Kapso dashboard
- Meta CSW (Customer Service Window) rules understood by implementers

## Open Questions

- Specific SLA requirements for webhook processing beyond 500ms P99 target
- Detailed requirements for GDPR compliance implementation
- Whether to support additional LLM providers beyond those in Vercel AI SDK
- Specific integrations needed for enterprise SSO/authentication
- Requirements for agent version management and rollback capabilities
- Need for built-in A/B testing framework for agent variations
- Support requirements for WhatsApp Flows or Catalog integration
