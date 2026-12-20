import { describe, expect, it } from 'vitest';
import { escapeLikePattern } from '../../src/lib/escapeLike.js';
import { hashIp } from '../../src/lib/ipHash.js';
import { isReservedCode } from '../../src/lib/reservedCodes.js';

describe('hashIp', () => {
  it('returns deterministic HMAC-SHA256 hex without exposing raw IP', () => {
    const ip = '203.0.113.42';
    const hash1 = hashIp(ip, 'secret-one-123456');
    const hash2 = hashIp(ip, 'secret-one-123456');
    const hashDiff = hashIp(ip, 'secret-two-123456');

    expect(hash1).toBe(hash2);
    expect(hash1).not.toBe(hashDiff);
    expect(hash1).toHaveLength(64);
    expect(hash1).not.toContain(ip);
  });

  it('returns null for empty IP', () => {
    expect(hashIp(undefined, 'secret')).toBeNull();
    expect(hashIp('   ', 'secret')).toBeNull();
  });
});

describe('isReservedCode', () => {
  it('matches reserved routes case-insensitively', () => {
    expect(isReservedCode('api')).toBe(true);
    expect(isReservedCode('API')).toBe(true);
    expect(isReservedCode('Dashboard')).toBe(true);
    expect(isReservedCode('login')).toBe(true);
    expect(isReservedCode('register')).toBe(true);
    expect(isReservedCode('my-custom-alias')).toBe(false);
  });
});

describe('escapeLikePattern', () => {
  it('escapes %, _, and backslash characters', () => {
    expect(escapeLikePattern('100%_test\\path')).toBe('100\\%\\_test\\\\path');
  });
});
