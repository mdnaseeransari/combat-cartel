import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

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

interface MockDbOptions {
  activeClassIds?: string[];
  trialCountForPhone?: number;
  enquiryCountForPhone?: number;
  throwOnDb?: boolean;
}

function createMockDb(options: MockDbOptions = {}) {
  const activeClassIds = new Set(options.activeClassIds ?? ['cls_mma']);
  const createdTrialBookings: Array<Record<string, unknown>> = [];
  const createdEnquiries: Array<Record<string, unknown>> = [];

  const noop = vi.fn(async () => ({} as never));
  const noopNull = vi.fn(async () => null);

  const db: AppDatabase = {
    siteSetting: {
      findFirst: vi.fn(async () => ({
        id: 'set_1',
        gymName: '[PLACEHOLDER] Combat Cartel',
        tagline: '[PLACEHOLDER] MMA Gym',
        heroTitle: '[PLACEHOLDER] Train Hard',
        heroSubtitle: '[PLACEHOLDER] Subtitle',
        aboutText: '[PLACEHOLDER] About',
        phone: '+91 00000 00000',
        whatsappNumber: '910000000000',
        email: 'placeholder@example.com',
        address: '[PLACEHOLDER] Address',
        mapEmbedUrl: null,
        instagramUrl: null,
        facebookUrl: null,
        youtubeUrl: null,
        openingHours: [{ day: 'Monday', open: '06:00', close: '21:30', isClosed: false }],
        stats: [{ label: '[PLACEHOLDER] Mats', value: '00' }],
        heroImageUrl: '/placeholders/hero.svg',
        heroImagePublicId: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      })),
      create: noop,
      update: noop,
    },
    highlight: {
      findMany: vi.fn(async (args) => {
        expect((args as { where?: unknown }).where).toEqual({ isActive: true });
        return [{ id: 'hl_1', title: '[PLACEHOLDER] Title', text: '[PLACEHOLDER] Text' }] as never;
      }),
      findUnique: noopNull,
      findFirst: noopNull,
      create: noop,
      update: noop,
      delete: noop,
    },
    achievement: {
      findMany: vi.fn(async (args) => {
        expect((args as { where?: unknown }).where).toEqual({ isActive: true });
        return [
          {
            id: 'ach_1',
            title: '[PLACEHOLDER] Regional Gold',
            description: '[PLACEHOLDER] 2024 finish',
            year: 2024,
          },
        ] as never;
      }),
      findUnique: noopNull,
      findFirst: noopNull,
      create: noop,
      update: noop,
      delete: noop,
    },
    testimonial: {
      findMany: vi.fn(async (args) => {
        expect((args as { where?: unknown }).where).toEqual({ isActive: true });
        return [
          {
            id: 'test_1',
            name: '[PLACEHOLDER] Rohan',
            detail: '[PLACEHOLDER] Member since 2024',
            quote: '[PLACEHOLDER] Focused coaching on fundamentals every morning.',
          },
        ] as never;
      }),
      findUnique: noopNull,
      findFirst: noopNull,
      create: noop,
      update: noop,
      delete: noop,
    },
    classType: {
      findMany: vi.fn(async (args) => {
        expect((args as { where?: unknown }).where).toEqual({ isActive: true });
        return [
          {
            id: 'cls_mma',
            name: '[PLACEHOLDER] MMA',
            slug: 'mma',
            description: '[PLACEHOLDER] Desc',
            imageUrl: '/placeholders/class.svg',
          },
        ] as never;
      }),
      findUnique: noopNull,
      findFirst: noopNull,
      create: noop,
      update: noop,
      delete: noop,
    },
    trainer: {
      findMany: vi.fn(async (args) => {
        expect((args as { where?: unknown }).where).toEqual({ isActive: true });
        return [
          {
            id: 'trn_1',
            name: '[PLACEHOLDER] Coach One',
            title: '[PLACEHOLDER] Head Coach',
            bio: '[PLACEHOLDER] Bio',
            specialties: ['MMA'],
            achievements: ['[PLACEHOLDER] State Champion'],
            photoUrl: '/placeholders/trainer.svg',
          },
        ] as never;
      }),
      findUnique: noopNull,
      findFirst: noopNull,
      create: noop,
      update: noop,
      delete: noop,
    },
    scheduleSlot: {
      findMany: vi.fn(async (args) => {
        expect((args as { where?: unknown }).where).toEqual({
          isActive: true,
          classType: { isActive: true },
        });
        return [
          {
            id: 'slot_1',
            dayOfWeek: 1,
            startTime: '06:30',
            endTime: '07:30',
            classType: { id: 'cls_mma', name: '[PLACEHOLDER] MMA', slug: 'mma' },
            trainer: { id: 'trn_1', name: '[PLACEHOLDER] Coach One', isActive: true },
          },
          {
            id: 'slot_2',
            dayOfWeek: 1,
            startTime: '18:30',
            endTime: '19:30',
            classType: { id: 'cls_mma', name: '[PLACEHOLDER] MMA', slug: 'mma' },
            trainer: { id: 'trn_inactive', name: '[PLACEHOLDER] Hidden Coach', isActive: false },
          },
        ] as never;
      }),
      findUnique: noopNull,
      count: vi.fn(async () => 0),
      create: noop,
      update: noop,
      delete: noop,
    },
    pricingPlan: {
      findMany: vi.fn(async (args) => {
        expect((args as { where?: unknown }).where).toEqual({ isActive: true });
        return [
          {
            id: 'plan_1',
            name: 'Unlimited Training',
            priceInr: 5000,
            periodLabel: 'per month',
            description: 'Unlimited training daily Monday to Saturday.',
            features: ['[PLACEHOLDER] Daily access'],
            isHighlighted: true,
          },
        ] as never;
      }),
      findUnique: noopNull,
      findFirst: noopNull,
      create: noop,
      update: noop,
      delete: noop,
    },
    galleryImage: {
      findMany: vi.fn(async (args) => {
        expect((args as { where?: unknown }).where).toEqual({ isActive: true });
        return [{ id: 'gal_1', url: '/placeholders/gallery-1.svg', caption: '[PLACEHOLDER] Mat' }] as never;
      }),
      findUnique: noopNull,
      findFirst: noopNull,
      create: noop,
      update: noop,
      delete: noop,
    },
    gearItem: {
      findMany: vi.fn(async (args) => {
        expect((args as { where?: unknown }).where).toEqual({ isActive: true });
        return [
          {
            id: 'gear_1',
            name: '[PLACEHOLDER] Gloves',
            description: '[PLACEHOLDER] Gloves desc',
            priceInr: 2500,
            imageUrl: '/placeholders/gear.svg',
            isAvailable: true,
          },
        ] as never;
      }),
      findUnique: noopNull,
      findFirst: noopNull,
      create: noop,
      update: noop,
      delete: noop,
    },
    trialBooking: {
      count: vi.fn(async () => 0),
      findMany: vi.fn(async () => []),
      findUnique: noopNull,
      update: noop,
      delete: noop,
      deleteMany: vi.fn(async () => ({ count: 0 })),
    },
    enquiry: {
      count: vi.fn(async () => 0),
      findMany: vi.fn(async () => []),
      findUnique: noopNull,
      update: noop,
      delete: noop,
      deleteMany: vi.fn(async () => ({ count: 0 })),
    },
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
    $transaction: vi.fn(async (fn) => {
      if (options.throwOnDb) {
        throw new ServiceUnavailableError('Database unavailable');
      }
      return fn({
        classType: {
          findFirst: async ({ where }) =>
            activeClassIds.has(where.id) ? { id: where.id } : null,
        },
        trialBooking: {
          count: async () => options.trialCountForPhone ?? 0,
          create: async ({ data }) => {
            createdTrialBookings.push(data);
            return { id: `tb_${createdTrialBookings.length}` };
          },
        },
        enquiry: {
          count: async () => options.enquiryCountForPhone ?? 0,
          create: async ({ data }) => {
            createdEnquiries.push(data);
            return { id: `enq_${createdEnquiries.length}` };
          },
        },
      });
    }),
  };

  return { db, createdTrialBookings, createdEnquiries };
}

