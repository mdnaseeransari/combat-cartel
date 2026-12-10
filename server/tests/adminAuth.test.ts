import { Writable } from 'node:stream';
import bcrypt from 'bcryptjs';
import pino from 'pino';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const TEST_HASH_PEPPER = 'test-only-fake-hash-pepper-0000000000000000';

vi.hoisted(() => {
  process.env['NODE_ENV'] = 'test';
  process.env['PORT'] = '4000';
  process.env['DATABASE_URL'] = 'postgresql://test:test@localhost:5432/test_db';
  process.env['CLIENT_ORIGIN'] = 'http://localhost:5173';
  process.env['ALLOWED_HOSTS'] = '127.0.0.1,localhost:4000';
  process.env['TRUST_PROXY_HOPS'] = '1';
  process.env['HASH_PEPPER'] = 'test-only-fake-hash-pepper-0000000000000000';
  process.env['CLOUDINARY_FOLDER'] = 'combat-cartel-test';
});

import { createApp, type AppDatabase } from '../src/app';
import { hashSessionToken } from '../src/lib/authCrypto';
import type { ImageUploader } from '../src/lib/cloudinary';
import { COMMON_WEAK_PASSWORDS } from '../src/lib/commonPasswords';
import { validatePasswordStrength } from '../src/lib/passwordPolicy';
import { DUMMY_BCRYPT_HASH } from '../src/services/adminAuth.service';

const stubUploader: ImageUploader = {
  uploadImage: vi.fn(async () => ({
    url: 'https://res.cloudinary.com/test-cloud/image/upload/v1/combat-cartel-test/abc.jpg',
    publicId: 'combat-cartel-test/abc',
  })),
  deleteImage: vi.fn(async () => undefined),
};

interface InMemorySession {
  id: string;
  adminId: string;
  tokenHash: string;
  createdAt: Date;
  lastSeenAt: Date;
  expiresAt: Date;
  userAgent: string | null;
}

interface InMemoryThrottle {
  id: string;
  scope: 'ACCOUNT' | 'IP';
  keyHash: string;
  failures: number;
  lockedUntil: Date | null;
  lastFailureAt: Date;
}

