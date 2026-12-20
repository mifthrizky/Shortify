import { sql } from 'drizzle-orm';
import { closeDb, db } from '../../src/config/db.js';
import { runMigrations } from '../../src/db/migrate.js';

let migrated = false;

export async function setupTestDb(): Promise<void> {
  if (!migrated) {
    await runMigrations(process.env.TEST_DATABASE_URL);
    migrated = true;
  }
}

export async function resetTestDb(): Promise<void> {
  await db.execute(sql`TRUNCATE TABLE click_events, links, users RESTART IDENTITY CASCADE`);
}

export async function teardownTestDb(): Promise<void> {
  await closeDb();
}
