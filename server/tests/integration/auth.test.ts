import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { env } from '../../src/config/env.js';
import { resetTestDb, setupTestDb } from '../helpers/testDb.js';

const app = createApp();

describe('Auth API (/api/auth)', () => {
  beforeAll(async () => {
    await setupTestDb();
  });

  beforeEach(async () => {
    await resetTestDb();
  });

  it('registers a new user, normalizes email, and hides passwordHash', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Raka Pratama',
      email: '  RAKA@Example.com  ',
      password: 'strongpassword123',
    });

    expect(res.status).toBe(201);
    expect(res.body.data.user.email).toBe('raka@example.com');
    expect(res.body.data.user.name).toBe('Raka Pratama');
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(typeof res.body.data.token).toBe('string');
  });

  it('returns 409 EMAIL_TAKEN for duplicate email (case-insensitive)', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'User 1',
      email: 'dup@example.com',
      password: 'password123',
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'User 2',
      email: 'DUP@example.com',
      password: 'password456',
    });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });

  it('returns 400 VALIDATION_ERROR for short password or invalid email', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: '',
      email: 'not-an-email',
      password: '123',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(Array.isArray(res.body.error.details)).toBe(true);
  });

  it('logs in with valid credentials and returns uniform 401 message for wrong email or password', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Dina',
      email: 'dina@example.com',
      password: 'secretpassword',
    });

    const okRes = await request(app).post('/api/auth/login').send({
      email: 'DINA@example.com',
      password: 'secretpassword',
    });
    expect(okRes.status).toBe(200);
    expect(typeof okRes.body.data.token).toBe('string');

    const wrongEmailRes = await request(app).post('/api/auth/login').send({
      email: 'nonexistent@example.com',
      password: 'secretpassword',
    });
    const wrongPassRes = await request(app).post('/api/auth/login').send({
      email: 'dina@example.com',
      password: 'wrongpassword',
    });

    expect(wrongEmailRes.status).toBe(401);
    expect(wrongPassRes.status).toBe(401);
    expect(wrongEmailRes.body.error.code).toBe('UNAUTHORIZED');
    expect(wrongPassRes.body.error.code).toBe('UNAUTHORIZED');
    expect(wrongEmailRes.body.error.message).toBe(wrongPassRes.body.error.message);
  });

  it('GET /api/auth/me works with valid token and rejects missing/invalid/expired tokens', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Me User',
      email: 'me@example.com',
      password: 'password123',
    });
    const token = reg.body.data.token as string;
    const userId = reg.body.data.user.id as number;

    const okRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.user.email).toBe('me@example.com');

    const missingRes = await request(app).get('/api/auth/me');
    expect(missingRes.status).toBe(401);

    const invalidRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer not.a.valid.jwt');
    expect(invalidRes.status).toBe(401);

    const expiredToken = jwt.sign({ email: 'me@example.com' }, env.JWT_SECRET, {
      algorithm: 'HS256',
      subject: String(userId),
      expiresIn: -10,
    });
    const expiredRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`);
    expect(expiredRes.status).toBe(401);
  });
});