function createInMemoryAuthDb(initialEmail = 'owner@combatcartel.test', initialPassword = 'Correct-Test-Passphrase-99!') {
  let admin = {
    id: 'adm_1',
    email: initialEmail,
    passwordHash: bcrypt.hashSync(initialPassword, 4),
    passwordChangedAt: new Date(),
  };

  let sessionSeq = 0;
  let throttleSeq = 0;
  const sessions = new Map<string, InMemorySession>();
  const throttles = new Map<string, InMemoryThrottle>();

  const makeThrottleKey = (scope: 'ACCOUNT' | 'IP', keyHash: string) => `${scope}:${keyHash}`;

  const matchesOrFilter = (
    row: InMemoryThrottle,
    orList: Array<{ scope: 'ACCOUNT' | 'IP'; keyHash: string }>,
  ) => orList.some((c) => c.scope === row.scope && c.keyHash === row.keyHash);

  const noop = vi.fn(async () => ({} as never));
  const noopNull = vi.fn(async () => null);
  const noopMany = vi.fn(async () => []);

  const db: AppDatabase = {
    siteSetting: { findFirst: noopNull, create: noop, update: noop },
    highlight: { findMany: noopMany, findUnique: noopNull, findFirst: noopNull, create: noop, update: noop, delete: noop },
    achievement: { findMany: noopMany, findUnique: noopNull, findFirst: noopNull, create: noop, update: noop, delete: noop },
    testimonial: { findMany: noopMany, findUnique: noopNull, findFirst: noopNull, create: noop, update: noop, delete: noop },
    classType: { findMany: noopMany, findUnique: noopNull, findFirst: noopNull, create: noop, update: noop, delete: noop },
    trainer: { findMany: noopMany, findUnique: noopNull, findFirst: noopNull, create: noop, update: noop, delete: noop },
    scheduleSlot: { findMany: noopMany, findUnique: noopNull, count: vi.fn(async () => 0), create: noop, update: noop, delete: noop },
    pricingPlan: { findMany: noopMany, findUnique: noopNull, findFirst: noopNull, create: noop, update: noop, delete: noop },
    galleryImage: { findMany: noopMany, findUnique: noopNull, findFirst: noopNull, create: noop, update: noop, delete: noop },
    gearItem: { findMany: noopMany, findUnique: noopNull, findFirst: noopNull, create: noop, update: noop, delete: noop },
    trialBooking: { count: vi.fn(async () => 0), findMany: noopMany, findUnique: noopNull, update: noop, delete: noop, deleteMany: vi.fn(async () => ({ count: 0 })) },
    enquiry: { count: vi.fn(async () => 0), findMany: noopMany, findUnique: noopNull, update: noop, delete: noop, deleteMany: vi.fn(async () => ({ count: 0 })) },
    adminUser: {
      findUnique: vi.fn(async ({ where }) => {
        if ('email' in where && where.email === admin.email) {
          return { id: admin.id, email: admin.email, passwordHash: admin.passwordHash };
        }
        if ('id' in where && where.id === admin.id) {
          return { id: admin.id, email: admin.email, passwordHash: admin.passwordHash };
        }
        return null;
      }),
      update: vi.fn(async ({ where, data }) => {
        if (where.id === admin.id) {
          admin = {
            ...admin,
            passwordHash: data.passwordHash,
            passwordChangedAt: data.passwordChangedAt,
          };
        }
        return { id: admin.id };
      }),
    },
    adminSession: {
      findUnique: vi.fn(async ({ where }) => {
        for (const sess of sessions.values()) {
          if (sess.tokenHash === where.tokenHash) {
            return {
              id: sess.id,
              adminId: sess.adminId,
              expiresAt: sess.expiresAt,
              lastSeenAt: sess.lastSeenAt,
              admin: { id: admin.id, email: admin.email },
            };
          }
        }
        return null;
      }),
      create: vi.fn(async ({ data }) => {
        sessionSeq += 1;
        const id = `sess_${sessionSeq}`;
        sessions.set(id, {
          id,
          adminId: data.adminId,
          tokenHash: data.tokenHash,
          createdAt: new Date(),
          lastSeenAt: data.lastSeenAt,
          expiresAt: data.expiresAt,
          userAgent: data.userAgent,
        });
        return { id };
      }),
      updateMany: vi.fn(async ({ where, data }) => {
        const id = where['id'];
        if (typeof id === 'string') {
          const sess = sessions.get(id);
          if (sess) {
            sess.lastSeenAt = data.lastSeenAt;
            return { count: 1 };
          }
        }
        return { count: 0 };
      }),
      deleteMany: vi.fn(async ({ where }) => {
        let count = 0;
        for (const [id, sess] of sessions.entries()) {
          let match = false;
          if (typeof where['id'] === 'string' && sess.id === where['id']) {
            match = true;
          } else if (typeof where['tokenHash'] === 'string' && sess.tokenHash === where['tokenHash']) {
            match = true;
          } else if (typeof where['adminId'] === 'string' && sess.adminId === where['adminId']) {
            match = true;
          } else if (Array.isArray(where['OR'])) {
            for (const cond of where['OR'] as Array<Record<string, { lte?: Date }>>) {
              if (cond['expiresAt']?.lte && sess.expiresAt <= cond['expiresAt'].lte) {
                match = true;
              }
              if (cond['lastSeenAt']?.lte && sess.lastSeenAt <= cond['lastSeenAt'].lte) {
                match = true;
              }
            }
          }
          if (match) {
            sessions.delete(id);
            count += 1;
          }
        }
        return { count };
      }),
    },
    loginThrottle: {
      findMany: vi.fn(async ({ where }) => {
        const results: InMemoryThrottle[] = [];
        for (const row of throttles.values()) {
          if (matchesOrFilter(row, where.OR)) {
            results.push({ ...row });
          }
        }
        return results;
      }),
      upsert: vi.fn(async ({ where, create, update }) => {
        const mapKey = makeThrottleKey(where.scope_keyHash.scope, where.scope_keyHash.keyHash);
        const existing = throttles.get(mapKey);
        if (existing) {
          existing.failures = update.failures;
          existing.lockedUntil = update.lockedUntil;
          existing.lastFailureAt = update.lastFailureAt;
          return { id: existing.id };
        }
        throttleSeq += 1;
        const id = `thr_${throttleSeq}`;
        throttles.set(mapKey, {
          id,
          scope: create.scope,
          keyHash: create.keyHash,
          failures: create.failures,
          lockedUntil: create.lockedUntil,
          lastFailureAt: create.lastFailureAt,
        });
        return { id };
      }),
      deleteMany: vi.fn(async ({ where }) => {
        let count = 0;
        for (const [key, row] of throttles.entries()) {
          if (
            typeof where['scope'] === 'string' &&
            typeof where['keyHash'] === 'string' &&
            row.scope === where['scope'] &&
            row.keyHash === where['keyHash']
          ) {
            throttles.delete(key);
            count += 1;
          } else if (where['lastFailureAt'] && typeof where['lastFailureAt'] === 'object') {
            const lt = (where['lastFailureAt'] as { lt?: Date }).lt;
            if (lt && row.lastFailureAt < lt) {
              throttles.delete(key);
              count += 1;
            }
          }
        }
        return { count };
      }),
    },
    $transaction: vi.fn(async (fn) => fn(db as never)) as AppDatabase['$transaction'],
  };

  return {
    db,
    sessions,
    throttles,
    getAdmin: () => admin,
  };
}

