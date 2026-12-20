import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { setupTestDb } from '../helpers/testDb.js';

const app = createApp();

describe('GET /api/health', () => {
  beforeAll(async () => {
    await setupTestDb();
  });

  it('returns 200 with database up', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.database).toBe('up');
    expect(typeof res.body.data.timestamp).toBe('string');
  });

  it('returns 404 JSON for unknown /api/* paths', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
