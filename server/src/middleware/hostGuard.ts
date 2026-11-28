import type { RequestHandler } from 'express';

export function createHostGuard(allowedHosts: readonly string[]): RequestHandler {
  const allowSet = new Set(allowedHosts.map((host) => host.toLowerCase()));

  return (req, res, next) => {
    const rawHost = req.headers.host;
    if (typeof rawHost !== 'string') {
      res.status(421).json({ error: 'Invalid host' });
      return;
    }

    const normalizedHost = rawHost.trim().toLowerCase();
    if (!normalizedHost || !allowSet.has(normalizedHost)) {
      res.status(421).json({ error: 'Invalid host' });
      return;
    }

    next();
  };
}
