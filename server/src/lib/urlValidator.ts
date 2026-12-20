const MAX_URL_LENGTH = 2048;

export interface UrlValidationResult {
  valid: boolean;
  reason?: string;
  normalizedUrl?: string;
}

export function validateDestinationUrl(rawUrl: string, baseUrl: string): UrlValidationResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, reason: 'URL is required' };
  }

  if (trimmed.length > MAX_URL_LENGTH) {
    return { valid: false, reason: `URL must be at most ${MAX_URL_LENGTH} characters` };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, reason: 'URL format is invalid' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { valid: false, reason: 'Only http and https URLs are allowed' };
  }

  if (!parsed.hostname) {
    return { valid: false, reason: 'URL must include a valid hostname' };
  }

  // Prevent redirect loop pointing back to Shortify's own host (FR-S5)
  try {
    const appOrigin = new URL(baseUrl);
    if (parsed.host.toLowerCase() === appOrigin.host.toLowerCase()) {
      return { valid: false, reason: 'Destination URL cannot point to Shortify itself' };
    }
  } catch {
    // baseUrl already validated by Zod at boot
  }

  return { valid: true, normalizedUrl: trimmed };
}
