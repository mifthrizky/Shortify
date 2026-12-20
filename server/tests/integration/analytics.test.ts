import { eq } from 'drizzle-orm';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { db } from '../../src/config/db.js';
import { clickEvents, links } from '../../src/db/schema.js';
import { resetTestDb, setupTestDb } from '../helpers/testDb.js';

const app = createApp();

describe('Analytics API (GET /api/links/:id/analytics)', () => {
  beforeAll(async () => {
    await setupTestDb();
  });

  beforeEach(async () => {
    await resetTestDb();
  });

  it('returns zero-filled dailyClicks, top referrers, uniqueVisitors, and recentClicks', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Analyst',
      email: 'analyst@example.com',
      password: 'password123',
    });
    const token = reg.body.data.token as string;

    const created = await request(app)
      .post('/api/links')
      .set('Authorization', `Bearer ${token}`)
      .send({ originalUrl: 'https://example.com/report', alias: 'report-1' });
    const linkId = created.body.data.id as number;

    const now = new Date();
    const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);

    await db.insert(clickEvents).values([
      {
        linkId,
        referrer: 'https://github.com/org/repo',
        referrerHost: 'github.com',
        userAgent: 'Agent/1',
        ipHash: 'hash-a',
        clickedAt: now,
      },
      {
        linkId,
        referrer: 'https://github.com/other',
        referrerHost: 'github.com',
        userAgent: 'Agent/2',
        ipHash: 'hash-b',
        clickedAt: now,
      },
      {
        linkId,
        referrer: null,
        referrerHost: null,
        userAgent: 'Agent/3',
        ipHash: 'hash-a',
        clickedAt: twoDaysAgo,
      },
    ]);
    await db.update(links).set({ clicksCount: 3 }).where(eq(links.id, linkId));

    const res = await request(app)
      .get(`/api/links/${linkId}/analytics?days=7`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.totalClicks).toBe(3);
    expect(res.body.data.periodClicks).toBe(3);
    expect(res.body.data.uniqueVisitors).toBe(2);
    expect(res.body.data.dailyClicks).toHaveLength(7);

    const totalFromDaily = res.body.data.dailyClicks.reduce(
      (sum: number, item: { clicks: number }) => sum + item.clicks,
      0,
    );
    expect(totalFromDaily).toBe(3);

    expect(res.body.data.topReferrers).toEqual([
      { referrer: 'github.com', clicks: 2 },
      { referrer: 'Direct / Unknown', clicks: 1 },
    ]);

    expect(res.body.data.recentClicks).toHaveLength(3);
  });

  it('rejects days outside 7..30 with 400 VALIDATION_ERROR', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Analyst',
      email: 'analyst2@example.com',
      password: 'password123',
    });
    const token = reg.body.data.token as string;
    const created = await request(app)
      .post('/api/links')
      .set('Authorization', `Bearer ${token}`)
      .send({ originalUrl: 'https://example.com/r2' });

    const tooLow = await request(app)
      .get(`/api/links/${created.body.data.id}/analytics?days=3`)
      .set('Authorization', `Bearer ${token}`);
    expect(tooLow.status).toBe(400);

    const tooHigh = await request(app)
      .get(`/api/links/${created.body.data.id}/analytics?days=90`)
      .set('Authorization', `Bearer ${token}`);
    expect(tooHigh.status).toBe(400);
  });
});
