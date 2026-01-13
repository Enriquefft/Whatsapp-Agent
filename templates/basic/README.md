# {{PROJECT_NAME}}

Basic WhatsApp Agent powered by Ollama

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and configure:
   ```bash
   cp .env.example .env
   ```

3. Make sure Ollama is running:
   ```bash
   ollama serve
   ```

4. Run the agent:
   ```bash
   npm run dev
   ```

## Project Structure

```
src/
  index.ts      # Main agent entry point
```

## Customization

Edit `src/index.ts` to customize your agent behavior, add tools, or modify the system prompt.