function createCapturingLogger() {
  const lines: string[] = [];
  const stream = new Writable({
    write(chunk, _encoding, callback) {
      lines.push(chunk.toString('utf8'));
      callback();
    },
  });
  return {
    logger: pino({ level: 'info' }, stream),
    getLogsText: () => lines.join(''),
  };
}

function buildTestAdminApp(options: {
  nodeEnv?: 'development' | 'test' | 'production';
  initialEmail?: string;
  initialPassword?: string;
  idleMinutes?: number;
  absoluteHours?: number;
} = {}) {
  const store = createInMemoryAuthDb(options.initialEmail, options.initialPassword);
  const logCapture = createCapturingLogger();
  const bcryptCompare = vi.fn(bcrypt.compare);
  const bcryptHash = vi.fn((plain: string) => bcrypt.hash(plain, 4));
  const withDbRetry = vi.fn(async <T>(op: () => Promise<T>) => op());

  const app = createApp({
    db: store.db,
    withDbRetry,
    turnstileVerifier: vi.fn(async () => true),
    imageUploader: stubUploader,
    logger: logCapture.logger,
    nodeEnv: options.nodeEnv ?? 'development',
    hashPepper: TEST_HASH_PEPPER,
    idleMinutes: options.idleMinutes ?? 60,
    absoluteHours: options.absoluteHours ?? 8,
    bcryptCompare,
    bcryptHash,
  });

  return { app, store, logCapture, bcryptCompare, bcryptHash };
}

function extractCookieHeader(setCookieHeader: string | string[] | undefined): string {
  const arr = Array.isArray(setCookieHeader) ? setCookieHeader : setCookieHeader ? [setCookieHeader] : [];
  const first = arr[0] ?? '';
  return first.split(';')[0] ?? '';
}

