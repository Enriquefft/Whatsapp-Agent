# WhatsAgent: Product Requirements Document

**Purpose:** Canonical technical specification for WhatsAgent, a TypeScript library for deploying production-grade AI agents on WhatsApp.

**Audience:** Engineering teams, AI development assistants, technical stakeholders.

---

## 1. Executive Summary

WhatsAgent is an open-source TypeScript library enabling developers to deploy production-grade AI agents on WhatsApp with minimal configuration.

### Core Value Propositions

| Challenge | Solution | Benefit |
|-----------|----------|---------|
| Meta API complexity (webhooks, windows, templates) | Kapso abstracts all infrastructure | No direct Meta API work |
| Voice requires WebRTC expertise | Pipecat Cloud handles pipelines | Voice-ready with manual config |
| Expensive development (API costs from day one) | Ollama-first local development | Zero-API text dev |
| Fragile linear pipelines | Graph-based state machines | Checkpointing & recovery |
| No quality assurance | Built-in LLM-as-Judge evaluation | CI/CD quality gates |
| Duplicate logic for text vs voice | Channel-agnostic design | Single codebase |

---

## 2. Design Principles & API

### Principle 1: Ollama-First Development

Local development is the default for text agents—no API keys required.

```typescript
import { createWhatsAppAgent } from "whatsagent";
import { ollama } from "ollama-ai-provider";

const agent = createWhatsAppAgent({
  model: ollama("llama3.2"),
  systemPrompt: "You are a helpful assistant.",
});

await agent.simulator.chat("Hello!");
```

### Principle 2: Kapso-Native

Kapso is the exclusive WhatsApp layer. No direct Meta API.

```typescript
const agent = createWhatsAppAgent({
  kapso: {
    apiKey: process.env.KAPSO_API_KEY,
    // Handles: webhooks, conversations, contacts, queuing
  },
  model: anthropic("claude-sonnet-4-20250514"),
});
```

### Principle 3: Graph-Based Orchestration

Explicit state machines for complex workflows with checkpointing.

```typescript
const agent = createWhatsAppAgent({
  orchestration: {
    type: "graph",
    stateSchema: ConversationStateSchema,
    nodes: { classify, retrieve, generate, validate },
    edges: [
      { from: "START", to: "classify" },
      { from: "classify", to: "retrieve", when: (s) => s.needsContext },
      { from: "generate", to: "validate" },
      { from: "validate", to: "generate", when: (s) => !s.isValid },
      { from: "validate", to: "END", when: (s) => s.isValid },
    ],
    checkpointer: { provider: "redis" },
  },
});
```

### Principle 4: Voice as First-Class

Voice integrated through Pipecat Cloud with manual Kapso configuration.

```typescript
const agent = createWhatsAppAgent({
  voice: {
    enabled: true,
    voiceAgentId: process.env.KAPSO_VOICE_AGENT_ID,
    onIncomingCall: async (call) => ({ accept: true }),
  },
});
```

### Principle 5: Channel-Agnostic Logic

Same tools and logic work for text and voice. State persists across channels.

```typescript
const lookupOrder = defineTool({
  name: "lookup_order",
  parameters: z.object({ orderId: z.string() }),
  execute: async ({ orderId }, context) => {
    // context.channel === "text" | "voice"
    return await db.orders.findUnique({ where: { id: orderId } });
  },
});

const agent = createWhatsAppAgent({
  tools: [lookupOrder],
  channelPrompts: {
    text: "Use markdown formatting.",
    voice: "Keep responses under 50 words.",
  },
});
```

### Principle 6: Evaluation Built-In

Quality assurance using cloud LLM judges (required for reliable correlation with human judgment).

```typescript
import { createEvaluator } from "@whatsagent/evals";

const evaluator = createEvaluator({
  agent,
  judgeModel: anthropic("claude-sonnet-4-20250514"), // Cloud model required
  metrics: ["relevance", "faithfulness", "toxicity"],
  datasets: { regression: "./datasets/regression.json" },
});

const results = await evaluator.run("regression");
if (results.score < 0.85) process.exit(1);
```

---

## 3. Target Users

