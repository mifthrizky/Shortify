import { Router } from 'express';
import type { RateLimitRequestHandler } from 'express-rate-limit';
import { requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { authController } from './auth.controller.js';
import { loginSchema, registerSchema } from './auth.validator.js';

export function createAuthRouter(authLimiter: RateLimitRequestHandler): Router {
  const router = Router();

  router.post('/register', authLimiter, validate({ body: registerSchema }), authController.register);
  router.post('/login', authLimiter, validate({ body: loginSchema }), authController.login);
  router.get('/me', requireAuth, authController.me);

  return router;
}
