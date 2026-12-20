import { Router } from 'express';
import type { RateLimitRequestHandler } from 'express-rate-limit';
import { optionalAuth, requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { analyticsController } from '../analytics/analytics.controller.js';
import { analyticsQuerySchema } from '../analytics/analytics.validator.js';
import { linksController } from './links.controller.js';
import {
  createLinkSchema,
  linkIdParamsSchema,
  listLinksQuerySchema,
  updateLinkSchema,
} from './links.validator.js';

export function createLinksRouter(createLinkLimiter: RateLimitRequestHandler): Router {
  const router = Router();

  router.post(
    '/',
    optionalAuth,
    createLinkLimiter,
    validate({ body: createLinkSchema }),
    linksController.create,
  );

  router.get('/', requireAuth, validate({ query: listLinksQuerySchema }), linksController.list);

  router.get(
    '/:id/analytics',
    requireAuth,
    validate({ params: linkIdParamsSchema, query: analyticsQuerySchema }),
    analyticsController.getLinkAnalytics,
  );

  router.patch(
    '/:id',
    requireAuth,
    validate({ params: linkIdParamsSchema, body: updateLinkSchema }),
    linksController.update,
  );

  router.delete(
    '/:id',
    requireAuth,
    validate({ params: linkIdParamsSchema }),
    linksController.remove,
  );

  return router;
}
