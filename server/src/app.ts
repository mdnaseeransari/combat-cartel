import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { httpLogger } from './lib/logger';
import { createContentTypeGuard } from './middleware/contentType';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { createHostGuard } from './middleware/hostGuard';
import { globalRateLimiter } from './middleware/rateLimiter';
import { healthRouter } from './routes/health';

export function createApp() {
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
  app.use(globalRateLimiter);
  app.use(createContentTypeGuard());
  app.use(express.json({ limit: '20kb' }));
  app.use(cookieParser());

  app.use('/api/health', healthRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
