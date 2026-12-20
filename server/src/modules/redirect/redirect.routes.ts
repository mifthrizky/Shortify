import { Router } from 'express';
import type { RateLimitRequestHandler } from 'express-rate-limit';
import { redirectController } from './redirect.controller.js';

export function createRedirectRouter(redirectLimiter: RateLimitRequestHandler): Router {
  const router = Router();

  router.get('/:code', redirectLimiter, redirectController.handleRedirect);
  router.head('/:code', redirectLimiter, redirectController.handleRedirect);

  return router;
}
