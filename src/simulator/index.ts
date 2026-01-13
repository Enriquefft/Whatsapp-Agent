/**
 * WhatsApp Message Simulator for local development
 */

import express from "express";
import cors from "cors";
import { Server } from "socket.io";
import { createServer } from "http";

interface Message {
	id: string;
	from: string;
	to: string;
	content: string;
	timestamp: Date;
	type: "text" | "image" | "audio" | "video";
}

interface Contact {
	id: string;
	name: string;
	phone: string;
	avatar?: string;
	isOnline: boolean;
	lastSeen: Date;
}

export class WhatsAppSimulator {
	private app: express.Application;
	private server: any;
	private io: Server;
	private messages: Map<string, Message[]> = new Map();
	private contacts: Map<string, Contact> = new Map();
	private port: number;

	constructor(port: number = 3001) {
		this.port = port;
		this.app = express();
		this.server = createServer(this.app);
		this.io = new Server(this.server, {
			cors: {
				origin: "*",
				methods: ["GET", "POST"],
			},
		});

		this.setupMiddleware();
		this.setupRoutes();
		this.setupSocketIO();
	}

	private setupMiddleware(): void {
		this.app.use(cors());
		this.app.use(express.json());
		this.app.use(express.static("public"));
	}

	private setupRoutes(): void {
		// Get all contacts
		this.app.get("/api/contacts", (req, res) => {
			res.json(Array.from(this.contacts.values()));
		});

		// Get messages for a contact
		this.app.get("/api/messages/:contactId", (req, res) => {
			const { contactId } = req.params;
			const messages = this.messages.get(contactId) || [];
			res.json(messages);
		});

		// Send a message
		this.app.post("/api/messages", (req, res) => {
			const { from, to, content, type = "text" } = req.body;

			const message: Message = {
				id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
				from,
				to,
				content,
				timestamp: new Date(),
				type,
			};

			// Store message
			if (!this.messages.has(from)) {
				this.messages.set(from, []);
			}
			if (!this.messages.has(to)) {
				this.messages.set(to, []);
			}

			this.messages.get(from)!.push(message);
			this.messages.get(to)!.push(message);

			// Emit to clients
			this.io.emit("new_message", message);

			res.json(message);
		});

		// Add a contact
		this.app.post("/api/contacts", (req, res) => {
			const { name, phone } = req.body;

			const contact: Contact = {
				id: `contact_${Date.now()}`,
				name,
				phone,
				isOnline: Math.random() > 0.5,
				lastSeen: new Date(),
			};

			this.contacts.set(contact.id, contact);
			this.io.emit("new_contact", contact);

			res.json(contact);
		});

		// Webhook endpoint for testing
		this.app.post("/webhook", (req, res) => {
			const { From, To, Body, MessageSid } = req.body;

			const message: Message = {
				id: MessageSid || `msg_${Date.now()}`,
				from: From,
				to: To,
				content: Body,
				timestamp: new Date(),
				type: "text",
			};

			// Store and emit
			if (!this.messages.has(From)) {
				this.messages.set(From, []);
			}
			this.messages.get(From)!.push(message);

			this.io.emit("webhook_message", message);

			res.status(200).send("OK");
		});

		// Serve simulator UI
		this.app.get("/", (req, res) => {
			res.send(this.getSimulatorHTML());
		});
	}

	private setupSocketIO(): void {
		this.io.on("connection", (socket) => {
			console.log("Client connected to WhatsApp simulator");

			// Send existing data
			socket.emit("contacts", Array.from(this.contacts.values()));

			socket.on("join_contact", (contactId: string) => {
				socket.join(contactId);
				const messages = this.messages.get(contactId) || [];
				socket.emit("messages", messages);
			});

			socket.on("disconnect", () => {
				console.log("Client disconnected from WhatsApp simulator");
			});
		});
	}

	public start(): Promise<void> {
		return new Promise((resolve) => {
			this.server.listen(this.port, () => {
				console.log(
					`📱 WhatsApp Simulator running on http://localhost:${this.port}`,
				);
				console.log(
					`🔗 Webhook endpoint: http://localhost:${this.port}/webhook`,
				);
				resolve();
			});
		});
	}

	public stop(): void {
		this.server.close();
	}