describe('Admin authentication & session security', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-29T04:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('sets session cookie with correct attributes in development and __Host- + Secure in production', async () => {
    const dev = buildTestAdminApp({ nodeEnv: 'development' });
    const devRes = await request(dev.app)
      .post('/api/admin/login')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .send({ email: 'Owner@CombatCartel.Test', password: 'Correct-Test-Passphrase-99!' });

    expect(devRes.status).toBe(200);
    expect(devRes.body).toEqual({ ok: true });
    expect(devRes.headers['cache-control']).toBe('no-store');
    expect(devRes.headers['x-robots-tag']).toBe('noindex, nofollow');

    const devCookie = devRes.headers['set-cookie']?.[0] ?? '';
    expect(devCookie).toMatch(/^cc_admin=/);
    expect(devCookie).toContain('HttpOnly');
    expect(devCookie).toContain('SameSite=Lax');
    expect(devCookie).toContain('Path=/');
    expect(devCookie).not.toContain('Secure');
    expect(devCookie).not.toContain('Domain=');
    expect(devCookie).not.toContain('Max-Age=');
    expect(devCookie).not.toContain('Expires=');

    const rawToken = decodeURIComponent(devCookie.split(';')[0]?.split('=')[1] ?? '');
    expect(rawToken.length).toBeGreaterThan(20);
    const storedSessions = Array.from(dev.store.sessions.values());
    expect(storedSessions).toHaveLength(1);
    expect(storedSessions[0]?.tokenHash).toBe(hashSessionToken(rawToken));
    expect(storedSessions[0]?.tokenHash).not.toBe(rawToken);

    const prod = buildTestAdminApp({ nodeEnv: 'production' });
    const prodRes = await request(prod.app)
      .post('/api/admin/login')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .send({ email: 'owner@combatcartel.test', password: 'Correct-Test-Passphrase-99!' });

    expect(prodRes.status).toBe(200);
    const prodCookie = prodRes.headers['set-cookie']?.[0] ?? '';
    expect(prodCookie).toMatch(/^__Host-cc_admin=/);
    expect(prodCookie).toContain('HttpOnly');
    expect(prodCookie).toContain('SameSite=Lax');
    expect(prodCookie).toContain('Path=/');
    expect(prodCookie).toContain('Secure');
    expect(prodCookie).not.toContain('Domain=');
  });

  it('returns identical 401 responses and runs dummy bcrypt comparison for unknown emails', async () => {
    const { app, bcryptCompare } = buildTestAdminApp();

    const wrongPassRes = await request(app)
      .post('/api/admin/login')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .send({ email: 'owner@combatcartel.test', password: 'wrong-password-12345' });

    const unknownEmailRes = await request(app)
      .post('/api/admin/login')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .send({ email: 'nobody@combatcartel.test', password: 'wrong-password-12345' });

    expect(wrongPassRes.status).toBe(401);
    expect(unknownEmailRes.status).toBe(401);
    expect(unknownEmailRes.body).toEqual(wrongPassRes.body);
    expect(unknownEmailRes.body).toEqual({ error: 'Invalid email or password' });
    expect(bcryptCompare).toHaveBeenCalledWith('wrong-password-12345', DUMMY_BCRYPT_HASH);
  });

  it('locks pair after 5 failures with 429 + Retry-After and does not lock a different IP', async () => {
    const { app } = buildTestAdminApp();

    for (let i = 0; i < 5; i += 1) {
      const failRes = await request(app)
        .post('/api/admin/login')
        .set('Host', 'localhost:4000')
        .set('Origin', 'http://localhost:5173')
        .set('X-Requested-With', 'cc-admin')
        .set('X-Forwarded-For', '198.51.100.10')
        .send({ email: 'owner@combatcartel.test', password: 'wrong-password-12345' });
      expect(failRes.status).toBe(401);
    }

    const lockedRes = await request(app)
      .post('/api/admin/login')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('X-Forwarded-For', '198.51.100.10')
      .send({ email: 'owner@combatcartel.test', password: 'Correct-Test-Passphrase-99!' });

    expect(lockedRes.status).toBe(429);
    expect(lockedRes.body).toEqual({ error: 'Too many attempts. Try again later.' });
    expect(Number(lockedRes.headers['retry-after'])).toBeGreaterThan(0);

    // Different IP is NOT locked for the same email
    const otherIpRes = await request(app)
      .post('/api/admin/login')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('X-Forwarded-For', '203.0.113.77')
      .send({ email: 'owner@combatcartel.test', password: 'Correct-Test-Passphrase-99!' });

    expect(otherIpRes.status).toBe(200);
  });

  it('rejects CSRF when X-Requested-With or Origin is missing or wrong', async () => {
    const { app } = buildTestAdminApp();
    const payload = { email: 'owner@combatcartel.test', password: 'Correct-Test-Passphrase-99!' };

    const missingHeader = await request(app)
      .post('/api/admin/login')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .send(payload);
    expect(missingHeader.status).toBe(403);
    expect(missingHeader.headers['cache-control']).toBe('no-store');
    expect(missingHeader.headers['x-robots-tag']).toBe('noindex, nofollow');

    const wrongHeader = await request(app)
      .post('/api/admin/login')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'other-value')
      .send(payload);
    expect(wrongHeader.status).toBe(403);

    const missingOrigin = await request(app)
      .post('/api/admin/login')
      .set('Host', 'localhost:4000')
      .set('X-Requested-With', 'cc-admin')
      .send(payload);
    expect(missingOrigin.status).toBe(403);

    const wrongOrigin = await request(app)
      .post('/api/admin/login')
      .set('Host', 'localhost:4000')
      .set('Origin', 'https://attacker.example.com')
      .set('X-Requested-With', 'cc-admin')
      .send(payload);
    expect(wrongOrigin.status).toBe(403);
  });

  it('returns generic 401 for unauthenticated requests (including unknown admin paths) and expired sessions', async () => {
    const { app } = buildTestAdminApp({ idleMinutes: 60, absoluteHours: 8 });

    const noCookieMe = await request(app).get('/api/admin/me').set('Host', 'localhost:4000');
    expect(noCookieMe.status).toBe(401);
    expect(noCookieMe.headers['cache-control']).toBe('no-store');
    expect(noCookieMe.headers['x-robots-tag']).toBe('noindex, nofollow');

    // Non-existent admin route must also return generic 401 (no route enumeration)
    const noCookieUnknown = await request(app)
      .get('/api/admin/non-existent-route')
      .set('Host', 'localhost:4000');
    expect(noCookieUnknown.status).toBe(401);
    expect(noCookieUnknown.body).toEqual(noCookieMe.body);

    const tampered = await request(app)
      .get('/api/admin/me')
      .set('Host', 'localhost:4000')
      .set('Cookie', 'cc_admin=tampered-invalid-token');
    expect(tampered.status).toBe(401);
    expect(tampered.headers['set-cookie']?.[0]).toContain('cc_admin=;');

    // Login to get a real session
    const loginRes = await request(app)
      .post('/api/admin/login')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .send({ email: 'owner@combatcartel.test', password: 'Correct-Test-Passphrase-99!' });
    const cookie = extractCookieHeader(loginRes.headers['set-cookie']);

    const meOk = await request(app)
      .get('/api/admin/me')
      .set('Host', 'localhost:4000')
      .set('Cookie', cookie);
    expect(meOk.status).toBe(200);
    expect(meOk.body).toEqual({ email: 'owner@combatcartel.test' });

    // Idle expiration after 61 minutes
    vi.setSystemTime(new Date('2026-11-29T05:01:00.000Z'));
    const idleExpired = await request(app)
      .get('/api/admin/me')
      .set('Host', 'localhost:4000')
      .set('Cookie', cookie);
    expect(idleExpired.status).toBe(401);

    // Login again and test absolute expiration after 8 hours (touching every 30 min to keep idle fresh)
    const login2 = await request(app)
      .post('/api/admin/login')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .send({ email: 'owner@combatcartel.test', password: 'Correct-Test-Passphrase-99!' });
    const cookie2 = extractCookieHeader(login2.headers['set-cookie']);

    const login2Start = new Date('2026-11-29T05:01:00.000Z').getTime();
    for (let step = 1; step <= 15; step += 1) {
      vi.setSystemTime(new Date(login2Start + step * 30 * 60 * 1000));
      const keepAlive = await request(app)
        .get('/api/admin/me')
        .set('Host', 'localhost:4000')
        .set('Cookie', cookie2);
      expect(keepAlive.status).toBe(200);
    }

    vi.setSystemTime(new Date(login2Start + 8 * 60 * 60 * 1000 + 1000));
    const absExpired = await request(app)
      .get('/api/admin/me')
      .set('Host', 'localhost:4000')
      .set('Cookie', cookie2);
    expect(absExpired.status).toBe(401);
  });

  it('regenerates session on login and invalidates session on logout', async () => {
    const { app, store } = buildTestAdminApp();

    const firstLogin = await request(app)
      .post('/api/admin/login')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .send({ email: 'owner@combatcartel.test', password: 'Correct-Test-Passphrase-99!' });
    const firstCookie = extractCookieHeader(firstLogin.headers['set-cookie']);

    // Logging in again with existing cookie regenerates the session
    const secondLogin = await request(app)
      .post('/api/admin/login')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', firstCookie)
      .send({ email: 'owner@combatcartel.test', password: 'Correct-Test-Passphrase-99!' });
    const secondCookie = extractCookieHeader(secondLogin.headers['set-cookie']);

    expect(secondCookie).not.toBe(firstCookie);
    expect(store.sessions.size).toBe(1);

    const oldSessionCheck = await request(app)
      .get('/api/admin/me')
      .set('Host', 'localhost:4000')
      .set('Cookie', firstCookie);
    expect(oldSessionCheck.status).toBe(401);

    const logoutRes = await request(app)
      .post('/api/admin/logout')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', secondCookie);

    expect(logoutRes.status).toBe(200);
    expect(logoutRes.body).toEqual({ ok: true });
    expect(logoutRes.headers['set-cookie']?.[0]).toContain('cc_admin=;');
    expect(store.sessions.size).toBe(0);

    const afterLogoutMe = await request(app)
      .get('/api/admin/me')
      .set('Host', 'localhost:4000')
      .set('Cookie', secondCookie);
    expect(afterLogoutMe.status).toBe(401);
  });

  it('enforces change-password rules, invalidates other sessions, and never leaks secrets in responses or logs', async () => {
    const rawEmail = 'owner@combatcartel.test';
    const initialPass = 'Correct-Test-Passphrase-99!';
    const newPass = 'Brand-New-Strong-Passphrase-42!';
    const clientIp = '203.0.113.42';

    const { app, store, logCapture } = buildTestAdminApp({
      initialEmail: rawEmail,
      initialPassword: initialPass,
    });

    // Two separate sessions (device 1 and device 2)
    const dev1Login = await request(app)
      .post('/api/admin/login')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('X-Forwarded-For', clientIp)
      .send({ email: rawEmail, password: initialPass });
    const dev1Cookie = extractCookieHeader(dev1Login.headers['set-cookie']);

    const dev2Login = await request(app)
      .post('/api/admin/login')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('X-Forwarded-For', clientIp)
      .send({ email: rawEmail, password: initialPass });
    const dev2Cookie = extractCookieHeader(dev2Login.headers['set-cookie']);
    expect(store.sessions.size).toBe(2);

    // Wrong current password rejected
    const wrongCurr = await request(app)
      .post('/api/admin/change-password')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', dev1Cookie)
      .send({ currentPassword: 'Wrong-Current-Pass-123!', newPassword: newPass });
    expect(wrongCurr.status).toBe(401);

    // Weak password rejected
    const weakNew = await request(app)
      .post('/api/admin/change-password')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', dev1Cookie)
      .send({ currentPassword: initialPass, newPassword: 'short' });
    expect(weakNew.status).toBe(400);

    // Common password rejected
    const commonNew = await request(app)
      .post('/api/admin/change-password')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', dev1Cookie)
      .send({ currentPassword: initialPass, newPassword: 'password1234' });
    expect(commonNew.status).toBe(400);

    // Valid password change
    const changedRes = await request(app)
      .post('/api/admin/change-password')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('X-Forwarded-For', clientIp)
      .set('Cookie', dev1Cookie)
      .send({ currentPassword: initialPass, newPassword: newPass });

    expect(changedRes.status).toBe(200);
    expect(changedRes.body).toEqual({ ok: true });
    const freshCookie = extractCookieHeader(changedRes.headers['set-cookie']);
    expect(freshCookie).not.toBe(dev1Cookie);

    // Other device session & old cookie must now fail with 401
    const dev2After = await request(app)
      .get('/api/admin/me')
      .set('Host', 'localhost:4000')
      .set('Cookie', dev2Cookie);
    expect(dev2After.status).toBe(401);

    // Fresh session on current device works
    const freshMe = await request(app)
      .get('/api/admin/me')
      .set('Host', 'localhost:4000')
      .set('Cookie', freshCookie);
    expect(freshMe.status).toBe(200);

    // Logout to also emit logout event
    await request(app)
      .post('/api/admin/logout')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('X-Forwarded-For', clientIp)
      .set('Cookie', freshCookie);

    // Verify logs never leak secrets, raw IPs, full emails, hashes, or session tokens
    const logsText = logCapture.getLogsText();
    expect(logsText).toContain('login_success');
    expect(logsText).toContain('password_changed');
    expect(logsText).toContain('logout');
    expect(logsText).toContain('o***@combatcartel.test');
    expect(logsText).not.toContain(rawEmail);
    expect(logsText).not.toContain(clientIp);
    expect(logsText).not.toContain(initialPass);
    expect(logsText).not.toContain(newPass);
    expect(logsText).not.toContain(store.getAdmin().passwordHash);
    expect(logsText).not.toContain(freshCookie.split('=')[1] ?? 'none');
  });

  it('grows progressive lockout delay and enforces IP (15) and account-only (30) thresholds', async () => {
    const { app, logCapture } = buildTestAdminApp();
    const attackerIp = '198.51.100.55';

    // 5 failures -> 30s lock
    for (let i = 0; i < 5; i += 1) {
      await request(app)
        .post('/api/admin/login')
        .set('Host', 'localhost:4000')
        .set('Origin', 'http://localhost:5173')
        .set('X-Requested-With', 'cc-admin')
        .set('X-Forwarded-For', attackerIp)
        .send({ email: 'owner@combatcartel.test', password: 'wrong-password-12345' });
    }
    const lock1 = await request(app)
      .post('/api/admin/login')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('X-Forwarded-For', attackerIp)
      .send({ email: 'owner@combatcartel.test', password: 'wrong-password-12345' });
    expect(lock1.status).toBe(429);
    expect(Number(lock1.headers['retry-after'])).toBe(30);

    // Advance 31s, fail a 6th time -> 60s lock
    vi.setSystemTime(new Date(Date.now() + 31_000));
    await request(app)
      .post('/api/admin/login')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('X-Forwarded-For', attackerIp)
      .send({ email: 'owner@combatcartel.test', password: 'wrong-password-12345' });
    const lock2 = await request(app)
      .post('/api/admin/login')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('X-Forwarded-For', attackerIp)
      .send({ email: 'owner@combatcartel.test', password: 'wrong-password-12345' });
    expect(lock2.status).toBe(429);
    expect(Number(lock2.headers['retry-after'])).toBe(60);

    // Account-only threshold: 30 failures across distinct IPs (<5 per IP so neither pair nor IP locks)
    for (let i = 0; i < 30; i += 1) {
      const rotatingIp = `203.0.113.${10 + Math.floor(i / 3)}`;
      await request(app)
        .post('/api/admin/login')
        .set('Host', 'localhost:4000')
        .set('Origin', 'http://localhost:5173')
        .set('X-Requested-With', 'cc-admin')
        .set('X-Forwarded-For', rotatingIp)
        .send({ email: 'owner@combatcartel.test', password: 'wrong-password-12345' });
    }
    const acctLocked = await request(app)
      .post('/api/admin/login')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('X-Forwarded-For', '203.0.113.250')
      .send({ email: 'owner@combatcartel.test', password: 'Correct-Test-Passphrase-99!' });
    expect(acctLocked.status).toBe(429);

    const logs = logCapture.getLogsText();
    expect(logs).toContain('login_failure');
    expect(logs).toContain('lockout');
    expect(logs).not.toContain(attackerIp);
    expect(logs).not.toContain('owner@combatcartel.test');
  });

  it('enforces CSRF on logout/change-password and rejects email-matching or identical new passwords', async () => {
    const rawEmail = 'owner@combatcartel.test';
    const initialPass = 'Correct-Test-Passphrase-99!';
    const { app, logCapture } = buildTestAdminApp({
      initialEmail: rawEmail,
      initialPassword: initialPass,
    });

    const loginRes = await request(app)
      .post('/api/admin/login')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .send({ email: rawEmail, password: initialPass });
    const cookie = extractCookieHeader(loginRes.headers['set-cookie']);

    // CSRF checks on logout & change-password
    const logoutNoCsrf = await request(app)
      .post('/api/admin/logout')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('Cookie', cookie);
    expect(logoutNoCsrf.status).toBe(403);

    const changeNoOrigin = await request(app)
      .post('/api/admin/change-password')
      .set('Host', 'localhost:4000')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie)
      .send({ currentPassword: initialPass, newPassword: 'Another-Strong-Pass-123!' });
    expect(changeNoOrigin.status).toBe(403);

    // Password matching email rejected
    const sameAsEmail = await request(app)
      .post('/api/admin/change-password')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie)
      .send({ currentPassword: initialPass, newPassword: rawEmail });
    expect(sameAsEmail.status).toBe(400);

    // Same as current password rejected
    const sameAsCurrent = await request(app)
      .post('/api/admin/change-password')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie)
      .send({ currentPassword: initialPass, newPassword: initialPass });
    expect(sameAsCurrent.status).toBe(400);

    // Expire session and verify session_expired log never leaks raw email or IP
    vi.setSystemTime(new Date(Date.now() + 61 * 60 * 1000));
    const expiredRes = await request(app)
      .get('/api/admin/me')
      .set('Host', 'localhost:4000')
      .set('X-Forwarded-For', '198.51.100.88')
      .set('Cookie', cookie);
    expect(expiredRes.status).toBe(401);

    const logs = logCapture.getLogsText();
    expect(logs).toContain('session_expired');
    expect(logs).not.toContain('198.51.100.88');
    expect(logs).not.toContain(rawEmail);
  });

  it('enforces expanded password policy (500+ weak list, email local part, and brand terms)', () => {
    expect(COMMON_WEAK_PASSWORDS.length).toBeGreaterThanOrEqual(500);

    const email = 'headcoach@example.com';
    expect(validatePasswordStrength('Qwertyuiop12', email)).toContain('common');
    expect(validatePasswordStrength('SuperStrongHeadCoach99!', email)).toContain('email username');
    expect(validatePasswordStrength('MyCombatTraining99!', email)).toContain('brand terms');
    expect(validatePasswordStrength('MyCartelTraining99!', email)).toContain('brand terms');
    expect(validatePasswordStrength('Strong!Kettlebell#2027', email)).toBeNull();
  });
});
