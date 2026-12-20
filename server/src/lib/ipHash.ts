import crypto from 'node:crypto';

export function hashIp(ip: string | undefined | null, secret: string): string | null {
  if (!ip) {
    return null;
  }
  const normalized = ip.trim();
  if (!normalized) {
    return null;
  }
  return crypto.createHmac('sha256', secret).update(normalized).digest('hex');
}
