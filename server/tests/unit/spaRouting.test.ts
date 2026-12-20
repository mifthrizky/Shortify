import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';

describe('Express 1-Server SPA Routing Order (PRD Section 8.2)', () => {
  let tmpDistDir: string;

  beforeAll(() => {
    tmpDistDir = fs.mkdtempSync(path.join(os.tmpdir(), 'shortify-client-dist-'));
    fs.mkdirSync(path.join(tmpDistDir, 'assets'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDistDir, 'index.html'),
      '<!doctype html><html><body><div id="root">SHORTIFY_SPA</div></body></html>',
    );
    fs.writeFileSync(path.join(tmpDistDir, 'assets', 'app-abc123.js'), 'console.log("ok");');
  });

  afterAll(() => {
    fs.rmSync(tmpDistDir, { recursive: true, force: true });
  });

  it('serves SPA index.html for known routes without hitting /:code redirect', async () => {
    const app = createApp({ clientDistDir: tmpDistDir });

    for (const spaRoute of ['/', '/login', '/register', '/dashboard', '/dashboard/links/42']) {
      const res = await request(app).get(spaRoute);
      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toContain('text/html');
      expect(res.text).toContain('SHORTIFY_SPA');
    }
  });

  it('serves hashed static assets with immutable long-term cache headers', async () => {
    const app = createApp({ clientDistDir: tmpDistDir });
    const res = await request(app).get('/assets/app-abc123.js');
    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toContain('immutable');
  });

  it('returns JSON 404 for unknown /api/* routes instead of falling through to SPA', async () => {
    const app = createApp({ clientDistDir: tmpDistDir });
    const res = await request(app).get('/api/unknown-endpoint');
    expect(res.status).toBe(404);
    expect(res.headers['content-type']).toContain('application/json');
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
