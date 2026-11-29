import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { parseDatabaseHost } from '../src/lib/dbConfig';

export const MAGIC_HEADER = Buffer.from('CCBKUP01', 'ascii');
export const FORMAT_VERSION = 1;
export const SALT_LENGTH = 16;
export const IV_LENGTH = 12;
export const AUTH_TAG_LENGTH = 16;
export const HEADER_LENGTH =
  MAGIC_HEADER.length + 1 + SALT_LENGTH + IV_LENGTH + AUTH_TAG_LENGTH;
export const MIN_PASSPHRASE_LENGTH = 12;

const SCRYPT_OPTIONS: crypto.ScryptOptions = {
  N: 16384,
  r: 8,
  p: 1,
};

export function promptHidden(question: string): Promise<string> {
  return new Promise((resolve) => {
    const stdin = process.stdin;
    const stdout = process.stdout;
    stdout.write(question);

    let input = '';
    const wasRaw = stdin.isRaw;

    if (stdin.isTTY && typeof stdin.setRawMode === 'function') {
      stdin.setRawMode(true);
    }
    stdin.resume();
    stdin.setEncoding('utf8');

    const cleanup = () => {
      stdin.removeListener('data', onData);
      if (stdin.isTTY && typeof stdin.setRawMode === 'function') {
        stdin.setRawMode(Boolean(wasRaw));
      }
      stdin.pause();
    };

    const onData = (chunk: string) => {
      for (const ch of chunk) {
        if (ch === '\r' || ch === '\n') {
          stdout.write('\n');
          cleanup();
          resolve(input);
          return;
        }
        if (ch === '\u0003') {
          stdout.write('\n');
          cleanup();
          process.exit(130);
        }
        if (ch === '\u007f' || ch === '\b') {
          if (input.length > 0) {
            input = input.slice(0, -1);
          }
          continue;
        }
        input += ch;
      }
    };

    stdin.on('data', onData);
  });
}

function resolveWithExistingRealpath(targetPath: string): string {
  const absolute = path.resolve(targetPath);
  const missingSegments: string[] = [];
  let cursor = absolute;

  while (!fs.existsSync(cursor)) {
    const parent = path.dirname(cursor);
    if (parent === cursor) {
      return absolute;
    }
    missingSegments.unshift(path.basename(cursor));
    cursor = parent;
  }

  return path.join(fs.realpathSync(cursor), ...missingSegments);
}

/**
 * Ensures the backup directory is not inside the repository working tree.
 */
export function assertDirectoryOutsideRepo(backupDir: string, repoRoot: string): string {
  if (!backupDir || backupDir.trim() === '') {
    throw new Error('BACKUP_DIR is required and must point to a private directory outside the repository');
  }

  const realRoot = resolveWithExistingRealpath(repoRoot);
  const realTarget = resolveWithExistingRealpath(backupDir);

  const normalizedRoot = process.platform === 'win32' ? realRoot.toLowerCase() : realRoot;
  const normalizedTarget = process.platform === 'win32' ? realTarget.toLowerCase() : realTarget;

  const relative = path.relative(normalizedRoot, normalizedTarget);
  const isInside =
    relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));

  if (isInside) {
    throw new Error(
      `Refusing to write backups inside the repository ("${realTarget}"). Set BACKUP_DIR to a private folder outside "${realRoot}".`,
    );
  }

  return realTarget;
}

export function buildBackupFileName(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = [
    date.getUTCFullYear(),
    pad(date.getUTCMonth() + 1),
    pad(date.getUTCDate()),
    '-',
    pad(date.getUTCHours()),
    pad(date.getUTCMinutes()),
    pad(date.getUTCSeconds()),
  ].join('');
  return `combat-cartel-${stamp}Z.dump.enc`;
}

/**
 * Encrypts a backup buffer with AES-256-GCM using a key derived from passphrase via scrypt.
 */
export function encryptDumpBuffer(plaintext: Buffer, passphrase: string): Buffer {
  if (passphrase.length < MIN_PASSPHRASE_LENGTH) {
    throw new Error(`Backup passphrase must be at least ${MIN_PASSPHRASE_LENGTH} characters long`);
  }

  const salt = crypto.randomBytes(SALT_LENGTH);
  const iv = crypto.randomBytes(IV_LENGTH);
  const key = crypto.scryptSync(passphrase, salt, 32, SCRYPT_OPTIONS);

  try {
    const versionBuf = Buffer.from([FORMAT_VERSION]);
    const aad = Buffer.concat([MAGIC_HEADER, versionBuf]);
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
    cipher.setAAD(aad);

    const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
    const authTag = cipher.getAuthTag();

    return Buffer.concat([MAGIC_HEADER, versionBuf, salt, iv, authTag, encrypted]);
  } finally {
    key.fill(0);
  }
}

