import { createApp } from './app';
import { env } from './config/env';
import { createCloudinaryUploader } from './lib/cloudinary';
import { closeDb, prisma, withDbRetry } from './lib/db';
import { logger } from './lib/logger';
import { verifyTurnstileToken } from './lib/turnstile';

const imageUploader = createCloudinaryUploader({
  cloudName: env.CLOUDINARY_CLOUD_NAME,
  apiKey: env.CLOUDINARY_API_KEY,
  apiSecret: env.CLOUDINARY_API_SECRET,
  folder: env.CLOUDINARY_FOLDER,
  logger,
});

const app = createApp({
  db: prisma as unknown as Parameters<typeof createApp>[0]['db'],
  withDbRetry,
  turnstileVerifier: verifyTurnstileToken,
  imageUploader,
  cloudinaryCloudName: env.CLOUDINARY_CLOUD_NAME,
  cloudinaryFolder: env.CLOUDINARY_FOLDER,
});

const server = app.listen(env.PORT, () => {
  logger.info({ port: env.PORT, env: env.NODE_ENV }, 'Server listening');
});

function shutdown(signal: string): void {
  logger.info({ signal }, 'Shutting down server gracefully');
  server.close((err) => {
    void (async () => {
      try {
        await closeDb();
      } catch (dbErr) {
        logger.error(
          { err: dbErr instanceof Error ? { name: dbErr.name, message: dbErr.message } : undefined },
          'Error closing database pool',
        );
      }

      if (err) {
        logger.error({ err: { name: err.name, message: err.message } }, 'Error closing server');
        process.exit(1);
      }
      logger.info('Server closed');
      process.exit(0);
    })();
  });

  setTimeout(() => {
    logger.warn('Forced shutdown after timeout');
    process.exit(1);
  }, 10_000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