| Persona | Context | Key Needs | Success Criteria |
|---------|---------|-----------|------------------|
| **Startup Developer** | Full-stack dev at Series A building support automation | Start without API costs, simple integration, deploy in days | First local agent < 2h, production < 1 day, 1000+ conv/day |
| **Enterprise Platform Engineer** | Leads conversational AI at multinational retailer | Standardize deployment, pre-production testing, multi-tenant | Deployment 2 weeks → 2 days, 95%+ eval scores, 10+ tenants |
| **AI/ML Engineer** | Specializes in LangGraph and RAG pipelines | Focus on logic not infra, local workflow, rapid experimentation | 90% less infra code, replay production conversations |

---

## 4. Technical Architecture

### System Overview

```
┌─────────────────────────────────────────────────────┐
│                    WhatsApp                          │
│            (Text Messages + Voice Calls)             │
└────────────────────┬────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────┐
│                    Kapso                             │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐            │
│  │ Webhooks │ │Conversa- │ │ Contacts │            │
│  │& Signing │ │  tions   │ │& Metadata│            │
│  └──────────┘ └──────────┘ └──────────┘            │
└────────────────────┬────────────────────────────────┘
                     │
        ┌────────────┼────────────┐
        │            │            │
        ▼            ▼            ▼
┌─────────────┐ ┌─────────┐ ┌─────────────┐
│  Framework  │ │ Pipecat │ │   Local     │
│   Adapter   │ │  Cloud  │ │ Simulator   │
└──────┬──────┘ └────┬────┘ └──────┬──────┘
       │             │             │
       └─────────────┼─────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────┐
│                WhatsAgent Core                       │
│  ┌────────────────────────────────────────────┐    │
│  │        Graph Orchestrator                   │    │
│  │  State│Nodes│Edges│Checkpointer│Recovery   │    │
│  └────────────────────────────────────────────┘    │
│  ┌──────┐ ┌──────┐ ┌──────────┐ ┌──────┐          │
│  │Tools │ │Memory│ │Guardrails│ │Flows │          │
│  └──────┘ └──────┘ └──────────┘ └──────┘          │
│  ┌────────────────────────────────────────────┐    │
│  │      Channel Abstraction Layer              │    │
│  │  Text Handler │ Voice Handler │ Unified     │    │
│  └────────────────────────────────────────────┘    │
└────────────────────┬────────────────────────────────┘
                     │
        ┌────────────┼────────────┐
        ▼            ▼            ▼
┌──────────┐  ┌──────────┐  ┌──────────┐
│   LLM    │  │  Memory  │  │   MCP    │
│Providers │  │Providers │  │ Servers  │
└──────────┘  └──────────┘  └──────────┘
```

### Development vs Production Modes

| Aspect | Development | Production |
|--------|-------------|------------|
| LLM | Ollama (local) | Claude/GPT/Gemini |
| WhatsApp | Local simulator | Kapso |
| Voice | Pipecat local + browser mic | Pipecat Cloud + Kapso |
| Memory | In-memory | Redis/PostgreSQL |
| API Keys | None required | Required |
| Offline | ✅ Capable | ❌ |

### Voice Call Flow

**Setup Requirements:**
1. Deploy Pipecat agent: `pcc deploy my-voice-agent IMAGE_TAG`
2. Create voice agent in Kapso dashboard
3. Assign WhatsApp phone number to voice agent
4. Configure Pipecat credentials in Kapso

**Runtime Flow:**
1. User initiates WhatsApp call → Meta webhook to Kapso
2. Kapso identifies voice agent → calls Pipecat Cloud
3. Pipecat handles STT/LLM/TTS pipeline
4. WhatsAgent receives call context and manages state

**Channel Continuity:** Same `conversationId` used for text and voice. User can start in text, call, then continue in text—agent remembers all interactions.

---

## 5. Core Components

### 5.1 Graph Orchestrator

**State Schema:**

```typescript
const ConversationStateSchema = z.object({
  messages: z.array(MessageSchema),
  currentNode: z.string(),
  intent: z.string().nullable(),
  entities: z.record(z.unknown()),
  context: z.array(DocumentSchema),
  isValid: z.boolean().optional(),
  validationAttempts: z.number().default(0),
  userId: z.string(),
  conversationId: z.string(),
  channel: z.enum(["text", "voice"]),
  startedAt: z.date(),
  checkpointId: z.string().optional(),
});
```

**Reducers:**