/**
 * Decrypts and authenticates an AES-256-GCM backup buffer created by encryptDumpBuffer.
 */
export function decryptDumpBuffer(envelope: Buffer, passphrase: string): Buffer {
  if (envelope.length < HEADER_LENGTH) {
    throw new Error('Encrypted backup file is corrupted or truncated');
  }

  const magic = envelope.subarray(0, MAGIC_HEADER.length);
  if (!magic.equals(MAGIC_HEADER)) {
    throw new Error('Invalid backup file header');
  }

  const versionOffset = MAGIC_HEADER.length;
  const version = envelope.readUInt8(versionOffset);
  if (version !== FORMAT_VERSION) {
    throw new Error(`Unsupported backup format version: ${version}`);
  }

  const saltStart = versionOffset + 1;
  const ivStart = saltStart + SALT_LENGTH;
  const tagStart = ivStart + IV_LENGTH;
  const dataStart = tagStart + AUTH_TAG_LENGTH;

  const salt = envelope.subarray(saltStart, ivStart);
  const iv = envelope.subarray(ivStart, tagStart);
  const authTag = envelope.subarray(tagStart, dataStart);
  const ciphertext = envelope.subarray(dataStart);

  const key = crypto.scryptSync(passphrase, salt, 32, SCRYPT_OPTIONS);
  try {
    const aad = Buffer.concat([magic, Buffer.from([version])]);
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAAD(aad);
    decipher.setAuthTag(authTag);

    return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  } finally {
    key.fill(0);
  }
}

function getBackupDatabaseUrl(): string {
  const url = process.env['BACKUP_DATABASE_URL'];
  if (!url || (!url.startsWith('postgresql://') && !url.startsWith('postgres://'))) {
    throw new Error(
      'BACKUP_DATABASE_URL must be set in this terminal session (never read from .env files)',
    );
  }
  return url;
}

async function runCli(): Promise<void> {
  const dbUrl = getBackupDatabaseUrl();
  const hostname = parseDatabaseHost(dbUrl);
  const repoRoot = path.resolve(__dirname, '../..');
  const backupDir = assertDirectoryOutsideRepo(process.env['BACKUP_DIR'] ?? '', repoRoot);

  console.log(`Target backup host: ${hostname}`);
  console.log(`Output directory:   ${backupDir}`);

  const passphrase = await promptHidden(
    `Enter encryption passphrase (min ${MIN_PASSPHRASE_LENGTH} chars): `,
  );
  if (passphrase.length < MIN_PASSPHRASE_LENGTH) {
    throw new Error(`Passphrase must be at least ${MIN_PASSPHRASE_LENGTH} characters long`);
  }
  const confirm = await promptHidden('Confirm encryption passphrase: ');
  if (passphrase !== confirm) {
    throw new Error('Passphrases do not match');
  }

  const dumpResult = spawnSync(
    'pg_dump',
    ['--format=custom', '--no-owner', '--no-privileges', `--dbname=${dbUrl}`],
    {
      encoding: 'buffer',
      maxBuffer: 512 * 1024 * 1024,
    },
  );

  if (dumpResult.error) {
    throw new Error(`Failed to execute pg_dump: ${dumpResult.error.message}`);
  }
  if (dumpResult.status !== 0) {
    const errText = dumpResult.stderr?.toString('utf8').trim() || 'pg_dump failed';
    throw new Error(errText);
  }

  const dumpBuffer = dumpResult.stdout;
  if (!dumpBuffer || dumpBuffer.length === 0) {
    throw new Error('pg_dump returned empty output');
  }

  fs.mkdirSync(backupDir, { recursive: true });
  const encrypted = encryptDumpBuffer(dumpBuffer, passphrase);
  const outPath = path.join(backupDir, buildBackupFileName());
  fs.writeFileSync(outPath, encrypted, { mode: 0o600, flag: 'wx' });

  console.log(`Encrypted backup written: ${outPath} (${encrypted.length} bytes)`);
}

if (require.main === module) {
  runCli().catch((error) => {
    console.error('Backup failed:', error instanceof Error ? error.message : 'Unknown error');
    process.exitCode = 1;
  });
}
