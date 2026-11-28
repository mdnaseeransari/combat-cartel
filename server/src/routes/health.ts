import { Router } from 'express';
import type { TtlCache } from '../lib/cache';
import { createHealthRateLimiter } from '../middleware/rateLimiter';
import { checkDatabaseHealth, type DbRetryFn, type HealthDb } from '../services/health.service';

export interface HealthRouterDeps {
  db: HealthDb;
  withDbRetry: DbRetryFn;
  cache?: TtlCache;
}

export function createHealthRouter({ db, withDbRetry, cache }: HealthRouterDeps): Router {
  const router = Router();
  const healthRateLimiter = createHealthRateLimiter();

  router.get('/', healthRateLimiter, async (_req, res) => {
    const ok = await checkDatabaseHealth({ db, withDbRetry, cache });
    res.setHeader('Cache-Control', 'no-store');
    if (ok) {
      res.status(200).json({ ok: true });
      return;
    }
    res.status(503).json({ ok: false });
  });

  return router;
}
