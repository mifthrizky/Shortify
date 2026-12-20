import { eq } from 'drizzle-orm';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { db } from '../../src/config/db.js';
import { clickEvents, links } from '../../src/db/schema.js';
import { resetTestDb, setupTestDb } from '../helpers/testDb.js';

const app = createApp();

async function waitForClickCount(linkId: number, expected: number, timeoutMs = 1500): Promise<number> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const [row] = await db.select().from(links).where(eq(links.id, linkId)).limit(1);
    if (row && row.clicksCount >= expected) {
      return row.clicksCount;
    }
    await new Promise((resolve) => setTimeout(resolve, 30));
  }
  const [row] = await db.select().from(links).where(eq(links.id, linkId)).limit(1);
  return row?.clicksCount ?? 0;
}

describe('Public Redirect (GET/HEAD /:code)', () => {
  beforeAll(async () => {
    await setupTestDb();
  });

  beforeEach(async () => {
    await resetTestDb();
  });

  it('redirects with 302, sets Cache-Control: no-store, and records click atomically', async () => {
    const created = await request(app).post('/api/links').send({
      originalUrl: 'https://example.org/landing',
      alias: 'go-landing',
    });
    const linkId = created.body.data.id as number;

    const res = await request(app)
      .get('/go-landing')
      .set('Referer', 'https://news.ycombinator.com/item?id=1')
      .set('User-Agent', 'ShortifyTestAgent/1.0');

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('https://example.org/landing');
    expect(res.headers['cache-control']).toBe('no-store');

    const clicksCount = await waitForClickCount(linkId, 1);
    expect(clicksCount).toBe(1);

    const events = await db.select().from(clickEvents).where(eq(clickEvents.linkId, linkId));
    expect(events).toHaveLength(1);
    expect(events[0]?.referrerHost).toBe('news.ycombinator.com');
    expect(events[0]?.userAgent).toBe('ShortifyTestAgent/1.0');
    expect(events[0]?.ipHash).toHaveLength(64);
  });

  it('does not count HEAD requests or prefetch requests', async () => {
    const created = await request(app).post('/api/links').send({
      originalUrl: 'https://example.org/head-test',
      alias: 'head-only',
    });
    const linkId = created.body.data.id as number;

    const headRes = await request(app).head('/head-only');
    expect(headRes.status).toBe(302);

    const prefetchRes = await request(app).get('/head-only').set('Purpose', 'prefetch');
    expect(prefetchRes.status).toBe(302);

    await new Promise((resolve) => setTimeout(resolve, 150));
    const [row] = await db.select().from(links).where(eq(links.id, linkId)).limit(1);
    expect(row?.clicksCount).toBe(0);
  });

  it('returns 404 for unknown short codes and 410 for inactive links', async () => {
    const missing = await request(app).get('/nonexistent999');
    expect(missing.status).toBe(404);

    const reg = await request(app).post('/api/auth/register').send({
      name: 'Deactivator',
      email: 'deact@example.com',
      password: 'password123',
    });
    const token = reg.body.data.token as string;

    const created = await request(app)
      .post('/api/links')
      .set('Authorization', `Bearer ${token}`)
      .send({ originalUrl: 'https://example.org/off', alias: 'off-link' });

    await request(app)
      .patch(`/api/links/${created.body.data.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ isActive: false });

    const gone = await request(app).get('/off-link').set('Accept', 'application/json');
    expect(gone.status).toBe(410);
    expect(gone.body.error.code).toBe('LINK_INACTIVE');
  });
});
