import { createApp } from './app';
import { env } from './config/env';
import { logger } from './lib/logger';

const app = createApp();

const server = app.listen(env.PORT, () => {
  logger.info({ port: env.PORT, env: env.NODE_ENV }, 'Server listening');
});

function shutdown(signal: string): void {
  logger.info({ signal }, 'Shutting down server gracefully');
  server.close((err) => {
    if (err) {
      logger.error({ err: { name: err.name, message: err.message } }, 'Error closing server');
      process.exit(1);
    }
    logger.info('Server closed');
    process.exit(0);
  });

  setTimeout(() => {
    logger.warn('Forced shutdown after timeout');
    process.exit(1);
  }, 10_000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