```typescript
const stateReducers = {
  messages: (current, update) => [...current, ...update], // Append
  context: (current, update) => update, // Replace
  entities: (current, update) => ({ ...current, ...update }), // Merge
  validationAttempts: (current, update) => current + update, // Increment
};
```

**Execution:** Message → Load State → Validate Schema → Execute Node → Apply Reducers → Checkpoint → Evaluate Edges → Next Node or END

### 5.2 Kapso Client

**Available Operations:**

| Category | Operations |
|----------|------------|
| Messages | sendText, sendImage, sendVideo, sendAudio, sendDocument, sendSticker, sendLocation, sendContacts, sendReaction, sendTemplate, markRead |
| Interactive | sendInteractiveButtons, sendInteractiveList, sendInteractiveCtaUrl, sendInteractiveFlow, sendInteractiveCatalogMessage |
| Kapso-only | conversations.list/get, contacts.list/get/update, messages.query/listByConversation, calls.list/get/performAction |
| Media | upload, get, delete, download |
| Templates | list, create, delete |
| Flows | list, create, get, update, delete, publish, deploy |

**Multi-Tenant Architecture:**

```typescript
const agent = createWhatsAppAgent({
  kapso: { apiKey: process.env.KAPSO_API_KEY },

  resolveTenant: async (webhook) => {
    const phoneNumberId = webhook.entry[0]?.changes[0]?.value?.metadata?.phone_number_id;
    return await db.tenants.findUnique({ where: { phoneNumberId } });
  },

  tenantConfig: (tenant) => ({
    systemPrompt: tenant.customSystemPrompt,
    tools: getTenantTools(tenant.id),
    memory: { provider: "redis", prefix: `tenant:${tenant.id}:` },
  }),
});
```

### 5.3 Voice System

```typescript
const agent = createWhatsAppAgent({
  voice: {
    enabled: true,
    voiceAgentId: process.env.KAPSO_VOICE_AGENT_ID,

    onIncomingCall: async (call, context) => {
      if (await isBusinessHours()) {
        return { accept: true, greeting: "Hello!" };
      }
      return { accept: false, followUp: { type: "text", message: "We're closed." } };
    },

    onCallEnd: async (call, transcript) => {
      await saveTranscript(call.id, transcript);
      const summary = await summarize(transcript);
      await agent.send({ to: call.contact.waId, text: summary });
    },
  },
});
```

**Local Voice Testing:** Tests agent logic (not WhatsApp integration):

```typescript
voice: {
  provider: "pipecat-local",
  localConfig: {
    stt: { provider: "whisper-local", model: "base" },
    tts: { provider: "mlx-audio", voice: "marvis-tts-250m" },
    testInterface: { type: "web", port: 7860 },
  },
}
```

### 5.4 Local Simulator

```typescript
// CLI mode
await agent.simulator.startCLI();

// Programmatic
const response = await agent.simulator.chat("Hello!");
const conversation = agent.simulator.createConversation();

// WhatsApp features
await agent.simulator.sendImage("./test.jpg");
await agent.simulator.sendLocation({ lat: 40.7128, lng: -74.0060 });
await agent.simulator.sendButton("confirm", { id: "123" });
```

**Development Server:**

```bash
npx whatsagent dev --simulator --voice

# Local:          http://localhost:3000
# Text Simulator: http://localhost:3000/simulator
# Voice Testing:  http://localhost:7860
```

---

## 6. Feature Specifications

### 6.1 Memory Management

**Providers:**

| Provider | Use Case | Package |
|----------|----------|---------|
| In-Memory | Development | Built-in |
| Redis | Production (ephemeral) | `@whatsagent/memory-redis` |
| PostgreSQL | Production (durable) | `@whatsagent/memory-postgres` |
| Upstash | Serverless | `@whatsagent/memory-upstash` |
| Drizzle | Type-safe ORM | `@whatsagent/memory-drizzle` |

**Context Window Management:**

```typescript
memory: {
  provider: "redis",
  contextWindow: {
    maxTokens: 8000,
    strategy: "summarize", // "truncate" | "summarize" | "sliding"
    summarizer: {
      model: ollama("llama3.2"),
      triggerAt: 6000,
      keepRecent: 5,
    },
  },
}
```

### 6.2 Guardrails

