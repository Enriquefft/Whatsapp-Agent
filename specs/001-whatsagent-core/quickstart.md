# QuickStart: WhatsAgent Core Library

**Branch**: `001-whatsagent-core` | **Date**: 2026-01-15
**Purpose**: Get started with WhatsAgent in 5 minutes (local development)

## Prerequisites

- Node.js 20+ or Bun 1.0+
- Ollama installed and running locally

## Installation

```bash
# Using npm
npm install whatsagent ollama-ai-provider

# Using pnpm
pnpm add whatsagent ollama-ai-provider

# Using bun
bun add whatsagent ollama-ai-provider
```

## Step 1: Start Ollama

```bash
# Pull the model
ollama pull llama3.2

# Start Ollama (if not already running)
ollama serve
```

## Step 2: Create Your First Agent

Create `index.ts`:

```typescript
import { createWhatsAppAgent } from "whatsagent";
import { ollama } from "ollama-ai-provider";

const agent = createWhatsAppAgent({
  model: ollama("llama3.2"),
  systemPrompt: "You are a helpful customer support assistant.",
});

// Start local simulator
await agent.simulator.startCLI();
```

## Step 3: Run It

```bash
# Using Node.js with tsx
npx tsx index.ts

# Using Bun
bun run index.ts
```

You now have a working WhatsApp agent! Type messages in the CLI to chat with your agent.

---

## Adding Tools

Tools let your agent perform actions. Here's how to add order lookup:

```typescript
import { createWhatsAppAgent, defineTool } from "whatsagent";
import { ollama } from "ollama-ai-provider";
import { z } from "zod";

// Define a tool
const lookupOrder = defineTool({
  name: "lookup_order",
  description: "Look up order status by order ID",
  parameters: z.object({
    orderId: z.string(),
  }),
  execute: async ({ orderId }) => {
    // Your database logic here
    return {
      orderId,
      status: "shipped",
      trackingNumber: "1Z999AA10123456784",
    };
  },
});

const agent = createWhatsAppAgent({
  model: ollama("llama3.2"),
  systemPrompt: "You are a helpful customer support assistant.",
  tools: [lookupOrder],
});

await agent.simulator.startCLI();
```

Now ask: "What's the status of order ORD-12345?"

---

## Local Development with Web Simulator

Use the web simulator for a visual interface:

```typescript
import { createWhatsAppAgent } from "whatsagent";
import { ollama } from "ollama-ai-provider";

const agent = createWhatsAppAgent({
  model: ollama("llama3.2"),
  systemPrompt: "You are a helpful assistant.",
});

// Start development server
const server = Bun.serve({
  port: 3000,
  async fetch(req) {
    // Web simulator UI
    if (req.url.endsWith("/simulator")) {
      return agent.simulator.webUI();
    }

    // Webhook endpoint (for simulator)
    if (req.url.endsWith("/webhook")) {
      return agent.handlers.web().fetch(req);
    }

    return new Response("WhatsAgent Dev Server", { status: 200 });
  },
});

console.log(`Server running at http://localhost:${server.port}`);
console.log(`Simulator: http://localhost:${server.port}/simulator`);
```

Visit `http://localhost:3000/simulator` to use the web interface.

---

## Production Deployment with Kapso

### Prerequisites

1. Kapso account and API key from https://kapso.ai
2. WhatsApp Business phone number configured in Kapso

### Configuration

```typescript
import { createWhatsAppAgent } from "whatsagent";
import { anthropic } from "@ai-sdk/anthropic";

const agent = createWhatsAppAgent({
  // Use cloud LLM for production
  model: anthropic("claude-sonnet-4-20250514"),
  systemPrompt: "You are a helpful customer support assistant.",

  // Add Kapso configuration
  kapso: {
    apiKey: process.env.KAPSO_API_KEY!,
  },

  // Use persistent memory for production
  memory: {
    provider: "redis",
    config: {
      url: process.env.REDIS_URL,
    },
  },

  tools: [lookupOrder],
});

// Export handlers for your framework
export const { GET, POST } = agent.handlers.nextjs();
```

### Deploy to Vercel (Next.js)

1. Create `app/api/whatsapp/route.ts`:

```typescript
import { agent } from "@/lib/agent";

export const { GET, POST } = agent.handlers.nextjs();
```

2. Add environment variables in Vercel:
   - `KAPSO_API_KEY`
   - `REDIS_URL`
   - `ANTHROPIC_API_KEY`

3. Configure webhook in Kapso dashboard:
   - Webhook URL: `https://your-app.vercel.app/api/whatsapp`

4. Deploy:

```bash
vercel deploy --prod
```

---

## Framework Integration Examples

### Next.js App Router

```typescript
// app/api/whatsapp/route.ts
import { createWhatsAppAgent } from "whatsagent";
import { anthropic } from "@ai-sdk/anthropic";

const agent = createWhatsAppAgent({
  model: anthropic("claude-sonnet-4-20250514"),
  systemPrompt: "You are a helpful assistant.",
  kapso: { apiKey: process.env.KAPSO_API_KEY! },
});

export const { GET, POST } = agent.handlers.nextjs();
```

