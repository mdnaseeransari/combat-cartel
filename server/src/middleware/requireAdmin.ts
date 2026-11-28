import type { Request, RequestHandler } from 'express';
import {
  getAdminCookieName,
  getAdminCookieOptions,
  hashIpPrefix,
  hashSessionToken,
  maskEmail,
} from '../lib/authCrypto';
import { SESSION_LAST_SEEN_TOUCH_MS } from '../lib/limits';
import type { AppLogger } from '../lib/logger';
import type { DbRetryFn } from '../services/health.service';

export interface AuthenticatedAdmin {
  id: string;
  email: string;
  sessionId: string;
}

export interface AdminRequest extends Request {
  admin?: AuthenticatedAdmin;
}

export interface AdminSessionDb {
  adminSession: {
    findUnique: (args: {
      where: { tokenHash: string };
      select: {
        id: true;
        adminId: true;
        expiresAt: true;
        lastSeenAt: true;
        admin: { select: { id: true; email: true } };
      };
    }) => Promise<{
      id: string;
      adminId: string;
      expiresAt: Date;
      lastSeenAt: Date;
      admin: { id: string; email: string };
    } | null>;
    updateMany: (args: {
      where: { id: string };
      data: { lastSeenAt: Date };
    }) => Promise<{ count: number }>;
    deleteMany: (args: { where: { id: string } }) => Promise<{ count: number }>;
  };
}

export interface RequireAdminDeps {
  db: AdminSessionDb;
  withDbRetry: DbRetryFn;
  nodeEnv: string;
  idleMinutes: number;
  hashPepper: string;
  logger: AppLogger;
}

export function createRequireAdmin({
  db,
  withDbRetry,
  nodeEnv,
  idleMinutes,
  hashPepper,
  logger,
}: RequireAdminDeps): RequestHandler {
  const cookieName = getAdminCookieName(nodeEnv);
  const cookieOptions = getAdminCookieOptions(nodeEnv);
  const idleMs = idleMinutes * 60 * 1000;

  return async (req: AdminRequest, res, next) => {
    const cookies = req.cookies as Record<string, unknown> | undefined;
    const rawToken = cookies?.[cookieName];

    if (typeof rawToken !== 'string' || rawToken.length === 0) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const tokenHash = hashSessionToken(rawToken);
    const session = await withDbRetry(() =>
      db.adminSession.findUnique({
        where: { tokenHash },
        select: {
          id: true,
          adminId: true,
          expiresAt: true,
          lastSeenAt: true,
          admin: { select: { id: true, email: true } },
        },
      }),
    );

    if (!session || !session.admin) {
      res.clearCookie(cookieName, cookieOptions);
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const nowMs = Date.now();
    const absoluteExpired = nowMs >= session.expiresAt.getTime();
    const idleExpired = nowMs - session.lastSeenAt.getTime() >= idleMs;

    if (absoluteExpired || idleExpired) {
      await withDbRetry(() => db.adminSession.deleteMany({ where: { id: session.id } }));
      logger.info(
        {
          event: 'session_expired',
          reqId: req.id,
          reason: absoluteExpired ? 'absolute_timeout' : 'idle_timeout',
          emailMasked: maskEmail(session.admin.email),
          ipHash: hashIpPrefix(req.ip ?? 'unknown', hashPepper),
        },
        'session_expired',
      );
      res.clearCookie(cookieName, cookieOptions);
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    if (nowMs - session.lastSeenAt.getTime() >= SESSION_LAST_SEEN_TOUCH_MS) {
      await withDbRetry(() =>
        db.adminSession.updateMany({
          where: { id: session.id },
          data: { lastSeenAt: new Date(nowMs) },
        }),
      );
    }

    req.admin = {
      id: session.admin.id,
      email: session.admin.email,
      sessionId: session.id,
    };
    next();
  };
}
