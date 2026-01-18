# WhatsAgent Examples

This directory contains 11 example implementations to help you get started with WhatsAgent.

## Status Checklist

Based on [tasks.md](../specs/001-whatsagent-core/tasks.md) implementation progress:

| # | Example | Status | Dependencies |
|---|---------|--------|--------------|
| 01 | Basic Local | ✅ Working | US1 Complete |
| 02 | Web Simulator | ✅ Working | US1 Complete |
| 03 | Custom Tools | ✅ Working | Phase 14 Complete (Provenance) |
| 04 | Kapso Integration | ✅ Working | US2 Complete |
| 05 | Memory Providers | ✅ Working | US1 Complete (In-Memory Provider) |
| 06 | Production Hono | ✅ Working | US2 Complete |
| 07 | Production Next.js | ✅ Working | US2 Complete |
| 08 | Graph Workflow | ✅ Working | US3 Complete |
| 09 | Graph Agent Integration | ✅ Working | US3 Complete |
| 10 | Error Handling | ✅ Working | US1 Complete |
| 11 | Streaming Responses | ✅ Working | US1 Complete + AI SDK |

**Legend:**
- ✅ Working - All dependencies implemented, example should run
- ⚠️ Partial - Some features may not work
- ❌ Not Ready - Missing critical dependencies

**Implementation Progress:** 3/6 User Stories complete (US1, US2, US3)

---

## Prerequisites

1. **Install dependencies**:
   ```bash
   bun install
   ```

2. **For local development with Ollama**:
   ```bash
   ollama pull llama3.2
   ollama serve
   ```

3. **For Anthropic models** (production examples):
   ```bash
   export ANTHROPIC_API_KEY="your_key"
   ```

## Quick Start

```bash
# Basic CLI example
npx tsx examples/01-basic-local.ts

# Web simulator
npx tsx examples/02-web-simulator.ts
```

---

## Examples Overview

| # | Example | Description | LLM |
|---|---------|-------------|-----|
| 01 | Basic Local | CLI agent with order lookup | Ollama |
| 02 | Web Simulator | Web UI chat interface | Ollama |
| 03 | Custom Tools | Advanced tools with parameter provenance | Anthropic |
| 04 | Kapso Integration | Production WhatsApp setup | Anthropic |
| 05 | Memory Providers | Conversation persistence | Anthropic |
| 06 | Production Hono | Hono framework deployment | Anthropic |
| 07 | Production Next.js | Vercel/Next.js deployment | Anthropic |
| 08 | Graph Workflow | Complex workflow orchestration | N/A |
| 09 | Graph Agent Integration | Agent + Graph combined | N/A |
| 10 | Error Handling | Error recovery patterns | Anthropic |
| 11 | Streaming Responses | Real-time streaming | Anthropic |

---

## Development Examples

### 01. Basic Local Agent (CLI)

Simple customer support agent with order lookup using Ollama.

```bash
npx tsx examples/01-basic-local.ts
```

**Features**:
- CLI REPL interface
- Order lookup tool with parameter provenance
- In-memory conversation storage
- Ollama (llama3.2) for local LLM

**Try**:
- "What's the status of my order?"
- The agent will ask for order ID (parameter provenance in action)
- "/help" for commands, "/exit" to quit

---

### 02. Web Simulator

Restaurant booking agent with browser-based chat UI.

```bash
npx tsx examples/02-web-simulator.ts
```

**Features**:
- Web-based chat interface at http://localhost:3000
- Table booking tool
- Real-time message display

---

### 03. Custom Tools with Parameter Provenance

Advanced tools demonstrating the parameter provenance system.

```bash
npx tsx examples/03-custom-tools.ts
```

**Features**:
- Restaurant search with extraction patterns
- Complex order placement with multiple required params
- Availability checking with ZIP code validation
- Prevents LLM hallucination of user data

**Key Concepts**:
- `requireUserInput()` - Marks parameters that must come from user
- Extraction patterns - Auto-extract from conversation
- Clarification prompts - Ask user when params missing

---

### 04. Kapso WhatsApp Integration

Production-ready WhatsApp integration via Kapso.

```bash
npx tsx examples/04-kapso-integration.ts
```

**Features**:
- Webhook handler setup
- Message handling (text, media, location, interactive)
- Framework examples (Express, Hono, Next.js)
- Call event tracking
- Status update handling

