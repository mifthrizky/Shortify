const MAX_REFERRER_LENGTH = 2048;
const MAX_USER_AGENT_LENGTH = 512;

export interface ParsedReferrer {
  referrer: string | null;
  referrerHost: string | null;
}

export function parseReferrer(rawReferrer: string | undefined | null): ParsedReferrer {
  if (!rawReferrer) {
    return { referrer: null, referrerHost: null };
  }

  const trimmed = rawReferrer.trim();
  if (!trimmed) {
    return { referrer: null, referrerHost: null };
  }

  const truncated =
    trimmed.length > MAX_REFERRER_LENGTH ? trimmed.slice(0, MAX_REFERRER_LENGTH) : trimmed;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { referrer: truncated, referrerHost: null };
    }
    return {
      referrer: truncated,
      referrerHost: parsed.hostname.toLowerCase() || null,
    };
  } catch {
    return { referrer: truncated, referrerHost: null };
  }
}

export function sanitizeUserAgent(rawUserAgent: string | undefined | null): string | null {
  if (!rawUserAgent) {
    return null;
  }
  const trimmed = rawUserAgent.trim();
  if (!trimmed) {
    return null;
  }
  return trimmed.length > MAX_USER_AGENT_LENGTH
    ? trimmed.slice(0, MAX_USER_AGENT_LENGTH)
    : trimmed;
}