### Hono

```typescript
import { Hono } from "hono";
import { createWhatsAppAgent } from "whatsagent";

const app = new Hono();
const agent = createWhatsAppAgent({ /* config */ });

app.route("/api/whatsapp", agent.handlers.hono());

export default app;
```

### Express

```typescript
import express from "express";
import { createWhatsAppAgent } from "whatsagent";

const app = express();
const agent = createWhatsAppAgent({ /* config */ });

app.use("/api/whatsapp", agent.handlers.express());

app.listen(3000);
```

### Cloudflare Workers

```typescript
import { createWhatsAppAgent } from "whatsagent";

const agent = createWhatsAppAgent({ /* config */ });

export default {
  fetch: agent.handlers.web().fetch,
};
```

---

## Graph-Based Orchestration

For complex multi-step workflows:

```typescript
import { createWhatsAppAgent } from "whatsagent";
import { z } from "zod";

// Define state schema
const StateSchema = z.object({
  messages: z.array(z.any()),
  currentNode: z.string(),
  intent: z.string().nullable(),
  orderId: z.string().nullable(),
  orderDetails: z.any().nullable(),
});

// Define nodes
const classifyIntent = async (state: any) => {
  // Classify user intent
  return { intent: "check_order" };
};

const lookupOrder = async (state: any) => {
  // Look up order
  return { orderDetails: { status: "shipped" } };
};

const respondToUser = async (state: any) => {
  // Generate response
  return {};
};

const agent = createWhatsAppAgent({
  model: ollama("llama3.2"),
  systemPrompt: "You are a helpful assistant.",

  orchestration: {
    type: "graph",
    stateSchema: StateSchema,
    nodes: {
      classify: classifyIntent,
      lookup: lookupOrder,
      respond: respondToUser,
    },
    edges: [
      { from: "START", to: "classify" },
      {
        from: "classify",
        to: "lookup",
        when: (s) => s.intent === "check_order"
      },
      { from: "lookup", to: "respond" },
      { from: "respond", to: "END" },
    ],
    checkpointer: { provider: "memory" },
  },
});
```

---

## Voice Integration (Production)

### Prerequisites

1. Deploy Pipecat voice agent
2. Create voice agent in Kapso dashboard
3. Assign WhatsApp number to voice agent

### Configuration

```typescript
const agent = createWhatsAppAgent({
  model: anthropic("claude-sonnet-4-20250514"),
  systemPrompt: "You are a helpful assistant.",

  kapso: { apiKey: process.env.KAPSO_API_KEY! },

  voice: {
    enabled: true,
    voiceAgentId: process.env.KAPSO_VOICE_AGENT_ID!,

    onIncomingCall: async (call, context) => {
      // Accept during business hours
      const hour = new Date().getHours();
      if (hour >= 9 && hour < 17) {
        return { accept: true };
      }
      return {
        accept: false,
        followUp: {
          type: "text",
          message: "We're currently closed. Please try again during business hours (9am-5pm)."
        }
      };
    },

    onCallEnd: async (call, transcript) => {
      // Save transcript and send summary
      const summary = await summarizeCall(transcript);
      await agent.send({
        to: call.contact.waId,
        text: `Call summary:\n\n${summary}`,
      });
    },
  },

  // Use shorter responses for voice
  channelPrompts: {
    voice: "Keep responses under 50 words. Be conversational and natural.",
  },
});
```

---

## RAG Integration

Add knowledge base retrieval:

```typescript
import { createWhatsAppAgent } from "whatsagent";
import { anthropic } from "@ai-sdk/anthropic";

const agent = createWhatsAppAgent({
  model: anthropic("claude-sonnet-4-20250514"),
  systemPrompt: "You are a helpful assistant with access to a knowledge base.",

  rag: {
    vectorStore: {
      provider: "pinecone",
      config: {
        apiKey: process.env.PINECONE_API_KEY,
        environment: process.env.PINECONE_ENVIRONMENT,
        index: "knowledge-base",
      },
    },
    embedding: {
      provider: "openai",
      model: "text-embedding-3-small",
    },
    retrieval: {
      topK: 5,
      scoreThreshold: 0.7,
      hybrid: {
        enabled: true,
        alpha: 0.5,
      },
    },
    citations: {
      enabled: true,
      format: "inline",
      includeSnippets: true,
    },
  },
});
```

---

## Evaluation & Testing

Test your agent quality:

```typescript
import { createEvaluator, metrics } from "@whatsagent/evals";
import { anthropic } from "@ai-sdk/anthropic";

const evaluator = createEvaluator({
  agent,

  // Use cloud LLM for judging (required)
  judgeModel: anthropic("claude-sonnet-4-20250514"),

  metrics: [
    metrics.relevance(),
    metrics.faithfulness(),
    metrics.hallucination(),
    metrics.toxicity(),
    metrics.responseTime({ maxMs: 3000 }),
  ],

  datasets: {
    regression: "./datasets/regression.json",
    golden: "./datasets/golden.json",
  },
});

// Run evaluation
const results = await evaluator.run("regression");

console.log(`Overall score: ${results.overall}`);
console.log(`Passed: ${results.passed}`);

// Exit with error if below threshold (for CI/CD)
if (results.overall < 0.85) {
  process.exit(1);
}
```

