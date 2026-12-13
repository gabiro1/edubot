import { randomUUID } from 'node:crypto';

import Conversation from '../models/Conversation.js';
import { generateTutorReply } from './ai.service.js';

const MAX_HISTORY_MESSAGES = 12;
const MAX_STORED_MESSAGES = 100;

function createSessionId() {
  return `session_${randomUUID()}`;
}

function trimStoredMessages(conversation) {
  if (conversation.messages.length > MAX_STORED_MESSAGES) {
    conversation.messages = conversation.messages.slice(-MAX_STORED_MESSAGES);
  }
}

export async function startNewConversation() {
  const sessionId = createSessionId();
  await Conversation.create({ sessionId });
  return { sessionId };
}

export async function chatWithTutor({ message, sessionId }) {
  let conversation = sessionId
    ? await Conversation.findOne({ sessionId })
    : null;

  if (!conversation) {
    conversation = new Conversation({ sessionId: sessionId || createSessionId() });
  }

  const history = conversation.messages
    .slice(-MAX_HISTORY_MESSAGES)
    .map(({ role, content }) => ({ role, content }));

  conversation.messages.push({
    role: 'user',
    content: message
  });
  trimStoredMessages(conversation);
  await conversation.save();

  const reply = await generateTutorReply({ history, message });

  conversation.messages.push({
    role: 'assistant',
    content: reply
  });
  trimStoredMessages(conversation);
  await conversation.save();

  return {
    sessionId: conversation.sessionId,
    reply
  };
}

export { MAX_HISTORY_MESSAGES, MAX_STORED_MESSAGES };
