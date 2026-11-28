import bcrypt from 'bcryptjs';
import {
  computeThrottleKey,
  generateSessionToken,
  hashIpPrefix,
  hashSessionToken,
  maskEmail,
} from '../lib/authCrypto';
import {
  SESSION_USER_AGENT_MAX_LENGTH,
  THROTTLE_ACCOUNT_THRESHOLD,
  THROTTLE_BASE_LOCK_MS,
  THROTTLE_IP_THRESHOLD,
  THROTTLE_MAX_LOCK_MS,
  THROTTLE_PAIR_THRESHOLD,
  THROTTLE_STALE_WINDOW_MS,
} from '../lib/limits';
import type { AppLogger } from '../lib/logger';
import { BCRYPT_COST, validatePasswordStrength } from '../lib/passwordPolicy';
import { AppHttpError } from '../middleware/errorHandler';
import type { DbRetryFn } from './health.service';

export const DUMMY_BCRYPT_HASH =
  '$2b$12$aVObu7DYdG49S.p2Qm7h8Ox7TEqHI2YDB7W02DSuVoVDqTvRQb8Cm';

export type ThrottleScopeType = 'ACCOUNT' | 'IP';

export interface AdminThrottleRow {
  scope: ThrottleScopeType;
  keyHash: string;
  failures: number;
  lockedUntil: Date | null;
  lastFailureAt: Date;
}

export interface AdminAuthDb {
  adminUser: {
    findUnique: (args: {
      where: { email: string } | { id: string };
      select: { id: true; email: true; passwordHash: true };
    }) => Promise<{ id: string; email: string; passwordHash: string } | null>;
    update: (args: {
      where: { id: string };
      data: { passwordHash: string; passwordChangedAt: Date };
      select: { id: true };
    }) => Promise<{ id: string }>;
  };
  adminSession: {
    create: (args: {
      data: {
        adminId: string;
        tokenHash: string;
        lastSeenAt: Date;
        expiresAt: Date;
        userAgent: string | null;
      };
      select: { id: true };
    }) => Promise<{ id: string }>;
    deleteMany: (args: { where: Record<string, unknown> }) => Promise<{ count: number }>;
  };
  loginThrottle: {
    findMany: (args: {
      where: { OR: Array<{ scope: ThrottleScopeType; keyHash: string }> };
      select: {
        scope: true;
        keyHash: true;
        failures: true;
        lockedUntil: true;
        lastFailureAt: true;
      };
    }) => Promise<AdminThrottleRow[]>;
    upsert: (args: {
      where: { scope_keyHash: { scope: ThrottleScopeType; keyHash: string } };
      create: {
        scope: ThrottleScopeType;
        keyHash: string;
        failures: number;
        lockedUntil: Date | null;
        lastFailureAt: Date;
      };
      update: {
        failures: number;
        lockedUntil: Date | null;
        lastFailureAt: Date;
      };
      select: { id: true };
    }) => Promise<{ id: string }>;
    deleteMany: (args: { where: Record<string, unknown> }) => Promise<{ count: number }>;
  };
  $transaction: <T>(fn: (tx: Omit<AdminAuthDb, '$transaction'>) => Promise<T>) => Promise<T>;
}

export class LockoutError extends AppHttpError {
  readonly retryAfterSeconds: number;

