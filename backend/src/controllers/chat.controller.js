import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.utils.js';
import { readIdentifier, readString } from '../utils/validation.utils.js';
import { chatWithTutor, startNewConversation } from '../services/chat.service.js';

export const postChat = asyncHandler(async (req, res) => {
  const message = readString(req.body?.message, 'message', { maxLength: 2_000 });
  const sessionId = req.body?.sessionId
    ? readIdentifier(req.body.sessionId, 'sessionId')
    : undefined;
  const result = await chatWithTutor({ message, sessionId });
  sendSuccess(res, result);
});

export const postNewChat = asyncHandler(async (req, res) => {
  const result = await startNewConversation();
  sendSuccess(res, result, 201);
});