**Environment Variables**:
```bash
KAPSO_API_KEY=your_api_key
KAPSO_PHONE_NUMBER_ID=your_phone_id
KAPSO_WEBHOOK_TOKEN=your_webhook_token
```

---

### 05. Memory Providers

Conversation persistence and memory management.

```bash
npx tsx examples/05-memory-providers.ts
```

**Features**:
- In-memory provider (development)
- Custom provider implementation example
- Conversation state management
- Context window strategies

**Production Options**:
- Redis - Fast, distributed
- PostgreSQL - Durable, queryable
- Upstash - Serverless Redis
- Drizzle ORM - Type-safe queries

---

## Production Examples

### 06. Production with Hono

Deploy to production with Hono framework.

```bash
npx tsx examples/06-production-hono.ts
```

**Setup**:
```bash
export KAPSO_ACCESS_TOKEN="your_token"
export KAPSO_PHONE_NUMBER_ID="your_phone_id"
export KAPSO_WEBHOOK_SECRET="your_webhook_secret"
export ANTHROPIC_API_KEY="your_anthropic_key"
```

**Deploy**: Railway, Render, Fly.io, Cloudflare Workers

---

### 07. Production with Next.js

Deploy to Vercel with Next.js App Router.

```bash
# Copy to your Next.js project: app/api/webhook/route.ts
```

**Deploy**:
1. Add env vars in Vercel dashboard
2. Configure webhook URL in Kapso: `https://your-app.vercel.app/api/webhook`

---

## Orchestration Examples

### 08. Graph Workflow Orchestration

Complex multi-step conversation flows with state management.

```bash
npx tsx examples/08-graph-workflow.ts
```

**Features**:
- Multi-step conversation flows
- Conditional routing based on intent
- State management and checkpointing
- Human handoff escalation

**Patterns**:
- `createFlow()` - Fluent builder API
- `defineFlow()` - Declarative definition
- Checkpointing for recovery

---

### 09. Graph Agent Integration

Combining agents with graph-based orchestration.

```bash
npx tsx examples/09-graph-agent-integration.ts
```

**Features**:
- Agent lifecycle management
- Graph execution interface
- Event handling
- Error recovery

---

## Advanced Patterns

### 10. Error Handling and Recovery

Best practices for error handling in production.

```bash
npx tsx examples/10-error-handling.ts
```

**Features**:
- Tool error handling
- Retry logic with backoff
- User-friendly error messages
- Graceful degradation
- Partial failure handling for batch operations

**Patterns**:
- Categorize errors (retryable vs permanent)
- Transaction support
- Logging and monitoring

---

### 11. Streaming Responses

Real-time streaming for responsive UX.

```bash
npx tsx examples/11-streaming-responses.ts
```

**Features**:
- Token-by-token streaming with `streamText()`
- Progress updates during tool execution
- WhatsApp typing indicator pattern
- Message chunking for long responses
- Server-Sent Events (SSE) for web clients

---

## Project Structure

```
examples/
├── 01-basic-local.ts          # CLI simulator (Ollama)
├── 02-web-simulator.ts        # Web UI (Ollama)
├── 03-custom-tools.ts         # Parameter provenance
├── 04-kapso-integration.ts    # WhatsApp integration
├── 05-memory-providers.ts     # Conversation persistence
├── 06-production-hono.ts      # Hono deployment
├── 07-production-nextjs.ts    # Next.js deployment
├── 08-graph-workflow.ts       # Workflow orchestration
├── 09-graph-agent-integration.ts # Agent + Graph
├── 10-error-handling.ts       # Error recovery
├── 11-streaming-responses.ts  # Real-time streaming
├── README.md                  # This file
└── tsconfig.json              # TypeScript config
```

## Next Steps

1. **Start simple**: Run `01-basic-local.ts` with Ollama
2. **Add custom tools**: See `03-custom-tools.ts` for patterns
3. **Deploy to production**: Use `06` or `07` for Kapso integration
4. **Add workflows**: Use `08-graph-workflow.ts` for complex flows
5. **Handle errors**: Follow patterns in `10-error-handling.ts`

## Documentation

- [Quickstart Guide](../specs/001-whatsagent-core/quickstart.md)
- [API Reference](../packages/core/src/index.ts)
- [Feature Specification](../specs/001-whatsagent-core/spec.md)
