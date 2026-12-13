import { Router } from 'express';

import { postForgotPassword, postGoogleSignIn, postRegister, postResetPassword, postSignIn } from '../controllers/auth.controller.js';
import { authRateLimiter } from '../middleware/rateLimit.middleware.js';

const router = Router();

router.post('/register', authRateLimiter, postRegister);
router.post('/sign-in', authRateLimiter, postSignIn);
router.post('/google', authRateLimiter, postGoogleSignIn);
router.post('/forgot-password', authRateLimiter, postForgotPassword);
router.post('/reset-password', authRateLimiter, postResetPassword);

export default router;
