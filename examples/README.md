# WhatsAgent Examples

This directory contains example implementations to help you get started with WhatsAgent.

## Prerequisites

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Start Ollama**:
   ```bash
   ollama pull llama3.2
   ollama serve
   ```

## Examples

### 1. Basic Local Agent (CLI)

Simple customer support agent with order lookup.

**Run**:
```bash
npm run example:cli
# or with tsx directly:
npx tsx examples/01-basic-local.ts
```

**Features**:
- CLI REPL interface
- Order lookup tool
- In-memory conversation storage
- Ollama (llama3.2) for LLM

**Try**:
- "What's the status of order ORD-123?"
- "/help" for commands
- "/reset" to start fresh
- "/exit" to quit

---

### 2. Web Simulator

Restaurant booking agent with web interface.

**Run**:
```bash
npm run example:web
# or with tsx directly:
npx tsx examples/02-web-simulator.ts
```

**Features**:
- Web-based chat UI
- Table booking tool
- Real-time message streaming
- Beautiful gradient interface

**Access**: Open http://localhost:3000 in your browser

**Try**:
- "I'd like to book a table for 4 people tomorrow at 7pm"
- "What are your restaurant hours?"
- Click "Reset" to start fresh

---

### 3. E-Commerce Support Agent

Customer support agent with order lookup and product search.

**Features**:
- Order tracking
- Product search
- Returns and refunds
- Multiple channels (WhatsApp, chat)

**Examples**:
- `examples/01-ecommerce-support-agent.ts`

---

### 4. Restaurant Booking Agent

Restaurant reservation system with availability checking.

**Features**:
- Table booking
- Menu information
- Special requests
- Booking confirmation

**Examples**:
- `examples/02-restaurant-agent.ts`

---

### 5. Healthcare Scheduling Agent

Appointment scheduling for healthcare facilities.

**Features**:
- Appointment booking
- Availability checking
- Reminder notifications
- Patient information

**Examples**:
- `examples/03-healthcare-scheduling-agent.ts`

---

### 6. Real Estate Agent

Property search and viewing scheduler.

**Features**:
- Property search
- Viewing appointments
- Property recommendations
- Market insights

**Examples**:
- `examples/04-real-estate-agent.ts`

---

### 7. Education/Tutoring Agent

Tutoring session scheduler with study resources.

**Features**:
- Session booking
- Study resources
- Progress tracking
- Homework help

**Examples**:
- `examples/05-tutoring-agent.ts`

---

## Production Deployment

### 6. Production with Hono

Deploy to production with Hono and Kapso webhooks.

**Setup**:
```bash
# Install dependencies
npm install @hono/node-server

# Set environment variables
export KAPSO_ACCESS_TOKEN="your_token"
export KAPSO_PHONE_NUMBER_ID="your_phone_id"
export KAPSO_WEBHOOK_SECRET="your_webhook_secret"
export KAPSO_VERIFY_TOKEN="your_verify_token"
export ANTHROPIC_API_KEY="your_anthropic_key"

# Run server
npx tsx examples/06-production-hono.ts
```

**Deploy**:
- Use ngrok for local testing: `ngrok http 3000`
- Deploy to production: Railway, Render, Fly.io, etc.
- Configure webhook URL in [Kapso Dashboard](https://app.kapso.io)

**Try**:
- Send a WhatsApp message to your Kapso number
- Agent responds automatically via WhatsApp
- Check availability and book appointments

---

### 7. Production with Next.js

Deploy to Vercel with Next.js App Router.

**Setup**:
```bash
# Create Next.js app
npx create-next-app@latest my-whatsagent

# Install dependencies
cd my-whatsagent
npm install whatsagent @ai-sdk/anthropic zod

# Copy webhook route
# Create app/api/webhook/route.ts with content from examples/07-production-nextjs.ts

# Set environment variables in .env.local
KAPSO_ACCESS_TOKEN=your_token
KAPSO_PHONE_NUMBER_ID=your_phone_id
KAPSO_WEBHOOK_SECRET=your_webhook_secret
KAPSO_VERIFY_TOKEN=your_verify_token
ANTHROPIC_API_KEY=your_anthropic_key

# Test locally
npm run dev
# Use ngrok: ngrok http 3000

# Deploy to Vercel
vercel --prod
```

**Configure**:
1. Add environment variables in Vercel dashboard
2. Update webhook URL in Kapso dashboard: `https://your-app.vercel.app/api/webhook`
3. Send test message via WhatsApp

---

## Next Steps

1. **Add your own tools**: See `defineTool` usage in examples
2. **Deploy to production**: See examples 6-7 for Kapso integration
3. **Add RAG**: Integrate vector stores for knowledge base
4. **Enable voice**: Configure Pipecat for voice calls
5. **Set up monitoring**: Add Sentry, Datadog, or similar
6. **Add memory provider**: Use Redis or PostgreSQL for production

## Project Structure

```
examples/
├── 01-basic-local.ts      # CLI simulator example
├── 02-web-simulator.ts    # Web UI example
└── README.md              # This file
```

## Documentation

- [Quickstart Guide](../specs/001-whatsagent-core/quickstart.md)
- [API Reference](../packages/core/src/index.ts)
- [Feature Specification](../specs/001-whatsagent-core/spec.md)
