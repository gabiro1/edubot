import { Router } from 'express';

import { getChatConversation, getRecentConversations, postChat, postNewChat } from '../controllers/chat.controller.js';
import { optionalAuth, requireAuth } from '../middleware/auth.middleware.js';
import { aiRateLimiter } from '../middleware/rateLimit.middleware.js';

const router = Router();

router.get('/recent', requireAuth, getRecentConversations);
router.get('/:sessionId', requireAuth, getChatConversation);
router.post('/', optionalAuth, aiRateLimiter, postChat);
router.post('/new', optionalAuth, postNewChat);

export default router;
