import { describe, expect, it } from 'vitest';
import { validateDestinationUrl } from '../../src/lib/urlValidator.js';

const BASE_URL = 'https://short.example.com';

describe('validateDestinationUrl', () => {
  it('accepts valid http and https URLs', () => {
    expect(validateDestinationUrl('https://google.com/search?q=shortify', BASE_URL).valid).toBe(
      true,
    );
    expect(validateDestinationUrl('http://example.org/docs', BASE_URL).valid).toBe(true);
  });

  it('rejects dangerous schemes (javascript, data, file)', () => {
    expect(validateDestinationUrl('javascript:alert(1)', BASE_URL).valid).toBe(false);
    expect(validateDestinationUrl('data:text/html,<h1>hi</h1>', BASE_URL).valid).toBe(false);
    expect(validateDestinationUrl('file:///etc/passwd', BASE_URL).valid).toBe(false);
  });

  it('rejects malformed URLs and empty input', () => {
    expect(validateDestinationUrl('', BASE_URL).valid).toBe(false);
    expect(validateDestinationUrl('not-a-url', BASE_URL).valid).toBe(false);
  });

  it('rejects URLs exceeding 2048 characters', () => {
    const longUrl = `https://example.com/${'a'.repeat(2040)}`;
    expect(longUrl.length).toBeGreaterThan(2048);
    expect(validateDestinationUrl(longUrl, BASE_URL).valid).toBe(false);
  });

  it('rejects URLs pointing to Shortify own host (redirect loop prevention)', () => {
    expect(validateDestinationUrl('https://short.example.com/abc1234', BASE_URL).valid).toBe(false);
    expect(validateDestinationUrl('https://SHORT.EXAMPLE.COM/dashboard', BASE_URL).valid).toBe(
      false,
    );
  });
});
