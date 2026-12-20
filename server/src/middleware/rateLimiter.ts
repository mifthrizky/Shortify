import type { Request, Response } from 'express';
import rateLimit, { type RateLimitRequestHandler } from 'express-rate-limit';

export interface RateLimiterOptions {
  enabled?: boolean;
  authMax?: number;
  guestLinkMax?: number;
  userLinkMax?: number;
  redirectMax?: number;
  apiMax?: number;
}

function rateLimitHandler(_req: Request, res: Response): void {
  res.status(429).json({
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many requests, please try again later',
    },
  });
}

function createLimiter(
  windowMs: number,
  limit: number | ((req: Request) => number),
  enabled: boolean,
  keyGenerator?: (req: Request) => string,
): RateLimitRequestHandler {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: true, // ensures Retry-After header is always set on 429
    skip: () => !enabled,
    keyGenerator,
    handler: rateLimitHandler,
  });
}

export function buildRateLimiters(options: RateLimiterOptions = {}) {
  const enabled = options.enabled ?? true;

  // POST /api/auth/* -> 10 req / 15 min / IP
  const authLimiter = createLimiter(15 * 60 * 1000, options.authMax ?? 10, enabled);

  // POST /api/links -> 10/hr/IP (guest) or 60/hr/user (authenticated)
  const createLinkLimiter = createLimiter(
    60 * 60 * 1000,
    (req) => (req.user ? (options.userLinkMax ?? 60) : (options.guestLinkMax ?? 10)),
    enabled,
    (req) => (req.user ? `user:${req.user.userId}` : `ip:${req.ip ?? 'unknown'}`),
  );

  // GET /:code -> 300/min/IP
  const redirectLimiter = createLimiter(60 * 1000, options.redirectMax ?? 300, enabled);

  // Other /api/* -> 100/min/IP
  const apiLimiter = createLimiter(60 * 1000, options.apiMax ?? 100, enabled);

  return {
    authLimiter,
    createLinkLimiter,
    redirectLimiter,
    apiLimiter,
  };
}
