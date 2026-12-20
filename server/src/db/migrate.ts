import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootEnvPath = path.resolve(__dirname, '../../../.env');
dotenv.config({ path: rootEnvPath });
dotenv.config();

const migrationsFolder = path.resolve(__dirname, '../../drizzle');

export async function runMigrations(connectionString?: string): Promise<void> {
  const url =
    connectionString ??
    (process.env.NODE_ENV === 'test' && process.env.TEST_DATABASE_URL
      ? process.env.TEST_DATABASE_URL
      : process.env.DATABASE_URL);

  if (!url) {
    throw new Error('DATABASE_URL is required to run migrations');
  }

  const migrationClient = postgres(url, { max: 1, prepare: false });
  try {
    const db = drizzle(migrationClient);
    await migrate(db, { migrationsFolder });
  } finally {
    await migrationClient.end();
  }
}

const isDirectExecution =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectExecution) {
  runMigrations()
    .then(() => {
      console.log('Database migrations applied successfully.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Failed to run database migrations:', err);
      process.exit(1);
    });
}
