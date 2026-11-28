import type { TtlCache } from '../lib/cache';
import { healthCheckCache } from '../lib/cache';
import { HEALTH_CACHE_TTL_MS } from '../lib/limits';

export type DbRetryFn = <T>(operation: () => Promise<T>) => Promise<T>;

export interface HealthDb {
  siteSetting: {
    findFirst: (args: { select: { id: true } }) => Promise<{ id: string } | null>;
  };
}

export interface HealthServiceDeps {
  db: HealthDb;
  withDbRetry: DbRetryFn;
  cache?: TtlCache;
}

const HEALTH_CACHE_KEY = 'health:db';

export async function checkDatabaseHealth({
  db,
  withDbRetry,
  cache = healthCheckCache,
}: HealthServiceDeps): Promise<boolean> {
  const cached = cache.get<boolean>(HEALTH_CACHE_KEY);
  if (cached !== undefined) {
    return cached;
  }

  try {
    await withDbRetry(() => db.siteSetting.findFirst({ select: { id: true } }));
    cache.set(HEALTH_CACHE_KEY, true, HEALTH_CACHE_TTL_MS);
    return true;
  } catch {
    cache.set(HEALTH_CACHE_KEY, false, HEALTH_CACHE_TTL_MS);
    return false;
  }
}