```typescript
guardrails: {
  input: {
    maxLength: 2000,
    pii: { detect: ["credit_card", "ssn"], action: "redact" },
    promptInjection: { enabled: true, action: "block" },
    custom: [{
      name: "language-check",
      validate: async (input) => ["en", "es"].includes(await detectLanguage(input)),
      onFail: "Please message in English or Spanish.",
    }],
  },
  output: {
    maxLength: 1000,
    maxLengthVoice: 200,
    toxicity: { enabled: true, threshold: 0.7, action: "regenerate" },
    topics: { allowed: ["support"], blocked: ["politics"] },
    competitors: { names: ["CompetitorA"], action: "remove" },
    jailbreak: { detectRoleplay: true, detectOverride: true },
  },
}
```

### 6.3 RAG Integration

```typescript
rag: {
  vectorStore: { provider: "pinecone", config: { apiKey: "...", index: "kb" } },
  retrieval: {
    topK: 5,
    scoreThreshold: 0.7,
    reranker: { enabled: true, provider: "cohere", topN: 3 },
    hybrid: { enabled: true, alpha: 0.5 },
  },
  embedding: { provider: "openai", model: "text-embedding-3-small" },
  citations: { enabled: true, format: "inline", includeSnippets: true },
}
```

### 6.4 Human Handoff

```typescript
handoff: {
  enabled: true,
  triggers: [
    { type: "keyword", keywords: ["human", "agent"] },
    { type: "sentiment", threshold: -0.7 },
    { type: "failures", count: 3, window: "5m" },
    { type: "confidence", threshold: 0.5, consecutive: 2 },
    { type: "custom", check: async (ctx) => ctx.metadata.orderValue > 1000 && ctx.intent === "complaint" },
  ],
  queue: {
    provider: "zendesk",
    config: { subdomain: "company", token: "..." },
    routing: async (conv) => conv.metadata.tier === "vip"
      ? { queue: "vip-support", priority: "high" }
      : { queue: "general-support" },
  },
  voiceHandoff: {
    enabled: true,
    transferTo: "sip:support@company.com",
    holdMusic: { enabled: true, url: "https://cdn.com/hold.mp3" },
  },
}
```

### 6.5 Conversation Flows

```typescript
import { createFlow } from "whatsagent/flows";

const appointmentFlow = createFlow({
  id: "book-appointment",
  trigger: { intents: ["book_appointment"], keywords: ["appointment"] },
})
  .step("service", {
    message: "What service?",
    inputType: "list",
    options: [
      { id: "haircut", title: "Haircut", description: "$25" },
      { id: "coloring", title: "Coloring", description: "$80" },
    ],
  })
  .step("date", {
    message: (ctx) => `When would you like your ${ctx.data.service}?`,
    validate: z.string().regex(/\d{4}-\d{2}-\d{2}/),
    retryMessage: "Please use YYYY-MM-DD format.",
  })
  .step("confirm", {
    message: (ctx) => `Confirm: ${ctx.data.service} on ${ctx.data.date}`,
    type: "buttons",
    buttons: [{ id: "yes", title: "✓ Confirm" }, { id: "no", title: "✗ Cancel" }],
    onInput: async (input, ctx) => {
      if (input === "yes") {
        ctx.data.confirmationId = (await createBooking(ctx.data)).id;
        return { complete: true };
      }
      return { abandon: true };
    },
  })
  .onComplete((ctx) => `Confirmed! #${ctx.data.confirmationId}`)
  .onAbandon(() => "No problem!");
