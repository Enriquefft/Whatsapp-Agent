/**
 * Message Persistence Layer
 * Saves messages and updates conversation state in memory provider
 */

import type { Conversation } from "../types/conversation.js";
import type { Message } from "../types/message.js";
import type { MemoryProvider } from "../memory/interface.js";

/**
 * Save a message and update conversation
 *
 * @param message - Message to save
 * @param memory - Memory provider
 */
export async function saveMessage(message: Message, memory: MemoryProvider): Promise<void> {
  // Save the message
  await memory.addMessage(message);

  // Update conversation's lastMessageAt timestamp
  const conversation = await memory.getConversation(message.conversationId);
  if (conversation) {
    const updatedConversation: Conversation = {
      ...conversation,
      lastMessageAt: message.timestamp,
    };
    await memory.saveConversation(updatedConversation);
  }
}

/**
 * Save multiple messages in batch
 *
 * @param messages - Messages to save
 * @param memory - Memory provider
 */
export async function saveMessages(messages: Message[], memory: MemoryProvider): Promise<void> {
  if (messages.length === 0) return;

  // Save all messages
  await memory.addMessages(messages);

  // Update conversation with latest timestamp
  const firstMessage = messages[0];
  if (!firstMessage) return;

  const conversationId = firstMessage.conversationId;
  const conversation = await memory.getConversation(conversationId);
  if (conversation) {
    const latestTimestamp = messages.reduce(
      (latest, msg) => (msg.timestamp > latest ? msg.timestamp : latest),
      firstMessage.timestamp
    );

    const updatedConversation: Conversation = {
      ...conversation,
      lastMessageAt: latestTimestamp,
    };
    await memory.saveConversation(updatedConversation);
  }
}

/**
 * Update message status
 *
 * @param messageId - Message ID
 * @param status - New status
 * @param memory - Memory provider
 */
export async function updateMessageStatus(
  messageId: string,
  status: Message["status"],
  memory: MemoryProvider
): Promise<void> {
  const message = await memory.getMessage(messageId);
  if (!message) {
    throw new Error(`Message ${messageId} not found`);
  }

  const updatedMessage: Message = {
    ...message,
    status,
  };

  // We need to update the message in the messages array
  // For now, we'll re-save it (in-memory provider will handle this)
  await memory.addMessage(updatedMessage);
}
