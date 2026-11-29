import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { Pool } from 'pg';
import {
  assertSafeDbTarget,
  buildPgPoolConfig,
  getDbPoolOptionsFromEnv,
} from '../src/lib/dbConfig';
import { decryptDumpBuffer, promptHidden } from './backup';

function promptText(question: string): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer);
    });
  });
}

function getRestoreDatabaseUrl(): string {
  const url = process.env['RESTORE_DATABASE_URL'];
  if (!url || (!url.startsWith('postgresql://') && !url.startsWith('postgres://'))) {
    throw new Error(
      'RESTORE_DATABASE_URL must be set in this terminal session (never read from .env files)',
    );
  }
  return url;
}

function resolveBackupFileArg(argv: readonly string[]): string {
  const fileArg = argv.slice(2).find((arg) => !arg.startsWith('--'));
  if (!fileArg) {
    throw new Error(
      'Usage: tsx scripts/restore.ts <path-to-backup.dump.enc> [--allow-remote-db]',
    );
  }
  const resolved = path.resolve(fileArg);
  if (!fs.existsSync(resolved)) {
    throw new Error(`Backup file not found: ${resolved}`);
  }
  return resolved;
}

async function assertEmptyPublicSchema(databaseUrl: string): Promise<void> {
  const pool = new Pool(buildPgPoolConfig(databaseUrl, getDbPoolOptionsFromEnv()));
  try {
    const result = await pool.query<{ table_count: number }>(
      "SELECT count(*)::int AS table_count FROM pg_tables WHERE schemaname = 'public'",
    );
    const count = result.rows[0]?.table_count ?? 0;
    if (count > 0) {
      throw new Error(
        `Destination public schema is NOT empty (found ${count} tables). Restore only into a NEW empty database.`,
      );
    }
  } finally {
    await pool.end();
  }
}

async function runCli(): Promise<void> {
  const backupFilePath = resolveBackupFileArg(process.argv);
  const targetDbUrl = getRestoreDatabaseUrl();
  assertSafeDbTarget(targetDbUrl, process.argv);

  await assertEmptyPublicSchema(targetDbUrl);

  const encryptedEnvelope = fs.readFileSync(backupFilePath);
  const passphrase = await promptHidden('Enter decryption passphrase: ');
  const decrypted = decryptDumpBuffer(encryptedEnvelope, passphrase);

  const confirmation = (
    await promptText(
      `Ready to restore ${decrypted.length} bytes into empty database. Type RESTORE to proceed: `,
    )
  ).trim();
  if (confirmation !== 'RESTORE') {
    throw new Error('Restore aborted by user');
  }

  const restoreResult = spawnSync(
    'pg_restore',
    ['--no-owner', '--no-privileges', '--exit-on-error', `--dbname=${targetDbUrl}`],
    {
      input: decrypted,
      encoding: 'utf8',
    },
  );

  if (restoreResult.error) {
    throw new Error(`Failed to execute pg_restore: ${restoreResult.error.message}`);
  }
  if (restoreResult.status !== 0) {
    const errText = restoreResult.stderr?.trim() || 'pg_restore failed';
    throw new Error(errText);
  }

  console.log('Database restore completed cleanly.');
}

if (require.main === module) {
  runCli().catch((error) => {
    console.error('Restore failed:', error instanceof Error ? error.message : 'Unknown error');
    process.exitCode = 1;
  });
}
