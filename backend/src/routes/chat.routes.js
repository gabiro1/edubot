import { Router } from 'express';

import { postChat, postNewChat } from '../controllers/chat.controller.js';
import { aiRateLimiter } from '../middleware/rateLimit.middleware.js';

const router = Router();

router.post('/', aiRateLimiter, postChat);
router.post('/new', postNewChat);

export default router;
