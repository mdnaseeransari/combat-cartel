import type { RequestHandler } from 'express';
import { ADMIN_CSRF_HEADER, ADMIN_CSRF_VALUE } from '../lib/limits';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function requireCsrf(clientOrigin: string): RequestHandler {
  return (req, res, next) => {
    if (SAFE_METHODS.has(req.method.toUpperCase())) {
      next();
      return;
    }

    const requestedWith = req.headers[ADMIN_CSRF_HEADER];
    const originHeader = req.headers.origin;

    if (
      typeof requestedWith !== 'string' ||
      requestedWith !== ADMIN_CSRF_VALUE ||
      typeof originHeader !== 'string' ||
      originHeader !== clientOrigin
    ) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    next();
  };
}
