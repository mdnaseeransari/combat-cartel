import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import type { TtlCache } from './lib/cache';
import { httpLogger } from './lib/logger';
import type { TurnstileVerifier } from './lib/turnstile';
import { createContentTypeGuard } from './middleware/contentType';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { createHostGuard } from './middleware/hostGuard';
import { createGlobalRateLimiter } from './middleware/rateLimiter';
import { createHealthRouter } from './routes/health';
import { createPublicRouter, type PublicDb } from './routes/public';
import type { DbRetryFn, HealthDb } from './services/health.service';

export type AppDatabase = HealthDb & PublicDb;

export interface AppDependencies {
  db: AppDatabase;
  withDbRetry: DbRetryFn;
  turnstileVerifier: TurnstileVerifier;
  publicCache?: TtlCache;
  healthCache?: TtlCache;
}

export function createApp(deps: AppDependencies) {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', env.TRUST_PROXY_HOPS);

  app.use(createHostGuard(env.ALLOWED_HOSTS));
  app.use(helmet());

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

  app.use(httpLogger);
  app.use(createGlobalRateLimiter());
  app.use(createContentTypeGuard());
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

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
