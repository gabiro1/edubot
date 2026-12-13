import { randomUUID } from 'node:crypto';

import Conversation from '../models/Conversation.js';
import { AppError } from '../middleware/error.middleware.js';
import { generateTutorReply } from './ai.service.js';
import { askDocumentQuestion } from './document.service.js';

const MAX_HISTORY_MESSAGES = 12;
const MAX_STORED_MESSAGES = 100;
const MAX_RECENT_CONVERSATIONS = 8;

function createSessionId() {
  return `session_${randomUUID()}`;
}

function trimStoredMessages(conversation) {
  if (conversation.messages.length > MAX_STORED_MESSAGES) {
    conversation.messages = conversation.messages.slice(-MAX_STORED_MESSAGES);
  }
}

export async function startNewConversation({ userId } = {}) {
  const sessionId = createSessionId();
  await Conversation.create({ sessionId, userId });
  return { sessionId };
}

async function findConversationForRequest(sessionId, userId) {
  if (!sessionId) {
    return null;
  }

  const conversation = await Conversation.findOne({ sessionId });

  if (!conversation) {
    return null;
  }

  if (conversation.userId && conversation.userId !== userId) {
    throw new AppError('Conversation not found.', 404, 'CONVERSATION_NOT_FOUND');
  }

  if (conversation.userId && !userId) {
    throw new AppError('Conversation not found.', 404, 'CONVERSATION_NOT_FOUND');
  }

  if (userId && !conversation.userId) {
    conversation.userId = userId;
    await conversation.save();
  }

  return conversation;
}

export async function chatWithTutor({ message, sessionId, userId, documentId }) {
  let conversation = await findConversationForRequest(sessionId, userId);

  if (!conversation) {
    conversation = new Conversation({ sessionId: sessionId || createSessionId(), userId });
  }

  if (!conversation.title) {
    conversation.title = message.length > 80 ? `${message.slice(0, 80)}...` : message;
  }

  const history = conversation.messages
    .slice(-MAX_HISTORY_MESSAGES)
    .map(({ role, content }) => ({ role, content }));

  const documentAnswer = documentId
    ? await askDocumentQuestion({ documentId, question: message })
    : null;

  conversation.messages.push({
    role: 'user',
    content: message,
    ...(documentAnswer ? {
      attachment: {
        documentId: documentAnswer.documentId,
        filename: documentAnswer.filename
      }
    } : {})
  });
  trimStoredMessages(conversation);
  await conversation.save();

  const reply = documentAnswer?.answer || await generateTutorReply({ history, message });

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

export async function listRecentConversations(userId) {
  const conversations = await Conversation.find({ userId })
    .sort({ updatedAt: -1 })
    .limit(MAX_RECENT_CONVERSATIONS)
    .select('sessionId title updatedAt')
    .lean();

  return conversations.map(({ sessionId, title, updatedAt }) => ({
    sessionId,
    title: title || 'New learning session',
    updatedAt
  }));
}

export async function getConversation(sessionId, userId) {
  const conversation = await Conversation.findOne({ sessionId, userId }).lean();

  if (!conversation) {
    throw new AppError('Conversation not found.', 404, 'CONVERSATION_NOT_FOUND');
  }

  return {
    sessionId: conversation.sessionId,
    title: conversation.title || 'New learning session',
    updatedAt: conversation.updatedAt,
    messages: conversation.messages.map(({ role, content, timestamp, attachment }, index) => ({
      id: `${conversation.sessionId}-${index}`,
      role,
      content,
      timestamp,
      ...(attachment?.filename ? { attachment: { filename: attachment.filename } } : {})
    }))
  };
}

export { MAX_HISTORY_MESSAGES, MAX_STORED_MESSAGES, MAX_RECENT_CONVERSATIONS };
