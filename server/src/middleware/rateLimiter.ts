import rateLimit from 'express-rate-limit';
import {
  ADMIN_LOGIN_RATE_LIMIT_MAX,
  ADMIN_LOGIN_RATE_LIMIT_WINDOW_MS,
  ADMIN_UPLOAD_RATE_LIMIT_MAX,
  ADMIN_UPLOAD_RATE_LIMIT_WINDOW_MS,
  ADMIN_WRITE_RATE_LIMIT_MAX,
  ADMIN_WRITE_RATE_LIMIT_WINDOW_MS,
  FORM_RATE_LIMIT_MAX,
  FORM_RATE_LIMIT_WINDOW_MS,
  HEALTH_RATE_LIMIT_MAX,
  HEALTH_RATE_LIMIT_WINDOW_MS,
} from '../lib/limits';

export function createGlobalRateLimiter() {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Too many requests, please try again later.' },
  });
}

export function createHealthRateLimiter() {
  return rateLimit({
    windowMs: HEALTH_RATE_LIMIT_WINDOW_MS,
    limit: HEALTH_RATE_LIMIT_MAX,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Too many health check requests, please try again later.' },
  });
}

export function createFormRateLimiter() {
  return rateLimit({
    windowMs: FORM_RATE_LIMIT_WINDOW_MS,
    limit: FORM_RATE_LIMIT_MAX,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Too many submissions from this network. Please try again later.' },
  });
}

export function createAdminLoginRateLimiter() {
  return rateLimit({
    windowMs: ADMIN_LOGIN_RATE_LIMIT_WINDOW_MS,
    limit: ADMIN_LOGIN_RATE_LIMIT_MAX,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Too many attempts. Try again later.' },
  });
}

export function createAdminWriteRateLimiter() {
  return rateLimit({
    windowMs: ADMIN_WRITE_RATE_LIMIT_WINDOW_MS,
    limit: ADMIN_WRITE_RATE_LIMIT_MAX,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Too many admin requests, please slow down.' },
  });
}

export function createAdminUploadRateLimiter() {
  return rateLimit({
    windowMs: ADMIN_UPLOAD_RATE_LIMIT_WINDOW_MS,
    limit: ADMIN_UPLOAD_RATE_LIMIT_MAX,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Upload rate limit reached. Please try again later.' },
  });
}

export const globalRateLimiter = createGlobalRateLimiter();
