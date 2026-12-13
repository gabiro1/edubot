import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.utils.js';
import { readIdentifier, readString } from '../utils/validation.utils.js';
import { chatWithTutor, getConversation, listRecentConversations, startNewConversation } from '../services/chat.service.js';

export const postChat = asyncHandler(async (req, res) => {
  const message = readString(req.body?.message, 'message', { maxLength: 2_000 });
  const sessionId = req.body?.sessionId
    ? readIdentifier(req.body.sessionId, 'sessionId')
    : undefined;
  const documentId = req.body?.documentId
    ? readIdentifier(req.body.documentId, 'documentId')
    : undefined;
  const result = await chatWithTutor({ message, sessionId, userId: req.user?.sub, documentId });
  sendSuccess(res, result);
});

export const postNewChat = asyncHandler(async (req, res) => {
  const result = await startNewConversation({ userId: req.user?.sub });
  sendSuccess(res, result, 201);
});

export const getRecentConversations = asyncHandler(async (req, res) => {
  const conversations = await listRecentConversations(req.user.sub);
  sendSuccess(res, { conversations });
});

export const getChatConversation = asyncHandler(async (req, res) => {
  const sessionId = readIdentifier(req.params.sessionId, 'sessionId');
  const conversation = await getConversation(sessionId, req.user.sub);
  sendSuccess(res, conversation);
});
