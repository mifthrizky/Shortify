import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { env } from './env.js';
import * as schema from '../db/schema.js';

const connectionString =
  env.NODE_ENV === 'test' && env.TEST_DATABASE_URL ? env.TEST_DATABASE_URL : env.DATABASE_URL;

// prepare: false ensures compatibility with transaction poolers (Neon / Supabase pgBouncer)
export const sqlClient = postgres(connectionString, {
  prepare: false,
  max: env.NODE_ENV === 'test' ? 5 : 10,
});

export const db = drizzle(sqlClient, { schema });

export async function checkDbConnection(): Promise<boolean> {
  await sqlClient`SELECT 1`;
  return true;
}

export async function closeDb(): Promise<void> {
  await sqlClient.end({ timeout: 5 });
}
