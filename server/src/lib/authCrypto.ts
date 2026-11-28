import crypto from 'node:crypto';
import type { CookieOptions } from 'express';
import { ADMIN_COOKIE_NAME_DEV, ADMIN_COOKIE_NAME_PROD } from './limits';

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function computeThrottleKey(rawKey: string, pepper: string): string {
  return crypto.createHmac('sha256', pepper).update(rawKey).digest('hex');
}

export function hashIpPrefix(ip: string, pepper: string): string {
  return crypto.createHmac('sha256', pepper).update(`logip:${ip}`).digest('hex').slice(0, 12);
}

export function maskEmail(email: string): string {
  const normalized = email.trim().toLowerCase();
  const atIndex = normalized.indexOf('@');
  if (atIndex <= 0 || atIndex === normalized.length - 1) {
    return '***';
  }
  const local = normalized.slice(0, atIndex);
  const domain = normalized.slice(atIndex + 1);
  return `${local[0]}***@${domain}`;
}

export function getAdminCookieName(nodeEnv: string): string {
  return nodeEnv === 'production' ? ADMIN_COOKIE_NAME_PROD : ADMIN_COOKIE_NAME_DEV;
}

export function getAdminCookieOptions(nodeEnv: string): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: nodeEnv === 'production',
  };
}
