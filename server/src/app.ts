import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import type { TtlCache } from './lib/cache';
import type { ImageUploader } from './lib/cloudinary';
import { createHttpLogger, logger as defaultLogger, type AppLogger } from './lib/logger';
import type { TurnstileVerifier } from './lib/turnstile';
import { createContentTypeGuard } from './middleware/contentType';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { createHostGuard } from './middleware/hostGuard';
import { createGlobalRateLimiter } from './middleware/rateLimiter';
import { createAdminAuthRouter, type AdminRouterDb } from './routes/adminAuth';
import { createHealthRouter } from './routes/health';
import { createPublicRouter, type PublicDb } from './routes/public';
import type { BcryptCompareFn, BcryptHashFn } from './services/adminAuth.service';
import type { DbRetryFn, HealthDb } from './services/health.service';

export type AppDatabase = HealthDb & PublicDb & AdminRouterDb;

export interface AppDependencies {
  db: AppDatabase;
  withDbRetry: DbRetryFn;
  turnstileVerifier: TurnstileVerifier;
  imageUploader: ImageUploader;
  cloudinaryCloudName?: string;
  cloudinaryFolder?: string;
  publicCache?: TtlCache;
  healthCache?: TtlCache;
  onCacheInvalidate?: () => void;
  logger?: AppLogger;
  nodeEnv?: string;
  hashPepper?: string;
  idleMinutes?: number;
  absoluteHours?: number;
  bcryptCompare?: BcryptCompareFn;
  bcryptHash?: BcryptHashFn;
}

export function createApp(deps: AppDependencies) {
  const app = express();
  const appLogger = deps.logger ?? defaultLogger;
  const nodeEnv = deps.nodeEnv ?? env.NODE_ENV;
  const hashPepper = deps.hashPepper ?? env.HASH_PEPPER;
  const idleMinutes = deps.idleMinutes ?? env.ADMIN_SESSION_IDLE_MINUTES;
  const absoluteHours = deps.absoluteHours ?? env.ADMIN_SESSION_ABSOLUTE_HOURS;
  const cloudinaryCloudName = deps.cloudinaryCloudName ?? env.CLOUDINARY_CLOUD_NAME;
  const cloudinaryFolder = deps.cloudinaryFolder ?? env.CLOUDINARY_FOLDER;

  app.disable('x-powered-by');
  app.set('trust proxy', env.TRUST_PROXY_HOPS);

  app.use(createHostGuard(env.ALLOWED_HOSTS));
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'none'"],
          frameAncestors: ["'none'"],
        },
      },
      frameguard: { action: 'deny' },
      hsts: {
        maxAge: 31536000,
        includeSubDomains: false,
        preload: false,
      },
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
      crossOriginOpenerPolicy: { policy: 'same-origin' },
    }),
  );
  app.use((_req, res, next) => {
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    );
    next();
  });

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || origin === env.CLIENT_ORIGIN) {
          callback(null, true);
          return;
        }
        const corsError = new Error('Origin not allowed') as Error & { status?: number };
        corsError.status = 403;
        callback(corsError);
      },
      credentials: true,
    }),
  );

  app.use(createHttpLogger(appLogger));
  app.use(createGlobalRateLimiter());
  app.use(createContentTypeGuard([{ method: 'POST', path: '/api/admin/uploads' }]));
  app.use(express.json({ limit: '20kb' }));
  app.use(cookieParser());

  app.use(
    '/api/health',
    createHealthRouter({
      db: deps.db,
      withDbRetry: deps.withDbRetry,
      cache: deps.healthCache,
    }),
  );

  app.use(
    '/api/public',
    createPublicRouter({
      db: deps.db,
      withDbRetry: deps.withDbRetry,
      turnstileVerifier: deps.turnstileVerifier,
      clientOrigin: env.CLIENT_ORIGIN,
      cache: deps.publicCache,
    }),
  );

  app.use(
    '/api/admin',
    createAdminAuthRouter({
      db: deps.db,
      withDbRetry: deps.withDbRetry,
      clientOrigin: env.CLIENT_ORIGIN,
      nodeEnv,
      hashPepper,
      idleMinutes,
      absoluteHours,
      logger: appLogger,
      imageUploader: deps.imageUploader,
      cloudinaryCloudName,
      cloudinaryFolder,
      onCacheInvalidate: deps.onCacheInvalidate,
      bcryptCompare: deps.bcryptCompare,
      bcryptHash: deps.bcryptHash,
    }),
  );

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
