import dotenv from 'dotenv';
import { z } from 'zod';
import { decodeSslCaBase64 } from '../lib/dbConfig';

dotenv.config({ quiet: true });

const optionalNonEmptyString = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z.string().trim().min(1).optional(),
);

const booleanStringSchema = z.preprocess((value) => {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true') return true;
    if (normalized === 'false') return false;
  }
  return value;
}, z.boolean());

const databaseUrlSchema = z
  .string()
  .trim()
  .min(1, 'DATABASE_URL is required')
  .refine(
    (value) => value.startsWith('postgresql://') || value.startsWith('postgres://'),
    'DATABASE_URL must be a postgresql:// connection string',
  )
  .refine((value) => {
    try {
      const parsed = new URL(value);
      return Boolean(parsed.hostname);
    } catch {
      return false;
    }
  }, 'DATABASE_URL must be a valid PostgreSQL URL');

const clientOriginSchema = z
  .string()
  .trim()
  .min(1, 'CLIENT_ORIGIN is required')
  .refine((value) => {
    try {
      const parsed = new URL(value);
      return (
        (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
        parsed.origin === value &&
        !value.includes('*')
      );
    } catch {
      return false;
    }
  }, 'CLIENT_ORIGIN must be an exact http(s) origin with no path, query, or wildcard');

const allowedHostsSchema = z
  .string()
  .trim()
  .min(1, 'ALLOWED_HOSTS is required')
  .transform((value) =>
    value
      .split(',')
      .map((item) => item.trim().toLowerCase())
      .filter((item) => item.length > 0),
  )
  .refine((hosts) => hosts.length > 0, 'ALLOWED_HOSTS must contain at least one host')
  .refine(
    (hosts) =>
      hosts.every(
        (host) =>
          !host.includes('*') &&
          !host.includes('://') &&
          !host.includes('/') &&
          !host.includes(' '),
      ),
    'ALLOWED_HOSTS entries must be host[:port] values without schemes, paths, or wildcards',
  );

const rawEnvSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    DATABASE_URL: databaseUrlSchema,
    DATABASE_SSL: z.enum(['auto', 'require', 'disable']).default('auto'),
    DATABASE_SSL_REJECT_UNAUTHORIZED: booleanStringSchema.default(true),
    DATABASE_SSL_CA: optionalNonEmptyString.transform((value, ctx) => {
      if (!value) {
        return undefined;
      }
      try {
        return decodeSslCaBase64(value);
      } catch (err) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: err instanceof Error ? err.message : 'Invalid DATABASE_SSL_CA certificate',
        });
        return z.NEVER;
      }
    }),
    CLIENT_ORIGIN: clientOriginSchema,
    ALLOWED_HOSTS: allowedHostsSchema,
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(10).default(0),
    HASH_PEPPER: z
      .string({ message: 'HASH_PEPPER is required' })
      .trim()
      .min(32, 'HASH_PEPPER must be at least 32 characters'),
    ADMIN_SESSION_IDLE_MINUTES: z.coerce.number().int().min(5).max(1440).default(60),
    ADMIN_SESSION_ABSOLUTE_HOURS: z.coerce.number().int().min(1).max(168).default(8),
    TURNSTILE_SECRET_KEY: optionalNonEmptyString,
    CLOUDINARY_CLOUD_NAME: optionalNonEmptyString,
    CLOUDINARY_API_KEY: optionalNonEmptyString,
    CLOUDINARY_API_SECRET: optionalNonEmptyString,
    CLOUDINARY_FOLDER: z
      .string()
      .trim()
      .min(1, 'CLOUDINARY_FOLDER cannot be empty')
      .max(64, 'CLOUDINARY_FOLDER is too long')
      .regex(/^[a-zA-Z0-9_-]+$/, 'CLOUDINARY_FOLDER may contain only letters, numbers, - and _')
      .default('combat-cartel-dev'),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV !== 'production') {
      return;
    }

    const requiredInProd = [
      'TURNSTILE_SECRET_KEY',
      'CLOUDINARY_CLOUD_NAME',
      'CLOUDINARY_API_KEY',
      'CLOUDINARY_API_SECRET',
    ] as const;

    for (const key of requiredInProd) {
      if (!data[key]) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [key],
          message: `${key} is required in production`,
        });
      }
    }
  });

const parsed = rawEnvSchema.safeParse(process.env);

if (!parsed.success) {
  const summary = parsed.error.issues
    .map((issue) => {
      const path = issue.path.length > 0 ? issue.path.join('.') : 'env';
      return `- ${path}: ${issue.message}`;
    })
    .join('\n');

  console.error(`Invalid environment configuration:\n${summary}`);
  process.exit(1);
}

export const env = parsed.data;
export type Env = typeof env;
