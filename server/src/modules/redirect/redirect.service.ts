import type { IncomingHttpHeaders } from 'node:http';
import { env } from '../../config/env.js';
import type { Link } from '../../db/schema.js';
import { hashIp } from '../../lib/ipHash.js';
import { logger } from '../../lib/logger.js';
import { parseReferrer, sanitizeUserAgent } from '../../lib/referrerParser.js';
import { redirectRepository } from './redirect.repository.js';

export interface TrackClickInput {
  referrerHeader?: string;
  userAgentHeader?: string;
  ip?: string;
}

export function isPrefetchRequest(headers: IncomingHttpHeaders): boolean {
  const candidates = [
    headers['purpose'],
    headers['x-purpose'],
    headers['sec-purpose'],
    headers['x-moz'],
  ];

  return candidates.some((val) => {
    if (typeof val !== 'string') return false;
    const lower = val.toLowerCase();
    return lower.includes('prefetch') || lower.includes('preview');
  });
}

export const redirectService = {
  async resolveCode(shortCode: string): Promise<Link | undefined> {
    return redirectRepository.findByShortCode(shortCode);
  },

  async trackClick(linkId: number, input: TrackClickInput): Promise<void> {
    const { referrer, referrerHost } = parseReferrer(input.referrerHeader);
    const userAgent = sanitizeUserAgent(input.userAgentHeader);
    const ipHash = hashIp(input.ip, env.IP_HASH_SECRET);

    try {
      await redirectRepository.recordClickAtomic(linkId, {
        referrer,
        referrerHost,
        userAgent,
        ipHash,
      });
    } catch (err) {
      // Per FR-R3: log failure without impacting redirect reliability
      logger.error({ err, linkId }, 'Failed to record click event');
    }
  },
};
