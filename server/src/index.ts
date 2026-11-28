import { createApp } from './app';
import { env } from './config/env';
import { closeDb, prisma, withDbRetry } from './lib/db';
import { logger } from './lib/logger';
import { verifyTurnstileToken } from './lib/turnstile';

const app = createApp({
  db: prisma,
  withDbRetry,
  turnstileVerifier: verifyTurnstileToken,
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
