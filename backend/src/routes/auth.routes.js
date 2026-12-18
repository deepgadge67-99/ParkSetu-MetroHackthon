import { Router } from 'express';
import { env } from '../config/env.js';
import {
  login,
  logout,
  me,
  register,
  registerProviderAccount,
} from '../controllers/auth.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { createRateLimiter } from '../middlewares/rateLimiter.js';

const router = Router();

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 25,
  skip: () => env.nodeEnv === 'test',
  message: 'Too many authentication attempts. Please try again in 15 minutes.',
});

router.post('/register', authLimiter, register);
router.post('/register-provider', authLimiter, registerProviderAccount);
router.post('/login', authLimiter, login);
router.post('/logout', logout);
router.get('/me', authenticate, me);

export default router;