```

### 6.6 Observability

```typescript
observability: {
  logging: { level: "info", format: "json", redact: ["phoneNumber", "email"] },
  tracing: {
    enabled: true,
    provider: "opentelemetry",
    exporter: { type: "otlp", endpoint: process.env.OTEL_ENDPOINT },
  },
  langfuse: {
    enabled: true,
    publicKey: process.env.LANGFUSE_PUBLIC_KEY,
    secretKey: process.env.LANGFUSE_SECRET_KEY,
  },
  metrics: {
    enabled: true,
    provider: "prometheus",
    port: 9090,
  },
  drift: {
    enabled: true,
    baseline: "./baselines/v1.json",
    metrics: ["response_length", "sentiment"],
    alertThreshold: 0.15,
    onDrift: async (metric, deviation) => await alertSlack(`Drift: ${metric} deviated ${deviation}`),
  },
}
```

### 6.7 Cost Controls

```typescript
costs: {
  budget: { daily: 100, monthly: 2000, perUser: 5, perConversation: 2 },
  tracking: { byUser: true, byConversation: true, byChannel: true },
  fallback: { threshold: 0.8, model: ollama("llama3.2") },
  caching: {
    semantic: { enabled: true, provider: "redis", similarityThreshold: 0.95, ttl: "1h" },
  },
  onBudgetExceeded: async () => "High demand. Please try again later.",
}
```

---

## 7. Evaluation Framework

### Why Cloud LLM Judges?

Local models (Llama 3.2) show poor correlation with human judgment. Cloud models achieve 80%+ correlation. Cost is ~$0.01-0.05 per evaluation—negligible compared to catching production issues.

### Configuration

```typescript
const evaluator = createEvaluator({
  agent,
  judgeModel: anthropic("claude-sonnet-4-20250514"), // Required: cloud model

  metrics: [
    metrics.relevance(),
    metrics.faithfulness(),
    metrics.hallucination(),
    metrics.toxicity(),
    metrics.responseTime({ maxMs: 3000 }),
    metrics.custom({
      name: "brand-voice",
      prompt: `Rate brand voice alignment (1-5). Brand: Friendly, helpful, concise.`,
      parseScore: (output) => parseInt(output) / 5,
    }),
  ],

  datasets: {
    golden: "./datasets/golden.json",
    regression: "./datasets/regression.json",
  },

  sampling: { rate: 0.05, strategy: "random" },
  cache: { enabled: true, ttl: "24h" },
});
```

### Built-in Metrics

| Metric | Method | Description |
|--------|--------|-------------|
| Relevance | LLM-as-Judge | Response addresses query |
| Faithfulness | LLM-as-Judge | Grounded in context |
| Hallucination | LLM-as-Judge | False claims detected |
| Toxicity | Classifier | Harmful content |
| Response Time | Timer | Time to first response |
| Tool Accuracy | Rule-based | Correct tool calls |

### Simulation Testing

```typescript
const simulator = simulation.create({
  agent,
  personas: [
    { name: "Frustrated Customer", traits: ["impatient", "uses-caps"], goals: ["get-refund"] },
    { name: "New User", traits: ["polite", "asks-questions"], goals: ["understand-product"] },
  ],
  scenarios: ["order-tracking", "refund-request", "product-inquiry"],
});

const results = await simulator.run({
  conversationsPerScenario: 100,
  maxTurns: 20,
  metrics: ["resolution_rate", "handoff_rate", "satisfaction"],
});
```

### CI/CD Integration

```typescript
// test/evaluation.test.ts
const results = await evaluator.run("regression", { parallel: true });
if (results.metrics.relevance < 0.85) process.exit(1);
if (results.metrics.hallucination > 0.05) process.exit(1);
```

```yaml
# .github/workflows/test.yml
- name: Run evaluations
  run: npm run eval
  env:
    ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}
```

---

## 8. Complete Example

```typescript
import { createWhatsAppAgent, defineTool } from "whatsagent";
import { anthropic } from "@ai-sdk/anthropic";
import { ollama } from "ollama-ai-provider";
import { z } from "zod";

const lookupOrder = defineTool({
  name: "lookup_order",
  description: "Look up order status",
  parameters: z.object({ orderId: z.string() }),
  execute: async ({ orderId }) => {
    return await db.orders.findUnique({ where: { id: orderId } }) || { error: "Order not found" };
  },
});

