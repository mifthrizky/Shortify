import type { NextFunction, Request, Response } from 'express';
import { isPrefetchRequest, redirectService } from './redirect.service.js';

const INACTIVE_LINK_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Link Inactive — Shortify</title>
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; background: #0f172a; color: #f8fafc; display: grid; place-items: center; min-height: 100vh; margin: 0; padding: 1.5rem; }
      main { max-width: 28rem; text-align: center; background: #1e293b; border: 1px solid #334155; border-radius: 1rem; padding: 2rem; }
      h1 { margin: 0 0 0.75rem; font-size: 1.5rem; }
      p { margin: 0 0 1.5rem; color: #cbd5e1; line-height: 1.6; }
      a { display: inline-block; background: #6366f1; color: #ffffff; text-decoration: none; font-weight: 600; padding: 0.625rem 1.25rem; border-radius: 0.5rem; }
      a:hover { background: #4f46e5; }
    </style>
  </head>
  <body>
    <main>
      <h1>410 — Link Inactive</h1>
      <p>This short link has been deactivated by its owner and is no longer available.</p>
      <a href="/">Back to Shortify</a>
    </main>
  </body>
</html>`;

export const redirectController = {
  async handleRedirect(req: Request, res: Response, next: NextFunction): Promise<void> {
    const rawCode = req.params.code;
    const code = Array.isArray(rawCode) ? rawCode[0] : rawCode;
    if (!code) {
      next();
      return;
    }

    const link = await redirectService.resolveCode(code);
    if (!link) {
      next();
      return;
    }

    // Prevent browser/proxy caching so every click is tracked accurately (FR-R6)
    res.setHeader('Cache-Control', 'no-store');

    if (!link.isActive) {
      if (req.accepts(['html', 'json']) === 'json') {
        res.status(410).json({
          error: {
            code: 'LINK_INACTIVE',
            message: 'This short link is no longer active',
          },
        });
        return;
      }

      res.status(410).type('html').send(INACTIVE_LINK_HTML);
      return;
    }

    // Send 302 redirect immediately before recording analytics (FR-R1, FR-R3)
    res.redirect(302, link.originalUrl);

    // Only count GET requests that are not prefetch/preview (FR-R5)
    if (req.method === 'GET' && !isPrefetchRequest(req.headers)) {
      const referrerHeader =
        typeof req.headers.referer === 'string' ? req.headers.referer : undefined;
      const userAgentHeader =
        typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : undefined;

      void redirectService.trackClick(link.id, {
        referrerHeader,
        userAgentHeader,
        ip: req.ip,
      });
    }
  },
};
