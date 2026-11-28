import { Router } from 'express';
import { z } from 'zod';
import { getAdminCookieName, getAdminCookieOptions } from '../lib/authCrypto';
import { ADMIN_EMAIL_MAX_LENGTH, ADMIN_PASSWORD_MAX_LENGTH } from '../lib/limits';
import type { AppLogger } from '../lib/logger';
import { adminHeaders } from '../middleware/adminHeaders';
import { requireCsrf } from '../middleware/csrf';
import { createAdminLoginRateLimiter } from '../middleware/rateLimiter';
import {
  createRequireAdmin,
  type AdminRequest,
  type AdminSessionDb,
} from '../middleware/requireAdmin';
import { validateBody } from '../middleware/validate';
import {
  createAdminAuthService,
  LockoutError,
  type AdminAuthDb,
  type BcryptCompareFn,
  type BcryptHashFn,
} from '../services/adminAuth.service';
import type { DbRetryFn } from '../services/health.service';

import { createAdminContentRouter } from './admin/content';
import { createAdminLeadsRouter } from './admin/leads';
import { createAdminUploadsRouter } from './admin/uploads';
import type { ImageUploader } from '../lib/cloudinary';
import type { AdminContentDb } from '../services/adminContent.service';
import type { AdminLeadsDb } from '../services/adminLeads.service';

export type AdminRouterDb = AdminAuthDb & AdminSessionDb & AdminContentDb & AdminLeadsDb;

export interface AdminAuthRouterDeps {
  db: AdminRouterDb;
  withDbRetry: DbRetryFn;
  clientOrigin: string;
  nodeEnv: string;
  hashPepper: string;
  idleMinutes: number;
  absoluteHours: number;
  logger: AppLogger;
  imageUploader: ImageUploader;
  cloudinaryCloudName?: string;
  cloudinaryFolder: string;
  onCacheInvalidate?: () => void;
  bcryptCompare?: BcryptCompareFn;
  bcryptHash?: BcryptHashFn;
}

const loginBodySchema = z
  .object({
    email: z
      .string({ message: 'Email is required' })
      .trim()
      .toLowerCase()
      .min(1, 'Email is required')
      .max(ADMIN_EMAIL_MAX_LENGTH, 'Invalid email address')
      .email('Invalid email address'),
    password: z
      .string({ message: 'Password is required' })
      .min(1, 'Password is required')
      .max(ADMIN_PASSWORD_MAX_LENGTH, 'Invalid password'),
  })
  .strict();

const changePasswordBodySchema = z
  .object({
    currentPassword: z
      .string({ message: 'Current password is required' })
      .min(1, 'Current password is required')
      .max(ADMIN_PASSWORD_MAX_LENGTH, 'Invalid password'),
    newPassword: z
      .string({ message: 'New password is required' })
      .min(1, 'New password is required')
      .max(ADMIN_PASSWORD_MAX_LENGTH, 'Invalid password'),
  })
  .strict();

export function createAdminAuthRouter(deps: AdminAuthRouterDeps): Router {
  const router = Router();
  const cookieName = getAdminCookieName(deps.nodeEnv);
  const cookieOptions = getAdminCookieOptions(deps.nodeEnv);

  const loginLimiter = createAdminLoginRateLimiter();
  const requireAdmin = createRequireAdmin({
    db: deps.db,
    withDbRetry: deps.withDbRetry,
    nodeEnv: deps.nodeEnv,
    idleMinutes: deps.idleMinutes,
    hashPepper: deps.hashPepper,
    logger: deps.logger,
  });

  const authService = createAdminAuthService({
    db: deps.db,
    withDbRetry: deps.withDbRetry,
    hashPepper: deps.hashPepper,
    idleMinutes: deps.idleMinutes,
    absoluteHours: deps.absoluteHours,
    logger: deps.logger,
    bcryptCompare: deps.bcryptCompare,
    bcryptHash: deps.bcryptHash,
  });

  router.use(adminHeaders);
  router.use(requireCsrf(deps.clientOrigin));

  router.post(
    '/login',
    loginLimiter,
    validateBody(loginBodySchema),
    async (req, res, next) => {
      try {
        const body = req.body as z.infer<typeof loginBodySchema>;
        const cookies = req.cookies as Record<string, unknown> | undefined;
        const existingCookieToken =
          typeof cookies?.[cookieName] === 'string' ? cookies[cookieName] : undefined;

        const { rawToken } = await authService.login({
          email: body.email,
          password: body.password,
          existingCookieToken,
          ip: req.ip ?? 'unknown',
          userAgent: req.headers['user-agent'],
          reqId: req.id,
        });

        res.cookie(cookieName, rawToken, cookieOptions);
        res.status(200).json({ ok: true });
      } catch (error) {
        if (error instanceof LockoutError) {
          res.setHeader('Retry-After', String(error.retryAfterSeconds));
          res.status(429).json({ error: error.message });
          return;
        }
        next(error);
      }
    },
  );

  // Every /api/admin route other than /login requires an authenticated session
  // (including unknown paths so unauthenticated callers cannot enumerate routes).
  router.use(requireAdmin);

  router.post('/logout', async (req: AdminRequest, res) => {
    const admin = req.admin;
    if (admin) {
      await authService.logout({
        sessionId: admin.sessionId,
        email: admin.email,
        ip: req.ip ?? 'unknown',
        reqId: req.id,
      });
    }
    res.clearCookie(cookieName, cookieOptions);
    res.status(200).json({ ok: true });
  });

  router.get('/me', (req: AdminRequest, res) => {
    const admin = req.admin;
    if (!admin) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    res.status(200).json({ email: admin.email });
  });

  router.post(
    '/change-password',
    validateBody(changePasswordBodySchema),
    async (req: AdminRequest, res) => {
      const admin = req.admin;
      if (!admin) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }

      const body = req.body as z.infer<typeof changePasswordBodySchema>;
      const { rawToken } = await authService.changePassword({
        adminId: admin.id,
        email: admin.email,
        currentPassword: body.currentPassword,
        newPassword: body.newPassword,
        ip: req.ip ?? 'unknown',
        userAgent: req.headers['user-agent'],
        reqId: req.id,
      });

      res.cookie(cookieName, rawToken, cookieOptions);
      res.status(200).json({ ok: true });
    },
  );

  router.use(
    createAdminContentRouter({
      db: deps.db,
      withDbRetry: deps.withDbRetry,
      imageUploader: deps.imageUploader,
      cloudinaryCloudName: deps.cloudinaryCloudName,
      cloudinaryFolder: deps.cloudinaryFolder,
      logger: deps.logger,
      onCacheInvalidate: deps.onCacheInvalidate,
    }),
  );

  router.use(
    createAdminLeadsRouter({
      db: deps.db,
      withDbRetry: deps.withDbRetry,
      logger: deps.logger,
    }),
  );

  router.use(
    createAdminUploadsRouter({
      imageUploader: deps.imageUploader,
      logger: deps.logger,
    }),
  );

  return router;
}
