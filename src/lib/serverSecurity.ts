import { createHmac } from 'crypto';

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0]?.trim() || 'unknown';
  }
  return headers.get('x-real-ip')?.trim() || 'unknown';
}

export function hashRateLimitIdentifier(scope: string, value: string): string {
  const salt =
    process.env.RATE_LIMIT_SALT ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    'f0undr-default-dev-salt';
  const normalized = `${scope}|${value.trim().toLowerCase()}`;
  return createHmac('sha256', salt).update(normalized).digest('hex');
}