  constructor(retryAfterSeconds: number) {
    super(429, 'Too many attempts. Try again later.');
    this.name = 'LockoutError';
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export type BcryptCompareFn = (plain: string, hash: string) => Promise<boolean>;
export type BcryptHashFn = (plain: string, cost: number) => Promise<string>;

export interface AdminAuthServiceDeps {
  db: AdminAuthDb;
  withDbRetry: DbRetryFn;
  hashPepper: string;
  idleMinutes: number;
  absoluteHours: number;
  logger: AppLogger;
  bcryptCompare?: BcryptCompareFn;
  bcryptHash?: BcryptHashFn;
}

function sanitizeUserAgent(rawUserAgent: unknown): string | null {
  if (typeof rawUserAgent !== 'string') {
    return null;
  }
  const trimmed = rawUserAgent.trim();
  if (trimmed.length === 0) {
    return null;
  }
  return trimmed.slice(0, SESSION_USER_AGENT_MAX_LENGTH);
}

function computeLockDurationMs(failures: number, threshold: number): number | null {
  if (failures < threshold) {
    return null;
  }
  const exponent = Math.min(failures - threshold, 10);
  return Math.min(THROTTLE_BASE_LOCK_MS * 2 ** exponent, THROTTLE_MAX_LOCK_MS);
}

export function createAdminAuthService({
  db,
  withDbRetry,
  hashPepper,
  idleMinutes,
  absoluteHours,
  logger,
  bcryptCompare = bcrypt.compare,
  bcryptHash = bcrypt.hash,
}: AdminAuthServiceDeps) {
  const idleMs = idleMinutes * 60 * 1000;
  const absoluteMs = absoluteHours * 60 * 60 * 1000;

  return {
    async login(params: {
      email: string;
      password: string;
      existingCookieToken?: string;
      ip: string;
      userAgent?: unknown;
      reqId: unknown;
    }): Promise<{ rawToken: string }> {
      const normalizedEmail = params.email.trim().toLowerCase();
      const ip = params.ip || 'unknown';
      const nowMs = Date.now();
      const now = new Date(nowMs);
      const emailMasked = maskEmail(normalizedEmail);
      const ipHash = hashIpPrefix(ip, hashPepper);

      const pairKey = computeThrottleKey(`pair:${normalizedEmail}|${ip}`, hashPepper);
      const ipKey = computeThrottleKey(`ip:${ip}`, hashPepper);
      const accountKey = computeThrottleKey(`acct:${normalizedEmail}`, hashPepper);

      const throttleTargets: Array<{
        scope: ThrottleScopeType;
        keyHash: string;
        threshold: number;
      }> = [
        { scope: 'ACCOUNT', keyHash: pairKey, threshold: THROTTLE_PAIR_THRESHOLD },
        { scope: 'IP', keyHash: ipKey, threshold: THROTTLE_IP_THRESHOLD },
        { scope: 'ACCOUNT', keyHash: accountKey, threshold: THROTTLE_ACCOUNT_THRESHOLD },
      ];

      const existingRows = await withDbRetry(() =>
        db.loginThrottle.findMany({
          where: {
            OR: throttleTargets.map((t) => ({ scope: t.scope, keyHash: t.keyHash })),
          },
          select: {
            scope: true,
            keyHash: true,
            failures: true,
            lockedUntil: true,
            lastFailureAt: true,
          },
        }),
      );

      let maxLockedUntilMs = 0;
      for (const row of existingRows) {
        if (row.lockedUntil && row.lockedUntil.getTime() > nowMs) {
          maxLockedUntilMs = Math.max(maxLockedUntilMs, row.lockedUntil.getTime());
        }
      }

      if (maxLockedUntilMs > nowMs) {
        const retryAfterSeconds = Math.max(1, Math.ceil((maxLockedUntilMs - nowMs) / 1000));
        logger.warn(
          { event: 'lockout', reqId: params.reqId, emailMasked, ipHash },
          'lockout',
        );
        throw new LockoutError(retryAfterSeconds);
      }

      const admin = await withDbRetry(() =>
        db.adminUser.findUnique({
          where: { email: normalizedEmail },
          select: { id: true, email: true, passwordHash: true },
        }),
      );

      const targetHash = admin ? admin.passwordHash : DUMMY_BCRYPT_HASH;
      const passwordMatches = await bcryptCompare(params.password, targetHash);

      if (!admin || !passwordMatches) {
        await withDbRetry(() =>
          db.$transaction(async (tx) => {
            for (const target of throttleTargets) {
              const prev = existingRows.find(
                (r) => r.scope === target.scope && r.keyHash === target.keyHash,
              );
              const isStale =
                prev && nowMs - prev.lastFailureAt.getTime() >= THROTTLE_STALE_WINDOW_MS;
              const nextFailures = prev && !isStale ? prev.failures + 1 : 1;
              const lockMs = computeLockDurationMs(nextFailures, target.threshold);
              const lockedUntil = lockMs !== null ? new Date(nowMs + lockMs) : null;

              await tx.loginThrottle.upsert({
                where: {
                  scope_keyHash: { scope: target.scope, keyHash: target.keyHash },
                },
                create: {
                  scope: target.scope,
                  keyHash: target.keyHash,
                  failures: nextFailures,
                  lockedUntil,
                  lastFailureAt: now,
                },
                update: {
                  failures: nextFailures,
                  lockedUntil,
                  lastFailureAt: now,
                },
                select: { id: true },
              });
            }
          }),
        );

        logger.warn(
          {
            event: 'login_failure',
            reqId: params.reqId,
            reason: 'invalid_credentials',
            emailMasked,
            ipHash,
          },
          'login_failure',
        );
        throw new AppHttpError(401, 'Invalid email or password');
      }

      const rawToken = generateSessionToken();
      const tokenHash = hashSessionToken(rawToken);
      const expiresAt = new Date(nowMs + absoluteMs);
      const idleCutoff = new Date(nowMs - idleMs);
      const staleThrottleCutoff = new Date(nowMs - THROTTLE_STALE_WINDOW_MS);
      const userAgent = sanitizeUserAgent(params.userAgent);

      await withDbRetry(() =>
        db.$transaction(async (tx) => {
          // Reset only the pair key on success; keep IP/account keys untouched across other IPs
          await tx.loginThrottle.deleteMany({
            where: { scope: 'ACCOUNT', keyHash: pairKey },
          });

          // Regenerate session: revoke any presented session token first
          if (params.existingCookieToken) {
            await tx.adminSession.deleteMany({
              where: { tokenHash: hashSessionToken(params.existingCookieToken) },
            });
          }

          // Opportunistic cleanup of expired sessions & stale throttle rows (>24h)
          await tx.adminSession.deleteMany({
            where: {
              OR: [{ expiresAt: { lte: now } }, { lastSeenAt: { lte: idleCutoff } }],
            },
          });

          await tx.loginThrottle.deleteMany({
            where: {
              lastFailureAt: { lt: staleThrottleCutoff },
              OR: [{ lockedUntil: null }, { lockedUntil: { lt: now } }],
            },
          });

          await tx.adminSession.create({
            data: {
              adminId: admin.id,
              tokenHash,
              lastSeenAt: now,
              expiresAt,
              userAgent,
            },
            select: { id: true },
          });
        }),
      );

      logger.info(
        { event: 'login_success', reqId: params.reqId, emailMasked, ipHash },
        'login_success',
      );

      return { rawToken };
    },

    async logout(params: {
      sessionId: string;
      email: string;
      ip: string;
      reqId: unknown;
    }): Promise<void> {
      await withDbRetry(() =>
        db.adminSession.deleteMany({
          where: { id: params.sessionId },
        }),
      );

      logger.info(
        {
          event: 'logout',
          reqId: params.reqId,
          emailMasked: maskEmail(params.email),
          ipHash: hashIpPrefix(params.ip || 'unknown', hashPepper),
        },
        'logout',
      );
    },

    async changePassword(params: {
      adminId: string;
      email: string;
      currentPassword: string;
      newPassword: string;
      ip: string;
      userAgent?: unknown;
      reqId: unknown;
    }): Promise<{ rawToken: string }> {
      const admin = await withDbRetry(() =>
        db.adminUser.findUnique({
          where: { id: params.adminId },
          select: { id: true, email: true, passwordHash: true },
        }),
      );

      if (!admin) {
        throw new AppHttpError(401, 'Authentication required');
      }

      const currentMatches = await bcryptCompare(params.currentPassword, admin.passwordHash);
      if (!currentMatches) {
        throw new AppHttpError(401, 'Current password is incorrect');
      }

      const policyError = validatePasswordStrength(params.newPassword, admin.email);
      if (policyError) {
        throw new AppHttpError(400, policyError);
      }

      if (params.newPassword === params.currentPassword) {
        throw new AppHttpError(400, 'New password must be different from your current password');
      }

      const newPasswordHash = await bcryptHash(params.newPassword, BCRYPT_COST);
      const rawToken = generateSessionToken();
      const tokenHash = hashSessionToken(rawToken);
      const nowMs = Date.now();
      const now = new Date(nowMs);
      const expiresAt = new Date(nowMs + absoluteMs);
      const userAgent = sanitizeUserAgent(params.userAgent);

      await withDbRetry(() =>
        db.$transaction(async (tx) => {
          await tx.adminUser.update({
            where: { id: admin.id },
            data: {
              passwordHash: newPasswordHash,
              passwordChangedAt: now,
            },
            select: { id: true },
          });

          await tx.adminSession.deleteMany({
            where: { adminId: admin.id },
          });

          await tx.adminSession.create({
            data: {
              adminId: admin.id,
              tokenHash,
              lastSeenAt: now,
              expiresAt,
              userAgent,
            },
            select: { id: true },
          });
        }),
      );

      logger.info(
        {
          event: 'password_changed',
          reqId: params.reqId,
          emailMasked: maskEmail(admin.email),
          ipHash: hashIpPrefix(params.ip || 'unknown', hashPepper),
        },
        'password_changed',
      );

      return { rawToken };
    },
  };
}
