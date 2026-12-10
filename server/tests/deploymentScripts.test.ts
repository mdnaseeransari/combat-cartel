import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  assertDirectoryOutsideRepo,
  buildBackupFileName,
  decryptDumpBuffer,
  encryptDumpBuffer,
  HEADER_LENGTH,
  MAGIC_HEADER,
} from '../scripts/backup';
import {
  bootstrapProductionData,
  type BootstrapDbClient,
  type BootstrapPricingPlanInput,
  type BootstrapSiteSettingInput,
} from '../scripts/bootstrap-production';
import {
  assertSafeDbTarget,
  buildPgPoolConfig,
  decodeSslCaBase64,
  getDbPoolOptionsFromEnv,
} from '../src/lib/dbConfig';

describe('DATABASE_SSL_CA and pg TLS pool configuration', () => {
  const samplePem = [
    '-----BEGIN CERTIFICATE-----',
    'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAnFakeCertPayload',
    '-----END CERTIFICATE-----',
  ].join('\n');
  const sampleBase64 = Buffer.from(samplePem, 'utf8').toString('base64');

  it('decodes valid base64 PEM CA and attaches ca without disabling rejectUnauthorized', () => {
    const decoded = decodeSslCaBase64(sampleBase64);
    expect(decoded).toContain('-----BEGIN CERTIFICATE-----');

    const options = getDbPoolOptionsFromEnv({
      NODE_ENV: 'production',
      DATABASE_SSL: 'require',
      DATABASE_SSL_CA: sampleBase64,
    });
    const config = buildPgPoolConfig(
      'postgresql://app_runtime.ref:pw@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres',
      options,
    );

    expect(config.ssl).toEqual({
      rejectUnauthorized: true,
      ca: decoded,
    });
  });

  it('rejects malformed or non-PEM DATABASE_SSL_CA values', () => {
    expect(() => decodeSslCaBase64('not-valid-base64!')).toThrow(/base64/i);
    const nonPemBase64 = Buffer.from('just some plain text', 'utf8').toString('base64');
    expect(() => decodeSslCaBase64(nonPemBase64)).toThrow(/BEGIN CERTIFICATE/i);
  });

  it('requires --allow-remote-db when targeting a non-local host', () => {
    expect(() =>
      assertSafeDbTarget(
        'postgresql://user:pass@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres',
        ['node', 'script.ts'],
      ),
    ).toThrow('--allow-remote-db');
  });
});

describe('bootstrapProductionData', () => {
  it('inserts baseline SiteSetting and 2 real pricing plans when DB is empty and stays idempotent', async () => {
    let storedSetting: BootstrapSiteSettingInput | null = null;
    const storedPlans = new Map<string, BootstrapPricingPlanInput>();

    const db: BootstrapDbClient = {
      siteSetting: {
        findFirst: vi.fn(async () => (storedSetting ? { id: 'set_1' } : null)),
        create: vi.fn(async ({ data }) => {
          storedSetting = data;
          return { id: 'set_1' };
        }),
      },
      pricingPlan: {
        findUnique: vi.fn(async ({ where }) =>
          storedPlans.has(where.name) ? { id: `plan_${where.name}` } : null,
        ),
        create: vi.fn(async ({ data }) => {
          storedPlans.set(data.name, data);
          return { id: `plan_${data.name}` };
        }),
      },
    };

    const first = await bootstrapProductionData(db);
    expect(first).toEqual({
      siteSettingCreated: true,
      pricingPlansCreated: ['Alternate-Day Coaching', 'Unlimited Training'],
      pricingPlansSkipped: [],
    });
    expect(storedSetting).not.toBeNull();
    expect(storedSetting!.heroImageUrl).toBe('/placeholders/hero.svg');
    expect(storedPlans.get('Alternate-Day Coaching')?.priceInr).toBe(3500);
    expect(storedPlans.get('Unlimited Training')?.priceInr).toBe(5000);
    expect(storedPlans.get('Unlimited Training')?.isHighlighted).toBe(true);

    // Mutate stored row to verify second run never overwrites customized values
    storedSetting!.gymName = 'Custom Live Name';
    const second = await bootstrapProductionData(db);
    expect(second).toEqual({
      siteSettingCreated: false,
      pricingPlansCreated: [],
      pricingPlansSkipped: ['Alternate-Day Coaching', 'Unlimited Training'],
    });
    expect(storedSetting!.gymName).toBe('Custom Live Name');
    expect(db.siteSetting.create).toHaveBeenCalledTimes(1);
    expect(db.pricingPlan.create).toHaveBeenCalledTimes(2);
  });
});

describe('encrypted backup envelope and safety guards', () => {
  it('encrypts and decrypts payloads with AES-256-GCM and rejects wrong passphrases', () => {
    const payload = Buffer.from('PGDMP-sample-custom-dump-payload-\x00\x01\x02', 'utf8');
    const passphrase = 'correct-horse-battery-staple-99';
    const envelope = encryptDumpBuffer(payload, passphrase);

    expect(envelope.subarray(0, MAGIC_HEADER.length).equals(MAGIC_HEADER)).toBe(true);
    expect(envelope.length).toBe(HEADER_LENGTH + payload.length);

    const decrypted = decryptDumpBuffer(envelope, passphrase);
    expect(decrypted.equals(payload)).toBe(true);

    expect(() => decryptDumpBuffer(envelope, 'wrong-passphrase-for-test')).toThrow();
  });

  it('refuses short passphrases and refuses BACKUP_DIR inside the repository', () => {
    expect(() => encryptDumpBuffer(Buffer.from('data'), 'too-short')).toThrow(/at least/i);

    const repoRoot = path.resolve(__dirname, '../..');
    expect(() => assertDirectoryOutsideRepo(path.join(repoRoot, 'backups'), repoRoot)).toThrow(
      /inside the repository/i,
    );
    expect(() => assertDirectoryOutsideRepo(repoRoot, repoRoot)).toThrow(
      /inside the repository/i,
    );
  });

  it('formats UTC timestamped backup filenames', () => {
    const name = buildBackupFileName(new Date(Date.UTC(2026, 10, 29, 14, 5, 9)));
    expect(name).toBe('combat-cartel-20261129-140509Z.dump.enc');
  });

  it('keeps incremental Supabase hardening SQL password-free and aligned with schema tables', () => {
    const manualDir = path.resolve(__dirname, '../prisma/manual');
    const incrementalSql = fs.readFileSync(path.join(manualDir, 'supabase-new-tables.sql'), 'utf8');
    const fullHardeningSql = fs.readFileSync(path.join(manualDir, 'supabase-hardening.sql'), 'utf8');

    expect(incrementalSql).toContain("'Achievement'");
    expect(incrementalSql).toContain("'Testimonial'");
    expect(incrementalSql).toContain('ENABLE ROW LEVEL SECURITY');
    expect(incrementalSql).toContain('app_runtime');
    expect(incrementalSql).not.toMatch(/\b(CREATE|ALTER)\s+ROLE\b/i);
    expect(incrementalSql).not.toMatch(/PASSWORD\s+/i);

    expect(fullHardeningSql).toContain("'Achievement'");
    expect(fullHardeningSql).toContain("'Testimonial'");
  });
});
