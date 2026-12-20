import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { resetTestDb, setupTestDb } from '../helpers/testDb.js';

describe('Rate Limiting (PRD Section 10.1)', () => {
  beforeAll(async () => {
    await setupTestDb();
  });

  beforeEach(async () => {
    await resetTestDb();
  });

  it('returns 429 RATE_LIMITED with Retry-After header when limit is exceeded', async () => {
    const limitedApp = createApp({
      rateLimit: {
        enabled: true,
        guestLinkMax: 2,
        apiMax: 100,
      },
    });

    const r1 = await request(limitedApp)
      .post('/api/links')
      .send({ originalUrl: 'https://example.com/1' });
    const r2 = await request(limitedApp)
      .post('/api/links')
      .send({ originalUrl: 'https://example.com/2' });
    const r3 = await request(limitedApp)
      .post('/api/links')
      .send({ originalUrl: 'https://example.com/3' });

    expect(r1.status).toBe(201);
    expect(r2.status).toBe(201);
    expect(r3.status).toBe(429);
    expect(r3.body.error.code).toBe('RATE_LIMITED');
    expect(r3.headers['retry-after']).toBeDefined();
  });
});