	// Add some test data
	public addTestData(): void {
		const testContacts: Contact[] = [
			{
				id: "contact_1",
				name: "John Doe",
				phone: "+1234567890",
				isOnline: true,
				lastSeen: new Date(),
			},
			{
				id: "contact_2",
				name: "Jane Smith",
				phone: "+0987654321",
				isOnline: false,
				lastSeen: new Date(Date.now() - 1000 * 60 * 5),
			},
		];

		testContacts.forEach((contact) => {
			this.contacts.set(contact.id, contact);
		});

		const testMessages: Message[] = [
			{
				id: "msg_1",
				from: "+1234567890",
				to: "business",
				content: "Hello! I need help with my order",
				timestamp: new Date(Date.now() - 1000 * 60 * 10),
				type: "text",
			},
			{
				id: "msg_2",
				from: "business",
				to: "+1234567890",
				content:
					"Hi! I'd be happy to help you with your order. Can you provide your order number?",
				timestamp: new Date(Date.now() - 1000 * 60 * 8),
				type: "text",
			},
		];

		testMessages.forEach((message) => {
			if (!this.messages.has(message.from)) {
				this.messages.set(message.from, []);
			}
			this.messages.get(message.from)!.push(message);
		});
	}

	private getSimulatorHTML(): string {
		return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>WhatsApp Simulator</title>
    <script src="/socket.io/socket.io.js"></script>
    <style>
        body { font-family: Arial, sans-serif; margin: 0; padding: 20px; background: #f5f5f5; }
        .container { max-width: 800px; margin: 0 auto; background: white; border-radius: 10px; overflow: hidden; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        .header { background: #25D366; color: white; padding: 20px; text-align: center; }
        .content { display: flex; height: 500px; }
        .contacts { width: 300px; border-right: 1px solid #ddd; overflow-y: auto; }
        .chat { flex: 1; display: flex; flex-direction: column; }
        .messages { flex: 1; padding: 20px; overflow-y: auto; background: #f8f9fa; }
        .input { padding: 20px; border-top: 1px solid #ddd; }
        .contact { padding: 15px; border-bottom: 1px solid #eee; cursor: pointer; }
        .contact:hover { background: #f8f9fa; }
        .contact.active { background: #e9ecef; }
        .message { margin-bottom: 15px; }
        .message.sent { text-align: right; }
        .message.received { text-align: left; }
        .bubble { display: inline-block; padding: 10px 15px; border-radius: 10px; max-width: 70%; }
        .message.sent .bubble { background: #25D366; color: white; }
        .message.received .bubble { background: white; border: 1px solid #ddd; }
        .input-group { display: flex; }
        .input-group input { flex: 1; padding: 10px; border: 1px solid #ddd; border-radius: 20px; margin-right: 10px; }
        .input-group button { padding: 10px 20px; background: #25D366; color: white; border: none; border-radius: 20px; cursor: pointer; }
        .status { font-size: 12px; color: #666; margin-top: 5px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>📱 WhatsApp Simulator</h1>
            <p>Test your WhatsApp agent locally</p>
        </div>
        <div class="content">
            <div class="contacts" id="contacts">
                <!-- Contacts will be loaded here -->
            </div>
            <div class="chat">
                <div class="messages" id="messages">
                    <div style="text-align: center; color: #666; margin-top: 50px;">
                        Select a contact to start chatting
                    </div>
                </div>
                <div class="input">
                    <div class="input-group">
                        <input type="text" id="messageInput" placeholder="Type a message...">
                        <button onclick="sendMessage()">Send</button>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <script>
        const socket = io();
        let currentContact = null;

        socket.on("connect", () => {
            console.log("Connected to simulator");
        });

        socket.on("contacts", (contacts) => {
            const contactsDiv = document.getElementById("contacts");
            contactsDiv.innerHTML = contacts.map(contact => \`
                <div class="contact" onclick="selectContact('\${contact.id}')">
                    <div><strong>\${contact.name}</strong></div>
                    <div class="status">\${contact.isOnline ? '🟢 Online' : '⚫ Last seen ' + contact.lastSeen}</div>
                </div>
            \`).join("");
        });

        socket.on("messages", (messages) => {
            const messagesDiv = document.getElementById("messages");
            messagesDiv.innerHTML = messages.map(msg => \`
                <div class="message \${msg.from === 'user' ? 'sent' : 'received'}">
                    <div class="bubble">\${msg.content}</div>
                </div>
            \`).join("");
            messagesDiv.scrollTop = messagesDiv.scrollHeight;
        });

        function selectContact(contactId) {
            currentContact = contactId;
            document.querySelectorAll(".contact").forEach(el => el.classList.remove("active"));
            event.target.closest(".contact").classList.add("active");
            socket.emit("join_contact", contactId);
        }

        function sendMessage() {
            const input = document.getElementById("messageInput");
            const content = input.value.trim();
            
            if (content && currentContact) {
                fetch("/api/messages", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        from: "user",
                        to: currentContact,
                        content
                    })
                });
                input.value = "";
            }
        }

        document.getElementById("messageInput").addEventListener("keypress", (e) => {
            if (e.key === "Enter") sendMessage();
        });
    </script>
</body>
</html>
    `;
	}
}

// CLI usage
if (import.meta.url === `file://${process.argv[1]}`) {
	const simulator = new WhatsAppSimulator();
	simulator.addTestData();
	simulator.start();
}