---

## Multi-Tenant Support

Serve multiple customers from one instance:

```typescript
const agent = createWhatsAppAgent({
  model: anthropic("claude-sonnet-4-20250514"),
  systemPrompt: "You are a helpful assistant.",

  kapso: { apiKey: process.env.KAPSO_API_KEY! },

  // Resolve tenant from phone number
  resolveTenant: async (webhook) => {
    const phoneNumberId = webhook.entry[0]?.changes[0]?.value?.metadata?.phone_number_id;
    return await db.tenants.findUnique({ where: { phoneNumberId } });
  },

  // Per-tenant configuration
  tenantConfig: (tenant) => ({
    systemPrompt: tenant.customSystemPrompt || "Default prompt",
    tools: getTenantTools(tenant.id),
    memory: {
      provider: "redis",
      config: {
        url: process.env.REDIS_URL,
        prefix: `tenant:${tenant.id}:`,
      },
    },
  }),
});
```

---

## Environment Variables

### Development

```env
# Optional - local development works without these
```

### Production

```env
# Required
KAPSO_API_KEY=your_kapso_api_key
ANTHROPIC_API_KEY=your_anthropic_key

# Redis for memory (recommended)
REDIS_URL=redis://localhost:6379

# Optional - Voice
KAPSO_VOICE_AGENT_ID=your_voice_agent_id

# Optional - RAG
PINECONE_API_KEY=your_pinecone_key
PINECONE_ENVIRONMENT=your_environment

# Optional - Observability
LANGFUSE_PUBLIC_KEY=your_public_key
LANGFUSE_SECRET_KEY=your_secret_key
```

---

## Common Patterns

### Guardrails

```typescript
const agent = createWhatsAppAgent({
  model: ollama("llama3.2"),
  systemPrompt: "You are a helpful assistant.",

  guardrails: {
    input: {
      maxLength: 2000,
      pii: {
        detect: ["credit_card", "ssn"],
        action: "redact",
      },
    },
    output: {
      maxLength: 1000,
      toxicity: {
        enabled: true,
        threshold: 0.7,
        action: "regenerate",
      },
    },
  },
});
```

### Human Handoff

```typescript
const agent = createWhatsAppAgent({
  model: anthropic("claude-sonnet-4-20250514"),
  systemPrompt: "You are a helpful assistant.",

  handoff: {
    enabled: true,
    triggers: [
      { type: "keyword", keywords: ["human", "agent", "representative"] },
      { type: "sentiment", threshold: -0.7 },
      { type: "failures", count: 3, window: "5m" },
    ],
    queue: {
      provider: "zendesk",
      config: {
        subdomain: "your-company",
        token: process.env.ZENDESK_TOKEN,
      },
    },
  },
});
```

### Cost Controls

```typescript
const agent = createWhatsAppAgent({
  model: anthropic("claude-sonnet-4-20250514"),
  systemPrompt: "You are a helpful assistant.",

  costs: {
    budget: {
      daily: 100,
      monthly: 2000,
      perConversation: 2,
    },
    fallback: {
      threshold: 0.8,
      model: ollama("llama3.2"),
    },
    caching: {
      semantic: {
        enabled: true,
        similarityThreshold: 0.95,
        ttl: "1h",
      },
    },
  },
});
```

---

## Next Steps

1. **Read the full documentation**: [docs.whatsagent.com](https://docs.whatsagent.com)
2. **Explore examples**: Check the `examples/` directory
3. **Join the community**: [Discord](https://discord.gg/whatsagent) or [GitHub Discussions](https://github.com/whatsagent/whatsagent/discussions)

---

## Troubleshooting

### "Ollama connection refused"

Ensure Ollama is running:
```bash
ollama serve
```

### "Kapso webhook verification failed"

Ensure webhook secret is configured correctly in both Kapso dashboard and your code.

### "Memory provider error"

For Redis: Ensure Redis is running and URL is correct
For development: Use in-memory (default)

### "Voice calls not working"

1. Verify Pipecat agent is deployed
2. Check voice agent ID in Kapso dashboard
3. Ensure phone number is assigned to voice agent

---

## Performance Tips

1. **Use streaming**: Reduces time-to-first-byte
2. **Enable semantic caching**: Reduces redundant LLM calls
3. **Use in-memory for dev**: Fast local iteration
4. **Connection pooling**: For Redis/PostgreSQL in production
5. **Lazy load providers**: Only initialize what you use

---

## Security Checklist

- ✅ Webhook signatures verified automatically
- ✅ PII detection/redaction enabled
- ✅ Sensitive fields redacted from logs
- ✅ Prompt injection detection enabled
- ✅ Environment variables for secrets
- ✅ Rate limiting per tenant (multi-tenant)

---

Built with ❤️ for the WhatsApp developer community.
