import { Ollama } from "ollama";
import { z } from "zod";
import * as dotenv from "dotenv";

dotenv.config();

// Initialize Ollama client
const ollama = new Ollama({ host: process.env.OLLAMA_HOST || "http://localhost:11434" });

// Define tool schema
const greetTool = {
  name: "greet",
  description: "Greet someone by name",
  parameters: z.object({
    name: z.string().describe("Name of the person to greet"),
  }),
};

// Simple agent loop
async function runAgent(userMessage: string) {
  console.log(`User: ${userMessage}`);
  
  const response = await ollama.chat({
    model: process.env.MODEL_NAME || "llama3.2",
    messages: [
      {
        role: "system",
        content: "You are a helpful WhatsApp assistant. Be concise and friendly.",
      },
      {
        role: "user",
        content: userMessage,
      },
    ],
  });

  console.log(`Assistant: ${response.message.content}`);
  return response.message.content;
}

// Example usage
runAgent("Hello! Who are you?").catch(console.error);

export { runAgent };
