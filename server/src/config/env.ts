import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootEnvPath = path.resolve(__dirname, '../../../.env');

// Load .env from repo root (does not override already-set process.env values)
dotenv.config({ path: rootEnvPath });
dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  TEST_DATABASE_URL: z.string().optional(),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRES_IN: z.string().min(1).default('7d'),
  IP_HASH_SECRET: z.string().min(16, 'IP_HASH_SECRET must be at least 16 characters'),
  BASE_URL: z
    .string()
    .url('BASE_URL must be a valid URL')
    .refine((val) => val.startsWith('http://') || val.startsWith('https://'), {
      message: 'BASE_URL must use http or https protocol',
    })
    .transform((val) => val.replace(/\/+$/, '')),
  CLIENT_ORIGIN: z
    .string()
    .url('CLIENT_ORIGIN must be a valid URL')
    .default('http://localhost:5173'),
});

export type Env = z.infer<typeof envSchema>;

function parseEnv(): Env {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const formatted = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment variables:\n${formatted}`);
  }
  return parsed.data;
}

export const env: Env = parseEnv();
