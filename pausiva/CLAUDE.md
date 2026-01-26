# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Pausiva is a **reference implementation** demonstrating the WhatsAgent framework in action. This is a functional AI-powered WhatsApp bot for menopause support, built as an example of using the parent library at `../packages/core/`.

**Key Context**: This is an example application that consumes the `whatsagent` workspace package. When modifying code here, remember you're working with a demo/example, not the core framework itself.

## Commands

```bash
# Development
bun run dev                    # Start Next.js dev server (http://localhost:3000)
bun run build                  # Build for production
bun run start                  # Start production server
bun run lint                   # Run Next.js linter

# Database (Drizzle + SQLite)
bun run db:generate            # Generate migration files
bun run db:push                # Push schema changes to database
bun run db:studio              # Open Drizzle Studio UI
bun run lib/db/migrate.ts      # Create database schema
bun run lib/db/seed.ts         # Seed with sample data

# Demo Mode (for presentations)
bun run demo:prepare           # Reset with fresh test patients
bun run demo:status            # Check demo readiness
bun run demo:test              # Test webhook connection

# Direct execution
bun run lib/db/seed.ts         # Run any TypeScript file directly with Bun
```

## Architecture

### WhatsAgent Integration Pattern

Pausiva demonstrates the recommended architecture for WhatsAgent applications:

1. **Agent Configuration** (`pausiva-agent.ts`) - Master file that:
   - Imports and composes multiple sub-flows into a master flow
   - Configures LLM provider (Ollama for local dev, OpenAI for production)
   - Sets up graph orchestration with checkpointing
   - Exports the configured agent instance

2. **Flow-Based Orchestration** - All conversation logic is graph-based:
   - **Router flow** (`lib/agent/flows/router.ts`) - Analyzes intent and routes to appropriate sub-flow
   - **Onboarding flow** - Multi-step new patient registration
   - **Symptoms flow** - Triage with risk assessment branching
   - **Sales flow** - Membership offer with negotiation cycles
   - **Daily followup flow** - Can branch back to symptoms flow

3. **Next.js API Routes** as WhatsApp Interface:
   - `app/api/webhook/route.ts` - Receives Kapso webhook, invokes agent
   - `app/api/cron/daily-followup/route.ts` - Proactive outreach to members

4. **Tools as Database Interface** (`lib/agent/tools/`) - Agent uses tools to interact with SQLite:
   - Patient CRUD operations
   - Appointment scheduling (returns mock Taycal links)
   - Symptom analysis and risk assessment
   - Membership management

### Master Flow Composition

The master flow in `pausiva-agent.ts` demonstrates WhatsAgent's key pattern:

```
START → router → [onboarding | symptoms | sales | daily_followup | general] → END
```

Each sub-flow is imported from `lib/agent/flows/`, then nodes are manually registered to the master flow using `.node()`, and edges connect them with conditional logic. This shows how to build complex multi-flow agents from composable pieces.

### State Management

- **Type**: `PausivaConversationState` in `lib/types/pausiva.ts`
- **Checkpointing**: In-memory (demo) - production should use Redis
- **State fields track**:
  - Current active flow and patient info
  - Risk assessment results
  - Sales negotiation attempts
  - Flow-specific context (e.g., `fullName`, `packageStatus`)

### Database Schema (Drizzle + SQLite)

Located in `lib/db/schema.ts`:
- **users** - Basic user records
- **doctors** - Available practitioners
- **patients** - Extended profile with `clinical_profile` JSON column for flexible flow state
- **appointments** - Pre-consulta and consulta scheduling
- **memberships** - Subscription tracking
- **patient_timeline_events** - Audit trail

The schema uses Drizzle's SQLite adapter with `better-sqlite3` driver.

## Environment Variables

Required in `.env.local`:

```bash
# LLM Provider (defaults to Ollama)
LLM_PROVIDER=openai           # or omit for Ollama
OPENAI_API_KEY=sk-...         # if using OpenAI
OPENAI_MODEL=gpt-4o-mini      # optional, defaults to gpt-4o-mini

# Ollama (for local dev)
OLLAMA_BASE_URL=http://localhost:11434/v1
OLLAMA_MODEL=llama3.2         # optional, defaults to llama3.2

# Kapso WhatsApp Integration
KAPSO_ACCESS_TOKEN=...        # From Kapso dashboard "api_key"
KAPSO_PHONE_NUMBER_ID=...     # From Kapso dashboard "phone_number"
KAPSO_VERIFY_TOKEN=...        # Random string you create
KAPSO_WEBHOOK_SECRET=...      # Optional, for signature validation

# Cron Security (optional)
CRON_SECRET=...               # Protect /api/cron endpoints
```

## Development Workflow

### First-Time Setup

1. Create `.env.local` with Kapso credentials
2. Initialize database: `bun run lib/db/migrate.ts && bun run lib/db/seed.ts`
3. Start dev server: `bun run dev`
4. Expose via ngrok: `ngrok http 3000`
5. Set Kapso webhook to: `https://<ngrok-url>/api/webhook`

### Testing Locally

Use seeded patients (see README.md for phone numbers) or create new ones. The seed data includes patients at different journey stages for testing each flow.

### Adding a New Flow

1. Create flow file in `lib/agent/flows/` (follow existing patterns)
2. Define nodes using `createFlow<PausivaConversationState>()`
3. Import and register nodes in `pausiva-agent.ts` master flow
4. Add routing logic in `lib/agent/flows/router.ts`
5. Update `FLOW_NODES` enum in `lib/types/pausiva.ts`

### Adding a New Tool

1. Create tool in `lib/agent/tools/` using `tool()` function from WhatsAgent
2. Export from `lib/agent/tools/index.ts`
3. Tool automatically available to agent (imported as `Object.values(tools)`)

## Important Patterns

### LLM Provider Selection

The `getModel()` function in `pausiva-agent.ts` shows the recommended pattern:
- Default to Ollama (no API key needed for local dev)
- Switch to OpenAI via `LLM_PROVIDER=openai` environment variable
- Uses `@ai-sdk/openai` with `.chat()` for standard chat completions

### TypeScript Configuration

- Uses strict mode with `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`
- Path alias: `whatsagent` points to `../packages/core/src/index.js` (workspace dependency)
- ESM modules (`"type": "module"` in package.json)

### Checkpointing for Multi-Turn Flows

Sales and onboarding flows demonstrate checkpoint usage:
- Nodes end with `.end(NODE_NAME)` to save state
- Next message resumes from last checkpoint
- Enables multi-turn conversations that span days

## Demo Mode

Pausiva includes a complete demo system (see DEMO-GUIDE.md):
- `bun run demo:prepare` - Creates 3 test patients at different stages
- Pre-written messages in `lib/demo/demo-messages.txt`
- Demonstrates complete patient journey in 2-minute presentation

## Key Files

- `pausiva-agent.ts` - **Start here** - Main agent configuration and flow composition
- `lib/agent/flows/router.ts` - Intent analysis and flow routing logic
- `lib/types/pausiva.ts` - State type and flow node enum
- `lib/db/schema.ts` - Database schema
- `app/api/webhook/route.ts` - WhatsApp webhook entry point

## Production Considerations

This is a **demo application** with several simplifications:
- Uses in-memory checkpointer (use Redis for production)
- SQLite database (consider PostgreSQL)
- Mock Taycal appointment links
- No payment processing
- No real-time notifications beyond WhatsApp

When building your own WhatsAgent app, use this as a reference for structure and patterns, not for production-ready implementations of features like payments or scheduling.
