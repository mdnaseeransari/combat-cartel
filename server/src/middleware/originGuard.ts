import type { RequestHandler } from 'express';

export function requireAllowedOrigin(clientOrigin: string): RequestHandler {
  return (req, res, next) => {
    const originHeader = req.headers.origin;
    if (originHeader === undefined) {
      next();
      return;
    }

    if (typeof originHeader !== 'string' || originHeader !== clientOrigin) {
      res.status(403).json({ error: 'Origin not allowed' });
      return;
    }

    next();
  };
}
