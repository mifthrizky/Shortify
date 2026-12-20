import { describe, expect, it } from 'vitest';
import { generateShortCode } from '../../src/lib/shortCode.js';

describe('generateShortCode', () => {
  it('generates a 7-character base62 string', () => {
    const code = generateShortCode();
    expect(code).toHaveLength(7);
    expect(code).toMatch(/^[0-9A-Za-z]{7}$/);
  });

  it('produces unique values across 1000 generations', () => {
    const generated = new Set<string>();
    for (let i = 0; i < 1000; i++) {
      generated.add(generateShortCode());
    }
    expect(generated.size).toBe(1000);
  });
});