const agent = createWhatsAppAgent({
  // Model: Ollama for dev, Claude for prod
  model: process.env.NODE_ENV === "production"
    ? anthropic("claude-sonnet-4-20250514")
    : ollama("llama3.2"),

  // Kapso (production only)
  kapso: process.env.KAPSO_API_KEY ? { apiKey: process.env.KAPSO_API_KEY } : undefined,

  // Voice (production only)
  voice: process.env.KAPSO_VOICE_AGENT_ID ? {
    enabled: true,
    voiceAgentId: process.env.KAPSO_VOICE_AGENT_ID,
    onIncomingCall: async () => ({ accept: true }),
  } : undefined,

  systemPrompt: "You are a customer support agent. Be concise and helpful.",
  tools: [lookupOrder],

  orchestration: {
    type: "graph",
    stateSchema: ConversationStateSchema,
    nodes: { classify, lookup, respond },
    edges: [
      { from: "START", to: "classify" },
      { from: "classify", to: "lookup", when: (s) => s.intent === "order_status" },
      { from: "lookup", to: "respond" },
    ],
    checkpointer: { provider: process.env.REDIS_URL ? "redis" : "memory" },
  },

  memory: {
    provider: process.env.REDIS_URL ? "redis" : "memory",
    contextWindow: { maxTokens: 4000, strategy: "summarize" },
  },

  guardrails: {
    input: { maxLength: 2000, pii: { detect: ["credit_card"], action: "redact" } },
    output: { maxLength: 1000, toxicity: { enabled: true } },
  },

  observability: {
    langfuse: process.env.LANGFUSE_PUBLIC_KEY ? { publicKey: process.env.LANGFUSE_PUBLIC_KEY } : undefined,
  },
});

export { agent };
```

### Framework Adapters

```typescript
// Next.js App Router
export const { GET, POST } = agent.handlers.nextjs();

// Hono
app.route("/api/whatsapp", agent.handlers.hono());

// Elysia
new Elysia().use(agent.handlers.elysia("/api/whatsapp"));

// Fastify
fastify.register(agent.handlers.fastify(), { prefix: "/api/whatsapp" });

// Express
app.use("/api/whatsapp", agent.handlers.express());

