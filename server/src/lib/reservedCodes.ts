/**
 * Single source of truth for reserved top-level path segments.
 * Must stay synchronized with Express SPA routes (PRD Section 8.2 & FR-S4).
 */
export const RESERVED_CODES = new Set<string>([
  'api',
  'login',
  'register',
  'dashboard',
  'assets',
  'health',
  'favicon.ico',
  'robots.txt',
  'sitemap.xml',
  'manifest.json',
  'not-found',
  'gone',
]);

export function isReservedCode(code: string): boolean {
  return RESERVED_CODES.has(code.toLowerCase());
}
