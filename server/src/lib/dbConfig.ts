import type { PoolConfig } from 'pg';

export const DB_POOL_MAX = 5;
export const DB_CONNECT_TIMEOUT_MS = 5000;
export const DB_IDLE_TIMEOUT_MS = 30000;
export const DB_CONNECT_TIMEOUT_SECONDS = 5;

export type DatabaseSslMode = 'auto' | 'require' | 'disable';

export interface DbPoolOptionsInput {
  nodeEnv: 'development' | 'test' | 'production';
  sslMode?: DatabaseSslMode;
  rejectUnauthorized?: boolean;
  sslCaPem?: string;
}

const BASE64_PATTERN = /^[A-Za-z0-9+/]+={0,2}$/;

export function decodeSslCaBase64(rawBase64: string): string {
  const normalized = rawBase64.replace(/\s+/g, '');
  if (!normalized || normalized.length % 4 !== 0 || !BASE64_PATTERN.test(normalized)) {
    throw new Error(
      'DATABASE_SSL_CA must be a valid base64-encoded PEM certificate containing -----BEGIN CERTIFICATE-----',
    );
  }

  const decoded = Buffer.from(normalized, 'base64').toString('utf8').trim();
  if (
    !decoded.includes('-----BEGIN CERTIFICATE-----') ||
    !decoded.includes('-----END CERTIFICATE-----')
  ) {
    throw new Error(
      'DATABASE_SSL_CA must decode to a PEM certificate containing -----BEGIN CERTIFICATE----- and -----END CERTIFICATE-----',
    );
  }

  return decoded;
}

export function decodeSslCaFromEnv(rawValue?: string): string | undefined {
  if (!rawValue || rawValue.trim() === '') {
    return undefined;
  }
  return decodeSslCaBase64(rawValue);
}

export function parseDatabaseHost(databaseUrl: string): string {
  const parsed = new URL(databaseUrl);
  if (!parsed.hostname) {
    throw new Error('DATABASE_URL must include a hostname');
  }
  return parsed.hostname.toLowerCase();
}

export function isLocalDatabaseHost(hostname: string): boolean {
  const normalized = hostname.trim().toLowerCase();
  return normalized === 'localhost' || normalized === '127.0.0.1';
}

export function normalizeDatabaseUrl(databaseUrl: string): string {
  const parsed = new URL(databaseUrl);
  if (!parsed.searchParams.has('connection_limit')) {
    parsed.searchParams.set('connection_limit', String(DB_POOL_MAX));
  }
  if (!parsed.searchParams.has('connect_timeout')) {
    parsed.searchParams.set('connect_timeout', String(DB_CONNECT_TIMEOUT_SECONDS));
  }
  if (!parsed.searchParams.has('pool_timeout')) {
    parsed.searchParams.set('pool_timeout', String(DB_CONNECT_TIMEOUT_SECONDS));
  }
  return parsed.toString();
}

export function resolvePgSslConfig(
  hostname: string,
  options: DbPoolOptionsInput,
): PoolConfig['ssl'] {
  const sslMode = options.sslMode ?? 'auto';
  const rejectUnauthorized = options.rejectUnauthorized ?? true;
  const sslCaPem = options.sslCaPem;

  if (sslMode === 'disable') {
    return false;
  }

  if (isLocalDatabaseHost(hostname)) {
    return false;
  }

  const sslObject: { rejectUnauthorized: boolean; ca?: string } = { rejectUnauthorized };
  if (sslCaPem) {
    sslObject.ca = sslCaPem;
  }

  if (sslMode === 'require' || options.nodeEnv === 'production') {
    return sslObject;
  }

  return sslObject;
}

export function getDbPoolOptionsFromEnv(
  envMap: NodeJS.ProcessEnv = process.env,
): DbPoolOptionsInput {
  const rawMode = envMap['DATABASE_SSL']?.trim().toLowerCase();
  const sslMode: DatabaseSslMode =
    rawMode === 'require' || rawMode === 'disable' ? rawMode : 'auto';
  const rawReject = envMap['DATABASE_SSL_REJECT_UNAUTHORIZED']?.trim().toLowerCase();
  const rejectUnauthorized = rawReject === 'false' ? false : true;
  const sslCaPem = decodeSslCaFromEnv(envMap['DATABASE_SSL_CA']);

  return {
    nodeEnv: envMap['NODE_ENV'] === 'production' ? 'production' : 'development',
    sslMode,
    rejectUnauthorized,
    ...(sslCaPem ? { sslCaPem } : {}),
  };
}

export function buildPgPoolConfig(
  databaseUrl: string,
  options: DbPoolOptionsInput,
): PoolConfig {
  const hostname = parseDatabaseHost(databaseUrl);
  return {
    connectionString: normalizeDatabaseUrl(databaseUrl),
    max: DB_POOL_MAX,
    connectionTimeoutMillis: DB_CONNECT_TIMEOUT_MS,
    idleTimeoutMillis: DB_IDLE_TIMEOUT_MS,
    ssl: resolvePgSslConfig(hostname, options),
  };
}

export function assertSafeDbTarget(
  databaseUrl: string,
  argv: readonly string[] = process.argv,
): string {
  const hostname = parseDatabaseHost(databaseUrl);
  console.log(`Target database host: ${hostname}`);

  if (isLocalDatabaseHost(hostname)) {
    return hostname;
  }

  const explicitlyConfirmed = argv.includes('--allow-remote-db');
  if (!explicitlyConfirmed) {
    throw new Error(
      `Refusing to touch non-local database host "${hostname}". Re-run with --allow-remote-db to confirm.`,
    );
  }

  return hostname;
}
