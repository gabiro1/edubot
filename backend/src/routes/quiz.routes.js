import { Router } from 'express';

import { generateQuizController, submitQuizController } from '../controllers/quiz.controller.js';
import { aiRateLimiter } from '../middleware/rateLimit.middleware.js';

const router = Router();

router.post('/generate', aiRateLimiter, generateQuizController);
router.post('/submit', aiRateLimiter, submitQuizController);

export default router;
