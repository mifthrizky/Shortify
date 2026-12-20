import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

process.env.NODE_ENV = 'test';
process.env.PORT = process.env.PORT || '3000';
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ||
  process.env.DATABASE_URL ||
  'postgresql://postgres:postgres@localhost:5432/shortify_test';
process.env.TEST_DATABASE_URL = process.env.DATABASE_URL;
process.env.JWT_SECRET =
  process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 32
    ? process.env.JWT_SECRET
    : 'test-jwt-secret-key-at-least-32-characters-long';
process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
process.env.IP_HASH_SECRET =
  process.env.IP_HASH_SECRET && process.env.IP_HASH_SECRET.length >= 16
    ? process.env.IP_HASH_SECRET
    : 'test-ip-hash-secret-16';
// Vitest sets process.env.BASE_URL = '/' by default (from Vite's base config)
if (!process.env.BASE_URL || !/^https?:\/\//.test(process.env.BASE_URL)) {
  process.env.BASE_URL = 'http://localhost:3000';
}
process.env.CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
