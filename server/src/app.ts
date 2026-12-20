import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import { checkDbConnection } from './config/db.js';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { errorHandler } from './middleware/errorHandler.js';
import { buildRateLimiters, type RateLimiterOptions } from './middleware/rateLimiter.js';
import { createAuthRouter } from './modules/auth/auth.routes.js';
import { createLinksRouter } from './modules/links/links.routes.js';
import { createRedirectRouter } from './modules/redirect/redirect.routes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const defaultClientDistDir = path.resolve(__dirname, '../../..', 'client/dist');

export interface CreateAppOptions {
  rateLimit?: RateLimiterOptions;
  clientDistDir?: string;
}

export function createApp(options: CreateAppOptions = {}): Express {
  const app = express();
  const clientDistDir = options.clientDistDir ?? defaultClientDistDir;
  const indexHtmlPath = path.join(clientDistDir, 'index.html');
  const hasClientBuild = fs.existsSync(indexHtmlPath);

  // 1. Global middleware (PRD Section 8.2)
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:'],
          connectSrc: ["'self'"],
          fontSrc: ["'self'", 'data:'],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
        },
      },
    }),
  );

  if (env.NODE_ENV === 'development') {
    app.use(
      cors({
        origin: env.CLIENT_ORIGIN,
        credentials: false,
      }),
    );
  }

  app.use(express.json({ limit: '16kb' }));
  app.use(
    pinoHttp({
      logger,
      genReqId: (req) => {
        const existing = req.headers['x-request-id'];
        return typeof existing === 'string' && existing.length > 0
          ? existing
          : crypto.randomUUID();
      },
    }),
  );

  const limiters = buildRateLimiters(options.rateLimit ?? { enabled: env.NODE_ENV !== 'test' });

  // 2. /api/* routes (PRD Section 8.2 step 2)
  app.get('/api/health', async (_req, res) => {
    try {
      await checkDbConnection();
      res.status(200).json({
        data: {
          status: 'ok',
          database: 'up',
          timestamp: new Date().toISOString(),
        },
      });
    } catch (err) {
      logger.error({ err }, 'Health check failed');
      res.status(503).json({
        error: {
          code: 'SERVICE_UNAVAILABLE',
          message: 'Database is unavailable',
        },
      });
    }
  });

  app.use('/api/auth', createAuthRouter(limiters.authLimiter));
  app.use('/api/links', limiters.apiLimiter, createLinksRouter(limiters.createLinkLimiter));

  // Unmatched /api/* returns JSON 404 (never falls through to SPA)
  app.use('/api', (_req, res) => {
    res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: 'API endpoint not found',
      },
    });
  });

  // 3. Static assets from client/dist (PRD Section 8.2 step 3)
  if (hasClientBuild) {
    app.use(
      '/assets',
      express.static(path.join(clientDistDir, 'assets'), {
        maxAge: '1y',
        immutable: true,
      }),
    );
    app.use(express.static(clientDistDir, { index: false }));
  }

  // 4. Known SPA page routes (PRD Section 8.2 step 4; synchronized with RESERVED_CODES)
  if (hasClientBuild) {
    app.get(['/', '/login', '/register', '/dashboard', '/dashboard/{*splat}'], (_req, res) => {
      res.sendFile(indexHtmlPath);
    });
  }

  // 5. Public redirect handler GET/HEAD /:code (PRD Section 8.2 step 5)
  app.use('/', createRedirectRouter(limiters.redirectLimiter));

  // 6. Fallback 404 (PRD Section 8.2 step 6)
  app.use((req, res) => {
    if (hasClientBuild && req.accepts(['html', 'json']) === 'html') {
      res.status(404).sendFile(indexHtmlPath);
      return;
    }
    res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: 'Resource not found',
      },
    });
  });

  // Centralized error handler
  app.use(errorHandler);

  return app;
}
