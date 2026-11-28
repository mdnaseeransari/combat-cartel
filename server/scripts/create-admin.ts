import 'dotenv/config';
import readline from 'node:readline';
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcryptjs';
import { Pool } from 'pg';
import { z } from 'zod';
import { PrismaClient } from '../src/generated/prisma/client';
import { assertSafeDbTarget, buildPgPoolConfig, getDbPoolOptionsFromEnv } from '../src/lib/dbConfig';
import { assertValidPassword, BCRYPT_COST } from '../src/lib/passwordPolicy';

const emailSchema = z.string().trim().toLowerCase().email('Invalid email address').max(254);

function getDatabaseUrl(): string {
  const url = process.env['DATABASE_URL'];
  if (!url || (!url.startsWith('postgresql://') && !url.startsWith('postgres://'))) {
    throw new Error('DATABASE_URL must be set to a postgresql:// URL');
  }
  return url;
}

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

function promptHidden(question: string): Promise<string> {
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

async function main() {
  if (!process.stdin.isTTY) {
    throw new Error('Interactive TTY is required to run create-admin safely');
  }

  const databaseUrl = getDatabaseUrl();
  assertSafeDbTarget(databaseUrl);

  const rawEmail = await promptText('Admin email: ');
  const parsedEmail = emailSchema.safeParse(rawEmail);
  if (!parsedEmail.success) {
    throw new Error(parsedEmail.error.issues[0]?.message ?? 'Invalid email');
  }
  const email = parsedEmail.data;

  const password = await promptHidden('Password (min 12 chars): ');
  assertValidPassword(password, email);

  const confirmPassword = await promptHidden('Confirm password: ');
  if (password !== confirmPassword) {
    throw new Error('Passwords do not match');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);

  const pool = new Pool(buildPgPoolConfig(databaseUrl, getDbPoolOptionsFromEnv()));
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  try {
    await prisma.adminUser.upsert({
      where: { email },
      update: {
        passwordHash,
        passwordChangedAt: new Date(),
      },
      create: {
        email,
        passwordHash,
      },
    });
    console.log(`Admin account created/updated for ${email}`);
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : 'Failed to create admin');
  process.exit(1);
});
