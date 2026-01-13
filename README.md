# WhatsApp Agent Platform

A comprehensive multi-tenant conversational AI platform for building intelligent WhatsApp agents with support for tool execution, memory management, and voice integration.

## 🚀 Features

- **Multi-tenant Architecture**: Serve multiple customers from a single deployment
- **Graph-based Conversation Orchestration**: Advanced conversation flow management
- **Tool System**: Extensible tool framework with Zod validation
- **Memory Management**: Persistent conversation memory with checkpointing
- **Voice Support**: Integration with Pipecat Cloud for voice calls
- **Cost Controls**: Budget enforcement and semantic caching
- **Local Development**: Built-in WhatsApp simulator and Ollama integration
- **TypeScript**: Full TypeScript support with strict type checking

## 🏗️ Architecture

```
src/
├── cli/              # Command-line interface
├── core/             # Core agent functionality
├── tools/            # Tool system and built-in tools
├── flows/            # Conversation flows
├── memory/           # Memory and state management
├── config/           # Configuration management
├── types/            # TypeScript type definitions
├── utils/            # Utility functions
└── simulator/        # WhatsApp simulator for development
```

## 🛠️ Development

### Prerequisites

- Node.js >= 20.0.0
- Bun >= 1.0.0 (for testing)
- Ollama (for local LLM inference)

### Setup

1. Clone the repository:
```bash
git clone <repository-url>
cd whatsapp-agent
```

2. Install dependencies:
```bash
bun install
```

3. Copy environment configuration:
```bash
cp .env.example .env
```

4. Start Ollama (for local development):
```bash
ollama pull llama3.2
ollama serve
```

### CLI Commands

- `bun run cli create <name>` - Create a new agent project
- `bun run cli dev` - Start development server
- `bun run cli build` - Build for production
- `bun run test` - Run tests
- `bun run lint` - Run linting and formatting

### WhatsApp Simulator

Start the built-in WhatsApp simulator for local testing:

```bash
bun run dev:simulator
```

The simulator will be available at `http://localhost:3001` with a webhook endpoint at `http://localhost:3001/webhook`.

## 📚 Examples

See the `examples/` directory for complete agent implementations:

- `01-ecommerce-support-agent.ts` - E-commerce customer support
- `02-restaurant-agent.ts` - Restaurant booking and ordering
- `03-healthcare-scheduling-agent.ts` - Medical appointment scheduling
- `04-real-estate-agent.ts` - Property inquiries and showings
- `05-tutoring-agent.ts` - Educational tutoring

## 🧪 Testing

Run the test suite:

```bash
bun test                    # Run all tests
bun test --watch           # Watch mode
bun test --coverage        # With coverage
```

## 🏭 Deployment

### Docker

```bash
docker build -t whatsapp-agent .
docker run -p 3000:3000 whatsapp-agent
```

### Manual

```bash
bun run build
bun run start
```

## 📖 Documentation

- [Architecture Guide](docs/ARCHITECTURE.md)
- [Implementation Plan](docs/IMPLEMENTATION_PLAN.md)
- [API Documentation](docs/API.md)
- [Deployment Guide](docs/DEPLOYMENT.md)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Run the test suite and linting
6. Submit a pull request

## 📄 License

MIT License - see [LICENSE](LICENSE) for details.

## 🔧 Configuration

The platform uses environment variables for configuration. See `.env.example` for all available options.

Key configuration areas:
- LLM providers (Anthropic, OpenAI, Ollama)
- WhatsApp integration (Kapso)
- Vector stores (Pinecone)
- Memory storage (Redis)
- Observability (Langfuse)

## 🆘 Support

- Create an issue for bug reports
- Use discussions for questions
- Check the documentation first

---

Built with ❤️ for the WhatsApp developer community.
