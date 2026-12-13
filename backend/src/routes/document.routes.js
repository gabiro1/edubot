import { Router } from 'express';

import { postDocumentQuestion, uploadDocument } from '../controllers/document.controller.js';
import { uploadRateLimiter } from '../middleware/rateLimit.middleware.js';
import { uploadDocumentFile } from '../middleware/upload.middleware.js';
import { aiRateLimiter } from '../middleware/rateLimit.middleware.js';

const router = Router();

router.post('/upload', uploadRateLimiter, uploadDocumentFile, uploadDocument);
router.post('/ask', aiRateLimiter, postDocumentQuestion);

export default router;
