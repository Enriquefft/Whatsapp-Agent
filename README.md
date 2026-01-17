# WhatsAgent Core Library

> TypeScript library for deploying production-grade AI agents on WhatsApp

[![CI](https://github.com/whatsagent/whatsagent/workflows/CI/badge.svg)](https://github.com/whatsagent/whatsagent/actions)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

## Features

- 🦙 **Ollama-First Development** - Zero API costs for local development
- 📱 **Kapso-Native** - Exclusive WhatsApp connectivity provider
- 🔄 **Graph-Based Orchestration** - State machines with checkpointing
- 🎤 **Voice Integration** - Seamless voice call handling via Pipecat Cloud
- ✅ **Built-in Evaluation** - LLM-as-Judge quality metrics
- 🔌 **Extensible** - Pluggable providers for memory, vector stores, and frameworks

## Quick Start

### Prerequisites

1. **Install Ollama** and start the server:
   ```bash
   # Install Ollama (https://ollama.com)
   ollama pull llama3.2
   ollama serve
   ```

2. **Clone and install**:
   ```bash
   git clone https://github.com/whatsagent/whatsagent.git
   cd whatsagent
   npm install
   ```

### Try the Examples

**CLI Simulator** (Customer support agent):
```bash
npm run example:cli
# Try: "What's the status of order ORD-123?"
```

**Web Simulator** (Restaurant booking agent):
```bash
npm run example:web
# Open http://localhost:3000
```

See [examples/README.md](./examples/README.md) for detailed usage.

### Create Your Own Agent

```typescript
import { createWhatsAppAgent, defineTool } from "whatsagent";
import { ollama } from "ollama-ai-provider";
import { z } from "zod";

// Define custom tools
const myTool = defineTool({
  name: "my_tool",
  description: "Does something useful",
  parameters: z.object({
    input: z.string(),
  }),
  execute: async ({ input }) => {
    return { result: `Processed: ${input}` };
  },
});

// Create agent
const agent = createWhatsAppAgent({
  model: ollama("llama3.2"),
  systemPrompt: "You are a helpful assistant.",
  tools: [myTool],
});

// Start local simulator
await agent.simulator.startCLI();
```

**Time to first message**: < 5 minutes

## Graph-Based Workflows

WhatsAgent supports advanced multi-step conversation flows using graph orchestration. Graph mode enables complex workflows with state management, conditional routing, and automatic recovery.

### When to Use Graph Mode

**Use Graph Mode for:**
- ✅ Multi-step workflows (classify → retrieve → generate)
- ✅ Conditional routing based on user intent or context
- ✅ State persistence and conversation recovery
- ✅ Validation loops with retry logic
- ✅ Human handoff escalation paths
- ✅ RAG pipelines with multiple retrieval strategies

**Use Simple Mode for:**
- ✅ Basic Q&A and conversational interfaces
- ✅ Single-shot responses
- ✅ Straightforward tool-calling workflows

### Simple vs Graph Mode Comparison

| Feature | Simple Mode | Graph Mode |
|---------|-------------|------------|
| **Execution** | Single LLM call | Multi-node workflow |
| **State Management** | Message history only | Custom state + checkpoints |
| **Routing** | Linear | Conditional branching |
| **Recovery** | Not available | Automatic from checkpoints |
| **Configuration** | Zero setup | Flow definition required |
| **Use Cases** | Basic chat, Q&A | RAG, complex workflows |

### Quick Example

```typescript
import { createWhatsAppAgent, createFlow, createGraphConfig } from 'whatsagent';
import { createClassifyNode, createRetrieveNode, createGenerateNode } from 'whatsagent';
import { ollama } from 'ollama-ai-provider';

// 1. Define multi-step workflow
const flow = createFlow('support')
  .start('classify')

  // Classify user intent
  .node('classify', createClassifyNode({
    categories: ['question', 'greeting', 'complaint'],
    outputField: 'intent',
  }))

  // Retrieve knowledge for questions
  .node('retrieve', createRetrieveNode({
    vectorStore: myVectorStore,
    topK: 3,
  }))

  // Generate contextual response
  .node('generate', createGenerateNode({
    model: ollama('llama3.2'),
    systemPrompt: (state) => {
      // Adapt prompt based on intent and retrieved docs
      if (state.data.intent === 'question' && state.data.retrievedDocs) {
        return `Answer using these KB articles: ${state.data.retrievedDocs}`;
      }
      return 'You are a helpful support agent.';
    },
  }))

  // Conditional routing
  .edge('classify', 'retrieve', s => s.data.intent === 'question')
  .edge('classify', 'generate', s => s.data.intent !== 'question')
  .edge('retrieve', 'generate')

  .end('generate')
  .build();

// 2. Create graph-enabled agent
const agent = createWhatsAppAgent(
  createGraphConfig(
    { model: ollama('llama3.2') },
    {
      graph: flow,
      checkpointer: { provider: 'memory', ttl: 3600 },
    }
  )
);

// 3. Use normally - graph executes automatically!
await agent.simulator.startCLI();
```

### Built-in Nodes

WhatsAgent provides pre-built nodes for common operations:

- **`createClassifyNode()`** - Intent classification with LLM
- **`createRetrieveNode()`** - Vector similarity search
- **`createGenerateNode()`** - LLM text generation with context
- **`createValidateNode()`** - State validation with retries

### State Management & Checkpointing

Graph mode automatically manages conversation state and creates checkpoints after each node execution:

```typescript
const agent = createWhatsAppAgent(
  createGraphConfig(
    baseConfig,
    {
      graph: myFlow,

      // Checkpointer configuration
      checkpointer: {
        provider: 'memory',  // or 'redis', 'postgres'
        ttl: 3600,          // 1 hour
        maxCheckpoints: 100,
      },

      // State merging strategy
      stateReducer: {
        messages: reducers.append(),     // Append new messages
        data: reducers.deepMerge(),      // Merge data fields
      },

      // Recovery options
      recovery: {
        enabled: true,
        maxCheckpointAge: 7200000,  // 2 hours
        validateState: true,
      },
    }
  )
);
```

### Advanced: Direct Graph Control

For advanced use cases, access the graph execution interface directly:

```typescript
if (agent.isGraphMode && agent.graph) {
  // Execute with custom initial state
  const result = await agent.graph.execute('conv-123', {
    messages: [{ role: 'user', content: 'Hello!', ... }],
    data: { customField: 'value' },
  });

  console.log('Final state:', result.finalState);
  console.log('Execution path:', result.executionPath);
  console.log('Duration:', result.duration);

  // Resume from checkpoint
  if (await agent.graph.canResume('conv-123')) {
    await agent.graph.resume('conv-123');
  }

  // Get current state
  const state = await agent.graph.getState('conv-123');

  // Clear checkpoints
  await agent.graph.clearCheckpoints('conv-123');
}
```

### Learn More

- 📖 **[examples/08-graph-workflow.ts](./examples/08-graph-workflow.ts)** - Flow building patterns and node configuration
- 📖 **[examples/09-graph-agent-integration.ts](./examples/09-graph-agent-integration.ts)** - Complete end-to-end integration example
- 📖 **[spec: Graph-Based Orchestration](./specs/001-whatsagent-core/spec.md#us3-graph-based-orchestration)** - Detailed technical specification

### Deploy to Production

```typescript
import { createWhatsAppAgent, createKapsoIntegration } from "whatsagent";
import { anthropic } from "@ai-sdk/anthropic";

const agent = createWhatsAppAgent({
  model: anthropic("claude-3-5-sonnet-20241022"),
  systemPrompt: "You are a helpful assistant.",
  tools: [myTool],
});

// Create Kapso integration for real WhatsApp
const kapso = createKapsoIntegration(agent, {
  accessToken: process.env.KAPSO_ACCESS_TOKEN!,
  phoneNumberId: process.env.KAPSO_PHONE_NUMBER_ID!,
  webhookSecret: process.env.KAPSO_WEBHOOK_SECRET!,
  verifyToken: process.env.KAPSO_VERIFY_TOKEN!,
});

// Use with any framework (Hono, Next.js, Express, etc.)
app.post("/webhook", async (req) => {
  return await kapso.webhookHandler(req);
});
```

**Time to production**: < 30 minutes

See [examples/](./examples/) for complete deployment guides.

## Documentation

### Planning & Design

- **[Feature Specification](./specs/001-whatsagent-core/spec.md)** - Complete feature requirements and user stories
- **[Implementation Plan](./specs/001-whatsagent-core/plan.md)** - Technical architecture and project structure
- **[Research & Decisions](./specs/001-whatsagent-core/research.md)** - Technical decisions and rationale
- **[Data Model](./specs/001-whatsagent-core/data-model.md)** - Entity definitions and relationships
- **[Constitution](./specs/001-whatsagent-core/constitution.md)** - Project principles and governance

### Contracts (TypeScript)

- **[Agent Configuration](./specs/001-whatsagent-core/contracts/agent-config.ts)** - Complete configuration schema
- **[Kapso Webhooks](./specs/001-whatsagent-core/contracts/kapso-webhook.ts)** - Webhook event types
- **[Memory Provider](./specs/001-whatsagent-core/contracts/memory.ts)** - Memory interface (16 methods)
- **[Vector Store](./specs/001-whatsagent-core/contracts/vector-store.ts)** - RAG and vector store interfaces
- **[Evaluation](./specs/001-whatsagent-core/contracts/evaluation.ts)** - LLM-as-Judge evaluation types

### Implementation

- **[Tasks](./specs/001-whatsagent-core/tasks.md)** - Complete implementation task breakdown (275 tasks)
- **[Quickstart Guide](./specs/001-whatsagent-core/quickstart.md)** - Developer onboarding

## Project Structure

```
packages/
├── core/          # whatsagent (main package)
├── adapters/      # Framework adapters (Next.js, Hono, Express, etc.)
├── memory/        # Memory providers (Redis, PostgreSQL, Upstash, Drizzle)
├── vector/        # Vector store providers (Pinecone, Chroma, Qdrant, pgvector)
├── handoff/       # Human handoff providers (Zendesk, Intercom, Freshdesk)
├── evals/         # @whatsagent/evals - Evaluation framework
└── cli/           # whatsagent CLI

examples/          # Example implementations
specs/             # Design documents and contracts
```

## Development

```bash
# Install dependencies
npm install

# Build all packages
npm run build

# Run tests
npm run test

# Run linting
npm run lint

# Type checking
npm run typecheck
```

## User Stories

1. **[US1] Local Text Agent Development (P1)** - Ollama + CLI/web simulator
2. **[US2] Production Deployment with Kapso (P2)** - Real WhatsApp integration
3. **[US3] Graph-Based Orchestration (P3)** - Complex workflows with state machines
4. **[US4] Voice Agent Integration (P4)** - Voice call handling
5. **[US5] Built-in Quality Evaluation (P5)** - LLM-as-Judge metrics
6. **[US6] Multi-Tenant Support (P6)** - Single instance, multiple tenants

## Core Principles

1. **Ollama-First Development** - Zero external dependencies for local dev
2. **Kapso-Native Integration** - Exclusive WhatsApp provider with auto-verification
3. **Graph-Based Orchestration** - State machines, checkpointing, recovery
4. **Channel-Agnostic Design** - Shared logic for text and voice
5. **Built-in Quality Evaluation** - LLM-as-Judge with CI/CD integration
6. **Extensibility Without Lock-in** - Pluggable providers, replaceable components

## Success Criteria

- ✅ Time to first message < 5 minutes (SC-001)
- ✅ Production response time < 5s P95 (SC-002)
- ✅ Voice latency < 500ms P95 (SC-003)
- ✅ 1000 msg/s per instance (SC-004)
- ✅ Webhook ack < 500ms P99 (SC-005)
- ✅ Checkpoint save < 50ms P99 (SC-006)

## License

MIT © WhatsAgent Team

## Contributing

See [CONTRIBUTING.md](./docs/CONTRIBUTING.md) (coming soon)

## Support

- [GitHub Issues](https://github.com/whatsagent/whatsagent/issues)
- [Documentation](./specs/)
- [Discord Community](https://discord.gg/whatsagent) (coming soon)

---

Built with ❤️ for the WhatsApp developer community.