function buildTestApp(options: MockDbOptions = {}, turnstileOk = true) {
  const mock = createMockDb(options);
  const turnstileVerifier = vi.fn(async () => turnstileOk);
  const publicCache = new TtlCache(60_000);
  const healthCache = new TtlCache(30_000);
  const withDbRetry = vi.fn(async <T>(op: () => Promise<T>) => op());

  const app = createApp({
    db: mock.db,
    withDbRetry,
    turnstileVerifier,
    imageUploader: stubUploader,
    publicCache,
    healthCache,
  });

  return { app, mock, turnstileVerifier, publicCache };
}

describe('Public GET endpoints', () => {
  it('returns only active mapped records with no internal fields and caches for 60s', async () => {
    const { app, mock, publicCache } = buildTestApp();

    const endpoints = [
      '/api/public/settings',
      '/api/public/highlights',
      '/api/public/achievements',
      '/api/public/testimonials',
      '/api/public/classes',
      '/api/public/trainers',
      '/api/public/schedule',
      '/api/public/pricing',
      '/api/public/gallery',
      '/api/public/gear',
    ];

    for (const ep of endpoints) {
      const res = await request(app).get(ep).set('Host', 'localhost:4000');
      expect(res.status).toBe(200);
      expect(res.headers['cache-control']).toBe('public, max-age=60');
      const serialized = JSON.stringify(res.body);
      expect(serialized).not.toContain('isActive');
      expect(serialized).not.toContain('createdAt');
      expect(serialized).not.toContain('updatedAt');
      expect(serialized).not.toContain('sortOrder');
      expect(serialized).not.toContain('PublicId');
    }

    const achievementsRes = await request(app)
      .get('/api/public/achievements')
      .set('Host', 'localhost:4000');
    expect(achievementsRes.body).toEqual({
      items: [
        {
          id: 'ach_1',
          title: '[PLACEHOLDER] Regional Gold',
          description: '[PLACEHOLDER] 2024 finish',
          year: 2024,
        },
      ],
    });

    const testimonialsRes = await request(app)
      .get('/api/public/testimonials')
      .set('Host', 'localhost:4000');
    expect(testimonialsRes.body).toEqual({
      items: [
        {
          id: 'test_1',
          name: '[PLACEHOLDER] Rohan',
          detail: '[PLACEHOLDER] Member since 2024',
          quote: '[PLACEHOLDER] Focused coaching on fundamentals every morning.',
        },
      ],
    });

    const trainersRes = await request(app).get('/api/public/trainers').set('Host', 'localhost:4000');
    expect(trainersRes.body.items[0].achievements).toEqual(['[PLACEHOLDER] State Champion']);

    const pricingRes = await request(app).get('/api/public/pricing').set('Host', 'localhost:4000');
    expect(pricingRes.body.items).toHaveLength(1);
    expect('priceInr' in pricingRes.body.items[0]).toBe(false);
    expect(JSON.stringify(pricingRes.body)).not.toContain('priceInr');

    const gearRes = await request(app).get('/api/public/gear').set('Host', 'localhost:4000');
    expect(gearRes.body.items).toHaveLength(1);
    expect('priceInr' in gearRes.body.items[0]).toBe(false);
    expect(JSON.stringify(gearRes.body)).not.toContain('priceInr');

    const scheduleRes = await request(app)
      .get('/api/public/schedule')
      .set('Host', 'localhost:4000');
    expect(scheduleRes.body.days).toHaveLength(1);
    expect(scheduleRes.body.days[0].dayName).toBe('Monday');
    expect(scheduleRes.body.days[0].slots[0].trainer).toEqual({
      id: 'trn_1',
      name: '[PLACEHOLDER] Coach One',
    });
    expect(scheduleRes.body.days[0].slots[1].trainer).toBeNull();
    expect(mock.db.scheduleSlot.findMany).toHaveBeenCalledTimes(1);

    publicCache.clear();
    await request(app).get('/api/public/schedule').set('Host', 'localhost:4000');
    expect(mock.db.scheduleSlot.findMany).toHaveBeenCalledTimes(2);
  });
});

