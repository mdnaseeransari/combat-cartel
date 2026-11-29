import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { env } from '../config/env';
import { PrismaClient } from '../generated/prisma/client';
import { buildPgPoolConfig } from './dbConfig';
import { logger } from './logger';

export class ServiceUnavailableError extends Error {
  readonly status = 503;

  constructor(message = 'Service temporarily unavailable') {
    super(message);
    this.name = 'ServiceUnavailableError';
  }
}

const pool = new Pool(
  buildPgPoolConfig(env.DATABASE_URL, {
    nodeEnv: env.NODE_ENV,
    sslMode: env.DATABASE_SSL,
    rejectUnauthorized: env.DATABASE_SSL_REJECT_UNAUTHORIZED,
    ...(env.DATABASE_SSL_CA ? { sslCaPem: env.DATABASE_SSL_CA } : {}),
  }),
);

pool.on('error', (err) => {
  logger.error(
    { err: { name: err.name, message: err.message } },
    'Unexpected idle PostgreSQL pool error',
  );
});

const adapter = new PrismaPg(pool);
export const prisma = new PrismaClient({ adapter });

const CONNECTION_PRISMA_CODES = new Set(['P1001', 'P1002', 'P1008', 'P1017', 'P2024']);
const CONNECTION_NET_CODES = new Set([
  'ECONNREFUSED',
  'ECONNRESET',
  'ETIMEDOUT',
  'ENOTFOUND',
  'EPIPE',
  '57P01',
  '57P02',
  '57P03',
  '08000',
  '08003',
  '08006',
]);

function isConnectionError(error: unknown): boolean {
  if (!error || typeof error !== 'object') {
    return false;
  }

  const record = error as { name?: unknown; code?: unknown; message?: unknown };
  if (record.name === 'PrismaClientInitializationError') {
    return true;
  }

  if (typeof record.code === 'string') {
    if (CONNECTION_PRISMA_CODES.has(record.code) || CONNECTION_NET_CODES.has(record.code)) {
      return true;
    }
  }

  if (typeof record.message === 'string') {
    const msg = record.message.toLowerCase();
    return (
      msg.includes('connection terminated') ||
      msg.includes('connect timeout') ||
      msg.includes("can't reach database server") ||
      msg.includes('econnrefused')
    );
  }

  return false;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function withDbRetry<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (firstError) {
    if (isConnectionError(firstError)) {
      await sleep(150);
      try {
        return await operation();
      } catch (retryError) {
        logger.error(
          {
            err:
              retryError instanceof Error
                ? { name: retryError.name, message: retryError.message }
                : { message: 'Unknown database error' },
          },
          'Database operation failed after retry',
        );
        throw new ServiceUnavailableError();
      }
    }

    logger.error(
      {
        err:
          firstError instanceof Error
            ? { name: firstError.name, message: firstError.message }
            : { message: 'Unknown database error' },
      },
      'Database operation failed',
    );
    throw new ServiceUnavailableError();
  }
}

export async function closeDb(): Promise<void> {
  await prisma.$disconnect();
  await pool.end();
}
