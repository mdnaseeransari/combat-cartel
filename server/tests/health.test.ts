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
  process.env['CLOUDINARY_FOLDER'] = 'combat-cartel-test';
});

import { createApp, type AppDatabase } from '../src/app';
import { TtlCache } from '../src/lib/cache';
import type { ImageUploader } from '../src/lib/cloudinary';
import { ServiceUnavailableError } from '../src/lib/db';

const stubUploader: ImageUploader = {
  uploadImage: vi.fn(async () => ({
    url: 'https://res.cloudinary.com/test-cloud/image/upload/v1/combat-cartel-test/abc.jpg',
    publicId: 'combat-cartel-test/abc',
  })),
  deleteImage: vi.fn(async () => undefined),
};

function createStubDb(findFirstImpl: () => Promise<{ id: string } | null>): AppDatabase {
  const emptyFindUnique = vi.fn(async () => null);
  const emptyFindMany = vi.fn(async () => []);
  const emptyFindFirst = vi.fn(async () => null);
  const emptyCreate = vi.fn(async () => ({} as never));
  const emptyUpdate = vi.fn(async () => ({} as never));
  const emptyDelete = vi.fn(async () => ({} as never));

  return {
    siteSetting: {
      findFirst: findFirstImpl as AppDatabase['siteSetting']['findFirst'],
      create: emptyCreate,
      update: emptyUpdate,
    },
    highlight: {
      findMany: emptyFindMany,
      findUnique: emptyFindUnique,
      findFirst: emptyFindFirst,
      create: emptyCreate,
      update: emptyUpdate,
      delete: emptyDelete,
    },
    achievement: {
      findMany: emptyFindMany,
      findUnique: emptyFindUnique,
      findFirst: emptyFindFirst,
      create: emptyCreate,
      update: emptyUpdate,
      delete: emptyDelete,
    },
    testimonial: {
      findMany: emptyFindMany,
      findUnique: emptyFindUnique,
      findFirst: emptyFindFirst,
      create: emptyCreate,
      update: emptyUpdate,
      delete: emptyDelete,
    },
    classType: {
      findMany: emptyFindMany,
      findUnique: emptyFindUnique,
      findFirst: emptyFindFirst,
      create: emptyCreate,
      update: emptyUpdate,
      delete: emptyDelete,
    },
    trainer: {
      findMany: emptyFindMany,
      findUnique: emptyFindUnique,
      findFirst: emptyFindFirst,
      create: emptyCreate,
      update: emptyUpdate,
      delete: emptyDelete,
    },
    scheduleSlot: {
      findMany: emptyFindMany,
      findUnique: emptyFindUnique,
      count: vi.fn(async () => 0),
      create: emptyCreate,
      update: emptyUpdate,
      delete: emptyDelete,
    },
    pricingPlan: {
      findMany: emptyFindMany,
      findUnique: emptyFindUnique,
      findFirst: emptyFindFirst,
      create: emptyCreate,
      update: emptyUpdate,
      delete: emptyDelete,
    },
    galleryImage: {
      findMany: emptyFindMany,
      findUnique: emptyFindUnique,
      findFirst: emptyFindFirst,
      create: emptyCreate,
      update: emptyUpdate,
      delete: emptyDelete,
    },
    gearItem: {
      findMany: emptyFindMany,
      findUnique: emptyFindUnique,
      findFirst: emptyFindFirst,
      create: emptyCreate,
      update: emptyUpdate,
      delete: emptyDelete,
    },
    trialBooking: {
      count: vi.fn(async () => 0),
      findMany: emptyFindMany,
      findUnique: emptyFindUnique,
      update: emptyUpdate,
      delete: emptyDelete,
      deleteMany: vi.fn(async () => ({ count: 0 })),
    },
    enquiry: {
      count: vi.fn(async () => 0),
      findMany: emptyFindMany,
      findUnique: emptyFindUnique,
      update: emptyUpdate,
      delete: emptyDelete,
      deleteMany: vi.fn(async () => ({ count: 0 })),
    },
    adminUser: {
      findUnique: emptyFindUnique,
      update: vi.fn(async () => ({ id: 'adm_1' })),
    },
    adminSession: {
      findUnique: emptyFindUnique,
      create: vi.fn(async () => ({ id: 'sess_1' })),
      updateMany: vi.fn(async () => ({ count: 0 })),
      deleteMany: vi.fn(async () => ({ count: 0 })),
    },
    loginThrottle: {
      findMany: emptyFindMany,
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
      imageUploader: stubUploader,
      healthCache,
    });

    const first = await request(app).get('/api/health').set('Host', 'localhost:4000');
    expect(first.status).toBe(200);
    expect(first.body).toEqual({ ok: true });
    expect(first.headers['cache-control']).toBe('no-store');
    expect(first.headers['content-security-policy']).toContain("default-src 'none'");
    expect(first.headers['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(first.headers['permissions-policy']).toContain('camera=()');
    expect(first.headers['x-frame-options']).toBe('DENY');
    expect(first.headers['x-content-type-options']).toBe('nosniff');
    expect(first.headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(first.headers['strict-transport-security']).toBe('max-age=31536000');
    expect(first.headers['strict-transport-security']).not.toContain('includeSubDomains');
    expect(first.headers['strict-transport-security']).not.toContain('preload');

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
      imageUploader: stubUploader,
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