describe('Public POST endpoints', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-28T10:00:00.000+05:30'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('normalizes valid Indian mobile, collapses whitespace, strips control chars, and returns 201', async () => {
    const { app, mock } = buildTestApp();

    const res = await request(app)
      .post('/api/public/trial-bookings')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .send({
        name: '  Aarav   Sharma  ',
        phone: '09876543210',
        email: 'Aarav@Example.COM',
        classTypeId: 'cls_mma',
        preferredDate: '2026-11-28',
        message: 'Hello\u0007 world\r\nLooking for trial',
        consent: true,
        turnstileToken: 'tok_ok',
        website: '',
      });

    expect(res.status).toBe(201);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.body).toEqual({
      ok: true,
      message: expect.any(String),
    });
    expect(mock.createdTrialBookings).toHaveLength(1);
    expect(mock.createdTrialBookings[0]).toMatchObject({
      name: 'Aarav Sharma',
      phone: '+919876543210',
      email: 'aarav@example.com',
      classTypeId: 'cls_mma',
      message: 'Hello world\nLooking for trial',
      consent: true,
    });
  });

  it('rejects unknown keys without echoing submitted values', async () => {
    const { app } = buildTestApp();
    const secretProbe = 'SENSITIVE_USER_INPUT_XYZ';

    const res = await request(app)
      .post('/api/public/enquiries')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .send({
        name: 'Test User',
        phone: '9876543210',
        message: 'Please tell me batch timings.',
        consent: true,
        turnstileToken: 'tok_ok',
        extraBadField: secretProbe,
      });

    expect(res.status).toBe(400);
    expect(JSON.stringify(res.body)).not.toContain(secretProbe);
  });

  it('rejects invalid phone and invalid email without echoing values', async () => {
    const { app } = buildTestApp();

    const res = await request(app)
      .post('/api/public/enquiries')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .send({
        name: 'Test User',
        phone: '5123456789',
        email: 'bad-email-value',
        message: 'Please tell me batch timings.',
        consent: true,
        turnstileToken: 'tok_ok',
      });

    expect(res.status).toBe(400);
    expect(res.body.fields).toHaveProperty('phone');
    expect(res.body.fields).toHaveProperty('email');
    expect(JSON.stringify(res.body)).not.toContain('5123456789');
    expect(JSON.stringify(res.body)).not.toContain('bad-email-value');
  });

  it('rejects past dates and dates more than 60 days ahead in Asia/Kolkata', async () => {
    const { app } = buildTestApp();

    const pastRes = await request(app)
      .post('/api/public/trial-bookings')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .send({
        name: 'Test User',
        phone: '9876543210',
        preferredDate: '2026-11-27',
        consent: true,
        turnstileToken: 'tok_ok',
      });
    expect(pastRes.status).toBe(400);
    expect(pastRes.body.fields).toHaveProperty('preferredDate');

    const tooFarRes = await request(app)
      .post('/api/public/trial-bookings')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .send({
        name: 'Test User',
        phone: '9876543210',
        preferredDate: '2027-01-28',
        consent: true,
        turnstileToken: 'tok_ok',
      });
    expect(tooFarRes.status).toBe(400);
    expect(tooFarRes.body.fields).toHaveProperty('preferredDate');

    const boundaryOkRes = await request(app)
      .post('/api/public/trial-bookings')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .send({
        name: 'Test User',
        phone: '9876543210',
        preferredDate: '2027-01-27',
        consent: true,
        turnstileToken: 'tok_ok',
      });
    expect(boundaryOkRes.status).toBe(201);
  });

  it('rejects consent=false', async () => {
    const { app } = buildTestApp();

    const res = await request(app)
      .post('/api/public/enquiries')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .send({
        name: 'Test User',
        phone: '9876543210',
        message: 'Need gym details please.',
        consent: false,
        turnstileToken: 'tok_ok',
      });

    expect(res.status).toBe(400);
    expect(res.body.fields).toHaveProperty('consent');
  });

  it('rejects wrong Content-Type with 415 and wrong Origin with 403', async () => {
    const { app } = buildTestApp();

    const badType = await request(app)
      .post('/api/public/enquiries')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('Content-Type', 'text/plain')
      .send('plain text body');
    expect(badType.status).toBe(415);

    const badOrigin = await request(app)
      .post('/api/public/enquiries')
      .set('Host', 'localhost:4000')
      .set('Origin', 'https://evil.example.com')
      .send({
        name: 'Test User',
        phone: '9876543210',
        message: 'Need gym details please.',
        consent: true,
        turnstileToken: 'tok_ok',
      });
    expect(badOrigin.status).toBe(403);
  });

  it('returns fake 201 success when honeypot is filled without saving or calling Turnstile', async () => {
    const { app, mock, turnstileVerifier } = buildTestApp();

    const res = await request(app)
      .post('/api/public/trial-bookings')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .send({
        name: 'Bot User',
        phone: '9876543210',
        consent: true,
        turnstileToken: 'tok_ok',
        website: 'https://spam.example.com',
      });

    expect(res.status).toBe(201);
    expect(res.body.ok).toBe(true);
    expect(turnstileVerifier).not.toHaveBeenCalled();
    expect(mock.db.$transaction).not.toHaveBeenCalled();
    expect(mock.createdTrialBookings).toHaveLength(0);
  });

  it('rejects failed Turnstile verification', async () => {
    const { app, mock } = buildTestApp({}, false);

    const res = await request(app)
      .post('/api/public/enquiries')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .send({
        name: 'Test User',
        phone: '9876543210',
        message: 'Need gym details please.',
        consent: true,
        turnstileToken: 'bad_token',
      });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Verification failed. Please try again.' });
    expect(mock.createdEnquiries).toHaveLength(0);
  });

  it('enforces per-phone 24h cap and returns 429', async () => {
    const { app } = buildTestApp({ trialCountForPhone: 3, enquiryCountForPhone: 3 });

    const trialRes = await request(app)
      .post('/api/public/trial-bookings')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .send({
        name: 'Test User',
        phone: '9876543210',
        consent: true,
        turnstileToken: 'tok_ok',
      });
    expect(trialRes.status).toBe(429);

    const enquiryRes = await request(app)
      .post('/api/public/enquiries')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .send({
        name: 'Test User',
        phone: '9876543210',
        message: 'Need gym details please.',
        consent: true,
        turnstileToken: 'tok_ok',
      });
    expect(enquiryRes.status).toBe(429);
  });

  it('rejects unknown or inactive classTypeId', async () => {
    const { app } = buildTestApp({ activeClassIds: ['cls_mma'] });

    const res = await request(app)
      .post('/api/public/trial-bookings')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .send({
        name: 'Test User',
        phone: '9876543210',
        classTypeId: 'cls_inactive_or_missing',
        consent: true,
        turnstileToken: 'tok_ok',
      });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Selected class is not available.' });
  });

  it('never leaks stack traces or submitted values on DB errors', async () => {
    const { app } = buildTestApp({ throwOnDb: true });
    const submittedName = 'SecretSubmitterName';

    const res = await request(app)
      .post('/api/public/enquiries')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .send({
        name: submittedName,
        phone: '9876543210',
        message: 'Need gym details please.',
        consent: true,
        turnstileToken: 'tok_ok',
      });

    expect(res.status).toBe(503);
    expect(res.body).toEqual({ error: 'Service temporarily unavailable' });
    expect(JSON.stringify(res.body)).not.toContain(submittedName);
    expect(JSON.stringify(res.body)).not.toContain('at ');
  });

  it('enforces per-IP rate limit of 5 requests per 15 minutes per form endpoint', async () => {
    const { app } = buildTestApp();

    for (let i = 0; i < 5; i += 1) {
      const okRes = await request(app)
        .post('/api/public/enquiries')
        .set('Host', 'localhost:4000')
        .set('Origin', 'http://localhost:5173')
        .send({
          name: 'Test User',
          phone: `987654321${i}`,
          message: 'Need gym details please.',
          consent: true,
          turnstileToken: 'tok_ok',
        });
      expect(okRes.status).toBe(201);
    }

    const blockedRes = await request(app)
      .post('/api/public/enquiries')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .send({
        name: 'Test User',
        phone: '9876543219',
        message: 'Need gym details please.',
        consent: true,
        turnstileToken: 'tok_ok',
      });
    expect(blockedRes.status).toBe(429);
  });
});