// Web Standard (Deno, Bun, Cloudflare Workers)
export default { fetch: agent.handlers.web().fetch };
```

---

## 9. Package Structure

```
whatsagent/
├── packages/
│   ├── core/                    # whatsagent
│   │   ├── orchestration/       # Graph, state, checkpointing
│   │   ├── kapso/               # Kapso client
│   │   ├── voice/               # Pipecat integration
│   │   ├── llm/                 # LLM providers
│   │   ├── tools/               # Tool registry, MCP
│   │   ├── memory/              # Memory interface
│   │   ├── guardrails/          # Input/output validation
│   │   ├── rag/                 # RAG integration
│   │   ├── flows/               # Conversation flows
│   │   ├── handoff/             # Human handoff
│   │   ├── observability/       # Logging, tracing, metrics
│   │   └── simulator/           # Local testing
│   │
│   ├── adapters/                # @whatsagent/{nextjs,hono,elysia,fastify,express,web}
│   ├── memory/                  # @whatsagent/memory-{redis,postgres,upstash,drizzle}
│   ├── vector/                  # @whatsagent/vector-{pinecone,chroma,qdrant,pgvector}
│   ├── handoff/                 # @whatsagent/handoff-{zendesk,intercom,freshdesk}
│   ├── evals/                   # @whatsagent/evals
│   └── testing/                 # @whatsagent/testing
│
├── cli/                         # whatsagent CLI (dev, eval, init)
└── examples/                    # local-dev, nextjs-basic, nextjs-voice, multi-tenant
```

---

## 10. Integration Reference

### Kapso

| Feature | Kapso Handles | WhatsAgent Uses |
|---------|---------------|-----------------|
| Webhook verification | ✅ Automatic | Receive parsed events |
| Message sending | ✅ Queuing, retry | Simple send API |
| Conversations | ✅ Window tracking | Query history |
| Voice routing | ✅ To Pipecat (manual setup) | Receive call events |
| Multi-tenant | ✅ Via phone configs | Per-tenant config |

### Pipecat Voice Components

| Component | Options |
|-----------|---------|
| STT | Deepgram, Whisper, AssemblyAI, Google |
| TTS | Cartesia, ElevenLabs, PlayHT, OpenAI |
| S2S | gpt-4o-realtime-preview, Gemini Live |
| VAD | Silero (default) |

### LLM Providers (via Vercel AI SDK)

| Provider | Local Dev | Production |
|----------|-----------|------------|
| Ollama | ✅ Primary | Cost fallback |
| Anthropic | — | Claude models |
| OpenAI | — | GPT models |
| Google | — | Gemini models |

---

## 11. Pricing Reference

### Meta Charges

| Message Type | Cost |
|--------------|------|
| Marketing templates | $0.005-0.10/msg (country-dependent) |
| Utility templates | $0.001-0.05/msg |
| Authentication templates | $0.001-0.02/msg |
| Non-template (within 24h CSW) | FREE |
| Utility templates (within CSW) | FREE |

### Kapso Tiers

| Tier | Messages/Month | Phone Numbers |
|------|----------------|---------------|
| Free | 2,000 | 1 |
| Pro | 100,000 | 3 |

### Example Monthly Cost (1,000 conv/day, 5 msgs each)

- Kapso Pro: Platform fee
- Meta templates: ~$50-200 (if using marketing)
- Meta non-template: $0 (within CSW)
- LLM (Claude): ~$200-500
- **Total:** $250-700/month (excluding voice)

---

## 12. Requirements & Success Metrics

### Performance Targets

| Metric | Target |
|--------|--------|
| Webhook acknowledgment | < 500ms P99 |
| Text response (Ollama) | < 2s P95 |
| Text response (Claude) | < 5s P95 |
| Voice latency | < 500ms P95 |
| Checkpoint save | < 50ms P99 |
| Throughput | 1000 msg/s per instance |
| Message processing success | 99.9% |

### Developer Experience Targets

| Metric | Target |
|--------|--------|
| Time to first local message | < 5 minutes |
| Time to production | < 4 hours |
| Local test suite (100 tests) | < 30 seconds |
| Documentation coverage | 100% public APIs |

### Adoption Targets

| Metric | 6 Months | 12 Months |
|--------|----------|-----------|
| GitHub Stars | 2,000 | 8,000 |
| npm Weekly Downloads | 1,000 | 10,000 |
| Active Deployments | 200 | 2,000 |

---

## 13. Security

### Data Protection

```typescript
privacy: {
  pii: { detect: ["credit_card", "ssn", "phone"], action: "redact", logRedacted: false },
  retention: { conversations: "90d", checkpoints: "7d", analytics: "1y" },
  gdpr: { exportEndpoint: "/api/gdpr/export", deleteEndpoint: "/api/gdpr/delete" },
}
```

### Prompt Security

- Instruction isolation (system prompt separation)
- Prompt injection detection
- Output validation
- Jailbreak detection
- Canary token support

---

## 14. Implementation Roadmap

### Phase 1: Foundation (Weeks 1-6)
- Graph orchestrator, state schemas, reducers
- Kapso + Ollama integration
- Simulator (CLI + web)
- Adapters: Next.js, Hono, Express
- **Exit:** Build/test text agent locally, deploy via Kapso in < 5 min

### Phase 2: Voice & Evaluation (Weeks 7-12)
- Pipecat integration + local voice testing
- LLM-as-Judge framework with cloud judges
- Built-in metrics + simulation testing
- CI/CD quality gates
- **Exit:** Voice agents E2E, evaluation in CI

### Phase 3: Production Hardening (Weeks 13-18)
- Checkpointing, recovery, drift detection
- Cost controls, semantic caching, rate limiting
- Langfuse, OpenTelemetry, Prometheus integration
- **Exit:** Production-grade reliability + observability

### Phase 4: Ecosystem (Weeks 19-24)
- Additional providers (Upstash, Drizzle, Pinecone, Zendesk)
- CLI enhancements, hot reload
- Documentation, migration guides, tutorials
- **Exit:** Full ecosystem, excellent DX

---

## Appendix: Glossary

| Term | Definition |
|------|------------|
| **Kapso** | WhatsApp API abstraction (exclusive connectivity provider) |
| **Pipecat** | Voice AI framework for real-time conversations |
| **Pipecat Cloud** | Managed Pipecat deployment platform |
| **Ollama** | Local LLM runtime for zero-API development |
| **Graph Orchestrator** | LangGraph-style state machine execution |
| **Checkpointing** | Saving agent state for recovery/debugging |
| **Reducer** | Function defining state update merge behavior |
| **LLM-as-Judge** | Cloud LLMs evaluating agent responses |
| **CSW** | Customer Service Window (24h free messaging) |

---

## References

- [Kapso Documentation](https://docs.kapso.ai)
- [Pipecat Documentation](https://docs.pipecat.ai)
- [Ollama](https://ollama.com)
- [Vercel AI SDK](https://sdk.vercel.ai)
- [LangGraph Concepts](https://langchain-ai.github.io/langgraph/)

---

**END OF DOCUMENT**
