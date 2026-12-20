import { describe, expect, it } from 'vitest';
import { parseReferrer, sanitizeUserAgent } from '../../src/lib/referrerParser.js';

describe('parseReferrer', () => {
  it('extracts lowercase hostname from valid http/https referrers', () => {
    expect(parseReferrer('https://GitHub.com/user/repo?tab=readme')).toEqual({
      referrer: 'https://GitHub.com/user/repo?tab=readme',
      referrerHost: 'github.com',
    });
  });

  it('returns null fields for empty or undefined referrers', () => {
    expect(parseReferrer(undefined)).toEqual({ referrer: null, referrerHost: null });
    expect(parseReferrer('   ')).toEqual({ referrer: null, referrerHost: null });
  });

  it('handles malformed referrer gracefully with null hostname', () => {
    expect(parseReferrer('not-a-valid-url')).toEqual({
      referrer: 'not-a-valid-url',
      referrerHost: null,
    });
  });

  it('truncates referrer longer than 2048 characters', () => {
    const longRef = `https://example.com/${'x'.repeat(2500)}`;
    const parsed = parseReferrer(longRef);
    expect(parsed.referrer).toHaveLength(2048);
    expect(parsed.referrerHost).toBe('example.com');
  });
});

describe('sanitizeUserAgent', () => {
  it('returns null for empty values and truncates over 512 chars', () => {
    expect(sanitizeUserAgent(undefined)).toBeNull();
    expect(sanitizeUserAgent('')).toBeNull();
    expect(sanitizeUserAgent('A'.repeat(600))).toHaveLength(512);
  });
});
