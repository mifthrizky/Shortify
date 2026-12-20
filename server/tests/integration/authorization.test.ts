import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { resetTestDb, setupTestDb } from '../helpers/testDb.js';

const app = createApp();

describe('Ownership Authorization (FR-D4)', () => {
  beforeAll(async () => {
    await setupTestDb();
  });

  beforeEach(async () => {
    await resetTestDb();
  });

  it('returns 404 (not 403) when User B attempts to read analytics, update, or delete User A link', async () => {
    const userA = await request(app).post('/api/auth/register').send({
      name: 'User A',
      email: 'a@example.com',
      password: 'password123',
    });
    const userB = await request(app).post('/api/auth/register').send({
      name: 'User B',
      email: 'b@example.com',
      password: 'password123',
    });

    const tokenA = userA.body.data.token as string;
    const tokenB = userB.body.data.token as string;

    const linkA = await request(app)
      .post('/api/links')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ originalUrl: 'https://example.com/private-a', title: 'Private A' });
    const linkId = linkA.body.data.id as number;

    const analyticsRes = await request(app)
      .get(`/api/links/${linkId}/analytics`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(analyticsRes.status).toBe(404);

    const patchRes = await request(app)
      .patch(`/api/links/${linkId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ title: 'Hijacked' });
    expect(patchRes.status).toBe(404);

    const deleteRes = await request(app)
      .delete(`/api/links/${linkId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(deleteRes.status).toBe(404);
  });
});
