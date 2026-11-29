import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { PrismaClient } from '../src/generated/prisma/client';
import { assertSafeDbTarget, buildPgPoolConfig, getDbPoolOptionsFromEnv } from '../src/lib/dbConfig';
import { openingHoursSchema, statsSchema } from '../src/lib/siteContentTypes';

export interface BootstrapPricingPlanInput {
  name: string;
  priceInr: number;
  periodLabel: string;
  description: string;
  features: string[];
  isHighlighted: boolean;
  sortOrder: number;
  isActive: boolean;
}

export interface BootstrapSiteSettingInput {
  gymName: string;
  tagline: string;
  heroTitle: string;
  heroSubtitle: string;
  aboutText: string;
  phone: string;
  whatsappNumber: string;
  email: string | null;
  address: string;
  mapEmbedUrl: string | null;
  instagramUrl: string | null;
  facebookUrl: string | null;
  youtubeUrl: string | null;
  openingHours: ReturnType<typeof openingHoursSchema.parse>;
  stats: ReturnType<typeof statsSchema.parse>;
  heroImageUrl: string;
  heroImagePublicId: string | null;
}

export interface BootstrapDbClient {
  siteSetting: {
    findFirst: (args: { select: { id: true } }) => Promise<{ id: string } | null>;
    create: (args: { data: BootstrapSiteSettingInput }) => Promise<unknown>;
  };
  pricingPlan: {
    findUnique: (args: {
      where: { name: string };
      select: { id: true };
    }) => Promise<{ id: string } | null>;
    create: (args: { data: BootstrapPricingPlanInput }) => Promise<unknown>;
  };
}

export interface BootstrapResult {
  siteSettingCreated: boolean;
  pricingPlansCreated: string[];
  pricingPlansSkipped: string[];
}

const DEFAULT_OPENING_HOURS = openingHoursSchema.parse([
  { day: 'Monday', open: '06:00', close: '21:30', isClosed: false },
  { day: 'Tuesday', open: '06:00', close: '21:30', isClosed: false },
  { day: 'Wednesday', open: '06:00', close: '21:30', isClosed: false },
  { day: 'Thursday', open: '06:00', close: '21:30', isClosed: false },
  { day: 'Friday', open: '06:00', close: '21:30', isClosed: false },
  { day: 'Saturday', open: '07:00', close: '19:00', isClosed: false },
  { day: 'Sunday', open: '00:00', close: '00:00', isClosed: true },
]);

const DEFAULT_STATS = statsSchema.parse([
  { label: '[PLACEHOLDER] Training Days / Week', value: '6' },
  { label: '[PLACEHOLDER] Core Disciplines', value: '05' },
  { label: '[PLACEHOLDER] Trial Class', value: 'Free' },
]);

export const BOOTSTRAP_SITE_SETTING: BootstrapSiteSettingInput = {
  gymName: 'Combat Cartel',
  tagline: '[PLACEHOLDER] Replace tagline in Admin > Site Settings',
  heroTitle: 'Combat Cartel',
  heroSubtitle: '[PLACEHOLDER] Replace hero subtitle in Admin > Site Settings.',
  aboutText:
    '[PLACEHOLDER] Replace this gym overview in Admin > Site Settings before launching publicly.',
  phone: '+91 90000 00000',
  whatsappNumber: '919000000000',
  email: 'contact@example.com',
  address: '[PLACEHOLDER] Gym address — replace in Admin > Site Settings',
  mapEmbedUrl: null,
  instagramUrl: null,
  facebookUrl: null,
  youtubeUrl: null,
  openingHours: DEFAULT_OPENING_HOURS,
  stats: DEFAULT_STATS,
  heroImageUrl: '/placeholders/hero.svg',
  heroImagePublicId: null,
};

export const BOOTSTRAP_PRICING_PLANS: readonly BootstrapPricingPlanInput[] = [
  {
    name: 'Alternate-Day Coaching',
    priceInr: 3500,
    periodLabel: 'per month',
    description: 'Structured alternate-day coaching across scheduled sessions.',
    features: [
      'Alternate-day access across listed training batches',
      'Coach-led striking, grappling, and fundamentals',
      'Suitable for beginners and experienced athletes',
    ],
    isHighlighted: false,
    sortOrder: 1,
    isActive: true,
  },
  {
    name: 'Unlimited Training',
    priceInr: 5000,
    periodLabel: 'per month',
    description: 'Unlimited training daily Monday to Saturday.',
    features: [
      'Daily training Monday to Saturday across all disciplines',
      'Full access to morning and evening sessions',
      'Conditioning and technical sparring blocks included',
    ],
    isHighlighted: true,
    sortOrder: 2,
    isActive: true,
  },
];

function getDatabaseUrl(): string {
  const url = process.env['DATABASE_URL'];
  if (!url || (!url.startsWith('postgresql://') && !url.startsWith('postgres://'))) {
    throw new Error('DATABASE_URL must be set to a postgresql:// URL');
  }
  return url;
}

/**
 * Inserts only the minimal baseline SiteSetting and pricing plans when absent.
 * Never overwrites existing rows and never creates admin or personal data.
 */
export async function bootstrapProductionData(db: BootstrapDbClient): Promise<BootstrapResult> {
  const existingSetting = await db.siteSetting.findFirst({ select: { id: true } });
  let siteSettingCreated = false;
  if (!existingSetting) {
    await db.siteSetting.create({ data: BOOTSTRAP_SITE_SETTING });
    siteSettingCreated = true;
  }

  const pricingPlansCreated: string[] = [];
  const pricingPlansSkipped: string[] = [];

  for (const plan of BOOTSTRAP_PRICING_PLANS) {
    const existingPlan = await db.pricingPlan.findUnique({
      where: { name: plan.name },
      select: { id: true },
    });
    if (existingPlan) {
      pricingPlansSkipped.push(plan.name);
    } else {
      await db.pricingPlan.create({ data: plan });
      pricingPlansCreated.push(plan.name);
    }
  }

  return {
    siteSettingCreated,
    pricingPlansCreated,
    pricingPlansSkipped,
  };
}

async function runCli(): Promise<void> {
  const databaseUrl = getDatabaseUrl();
  assertSafeDbTarget(databaseUrl, process.argv);

  const pool = new Pool(buildPgPoolConfig(databaseUrl, getDbPoolOptionsFromEnv()));
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  try {
    const result = await bootstrapProductionData(prisma);
    console.log(
      `Bootstrap complete: siteSetting=${result.siteSettingCreated ? 'created' : 'kept existing'}, plansCreated=${result.pricingPlansCreated.length}, plansSkipped=${result.pricingPlansSkipped.length}.`,
    );
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

if (require.main === module) {
  runCli().catch((error) => {
    console.error('Bootstrap failed:', error instanceof Error ? error.message : 'Unknown error');
    process.exitCode = 1;
  });
}
