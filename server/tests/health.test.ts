import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  process.env['NODE_ENV'] = 'test';
  process.env['PORT'] = '4000';
  process.env['DATABASE_URL'] = 'postgresql://test:test@localhost:5432/test_db';
  process.env['CLIENT_ORIGIN'] = 'http://localhost:5173';
  process.env['ALLOWED_HOSTS'] = '127.0.0.1,localhost:4000';
  process.env['TRUST_PROXY_HOPS'] = '0';
  process.env['HASH_PEPPER'] = 'test-only-fake-hash-pepper-0000000000000000';
});

import { createApp, type AppDatabase } from '../src/app';
import { TtlCache } from '../src/lib/cache';
import { ServiceUnavailableError } from '../src/lib/db';

function createStubDb(findFirstImpl: () => Promise<{ id: string } | null>): AppDatabase {
  return {
    siteSetting: {
      findFirst: findFirstImpl as AppDatabase['siteSetting']['findFirst'],
    },
    highlight: { findMany: vi.fn(async () => []) },
    classType: { findMany: vi.fn(async () => []) },
    trainer: { findMany: vi.fn(async () => []) },
    scheduleSlot: { findMany: vi.fn(async () => []) },
    pricingPlan: { findMany: vi.fn(async () => []) },
    galleryImage: { findMany: vi.fn(async () => []) },
    gearItem: { findMany: vi.fn(async () => []) },
    adminUser: {
      findUnique: vi.fn(async () => null),
      update: vi.fn(async () => ({ id: 'adm_1' })),
    },
    adminSession: {
      findUnique: vi.fn(async () => null),
      create: vi.fn(async () => ({ id: 'sess_1' })),
      updateMany: vi.fn(async () => ({ count: 0 })),
      deleteMany: vi.fn(async () => ({ count: 0 })),
    },
    loginThrottle: {
      findMany: vi.fn(async () => []),
      upsert: vi.fn(async () => ({ id: 'thr_1' })),
      deleteMany: vi.fn(async () => ({ count: 0 })),
    },
    $transaction: vi.fn(async () => undefined) as unknown as AppDatabase['$transaction'],
  };
}

describe('GET /api/health', () => {
  beforeEach(() => {
    vi.useRealTimers();
  });

  it('returns 200 { ok: true } and caches the healthy result for ~30s', async () => {
    const findFirst = vi.fn(async () => ({ id: 'setting-1' }));
    const withDbRetry = vi.fn(async <T>(op: () => Promise<T>) => op());
    const healthCache = new TtlCache(30_000);

    const app = createApp({
      db: createStubDb(findFirst),
      withDbRetry,
      turnstileVerifier: vi.fn(async () => true),
      healthCache,
    });

    const first = await request(app).get('/api/health').set('Host', 'localhost:4000');
    expect(first.status).toBe(200);
    expect(first.body).toEqual({ ok: true });
    expect(first.headers['cache-control']).toBe('no-store');

    const second = await request(app).get('/api/health').set('Host', 'localhost:4000');
    expect(second.status).toBe(200);
    expect(second.body).toEqual({ ok: true });
    expect(findFirst).toHaveBeenCalledTimes(1);
    expect(withDbRetry).toHaveBeenCalledTimes(1);
  });

  it('returns 503 { ok: false } when DB check fails and caches without leaking stack traces', async () => {
    const findFirst = vi.fn(async () => {
      throw new ServiceUnavailableError('Database down');
    });
    const withDbRetry = vi.fn(async <T>(op: () => Promise<T>) => op());
    const healthCache = new TtlCache(30_000);

    const app = createApp({
      db: createStubDb(findFirst),
      withDbRetry,
      turnstileVerifier: vi.fn(async () => true),
      healthCache,
    });

    const first = await request(app).get('/api/health').set('Host', 'localhost:4000');
    expect(first.status).toBe(503);
    expect(first.body).toEqual({ ok: false });
    expect(JSON.stringify(first.body)).not.toContain('Error');
    expect(JSON.stringify(first.body)).not.toContain('at ');

    const second = await request(app).get('/api/health').set('Host', 'localhost:4000');
    expect(second.status).toBe(503);
    expect(findFirst).toHaveBeenCalledTimes(1);
  });
});
