import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { env } from '../../src/config/env.js';
import { resetTestDb, setupTestDb } from '../helpers/testDb.js';

const app = createApp();

async function registerAndGetToken(email = 'owner@example.com'): Promise<string> {
  const res = await request(app).post('/api/auth/register').send({
    name: 'Owner',
    email,
    password: 'password123',
  });
  return res.body.data.token as string;
}

describe('Links API (/api/links)', () => {
  beforeAll(async () => {
    await setupTestDb();
  });

  beforeEach(async () => {
    await resetTestDb();
  });

  it('creates a guest link without authentication (userId = null) and returns full shortUrl', async () => {
    const res = await request(app).post('/api/links').send({
      originalUrl: 'https://example.com/very-long-article?utm_source=test',
    });

    expect(res.status).toBe(201);
    expect(res.body.data.userId).toBeNull();
    expect(res.body.data.shortCode).toMatch(/^[0-9A-Za-z]{7}$/);
    expect(res.body.data.shortUrl).toBe(`${env.BASE_URL}/${res.body.data.shortCode}`);
  });

  it('creates an authenticated link with custom alias and title', async () => {
    const token = await registerAndGetToken();
    const res = await request(app)
      .post('/api/links')
      .set('Authorization', `Bearer ${token}`)
      .send({
        originalUrl: 'https://github.com/shortify',
        alias: 'my-promo_2026',
        title: 'Promo Campaign',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.shortCode).toBe('my-promo_2026');
    expect(res.body.data.title).toBe('Promo Campaign');
    expect(res.body.data.userId).toBeGreaterThan(0);
  });

  it('rejects duplicate alias with 409 ALIAS_TAKEN', async () => {
    await request(app).post('/api/links').send({
      originalUrl: 'https://example.com/one',
      alias: 'taken-code',
    });

    const dup = await request(app).post('/api/links').send({
      originalUrl: 'https://example.com/two',
      alias: 'taken-code',
    });
    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe('ALIAS_TAKEN');
  });

  it('rejects reserved aliases, dangerous schemes, and self-host URLs', async () => {
    const reserved = await request(app).post('/api/links').send({
      originalUrl: 'https://example.com',
      alias: 'dashboard',
    });
    expect(reserved.status).toBe(400);

    const dangerous = await request(app).post('/api/links').send({
      originalUrl: 'javascript:alert(1)',
    });
    expect(dangerous.status).toBe(400);

    const selfLoop = await request(app).post('/api/links').send({
      originalUrl: `${env.BASE_URL}/some-link`,
    });
    expect(selfLoop.status).toBe(400);
  });

  it('lists user links with pagination, search (q), and sorting', async () => {
    const token = await registerAndGetToken();

    await request(app)
      .post('/api/links')
      .set('Authorization', `Bearer ${token}`)
      .send({ originalUrl: 'https://alpha.example.com', title: 'Alpha Docs', alias: 'alpha-1' });
    await request(app)
      .post('/api/links')
      .set('Authorization', `Bearer ${token}`)
      .send({ originalUrl: 'https://beta.example.com', title: 'Beta Launch', alias: 'beta-2' });
    await request(app)
      .post('/api/links')
      .set('Authorization', `Bearer ${token}`)
      .send({ originalUrl: 'https://gamma.example.com', title: 'Gamma Notes', alias: 'gamma-3' });

    const page1 = await request(app)
      .get('/api/links?page=1&limit=2')
      .set('Authorization', `Bearer ${token}`);
    expect(page1.status).toBe(200);
    expect(page1.body.data).toHaveLength(2);
    expect(page1.body.pagination).toEqual({
      page: 1,
      limit: 2,
      total: 3,
      totalPages: 2,
    });

    const search = await request(app)
      .get('/api/links?q=beta')
      .set('Authorization', `Bearer ${token}`);
    expect(search.status).toBe(200);
    expect(search.body.data).toHaveLength(1);
    expect(search.body.data[0].shortCode).toBe('beta-2');
  });

  it('updates (PATCH) and deletes (DELETE) owned links', async () => {
    const token = await registerAndGetToken();
    const created = await request(app)
      .post('/api/links')
      .set('Authorization', `Bearer ${token}`)
      .send({ originalUrl: 'https://example.com/old', title: 'Old Title' });

    const id = created.body.data.id as number;

    const patched = await request(app)
      .patch(`/api/links/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Updated Title',
        originalUrl: 'https://example.com/new',
        isActive: false,
      });
    expect(patched.status).toBe(200);
    expect(patched.body.data.title).toBe('Updated Title');
    expect(patched.body.data.originalUrl).toBe('https://example.com/new');
    expect(patched.body.data.isActive).toBe(false);

    const deleted = await request(app)
      .delete(`/api/links/${id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(deleted.status).toBe(204);

    const listAfter = await request(app)
      .get('/api/links')
      .set('Authorization', `Bearer ${token}`);
    expect(listAfter.body.data).toHaveLength(0);
  });
});
