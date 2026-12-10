import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { PrismaClient } from '../src/generated/prisma/client';
import { assertSafeDbTarget, buildPgPoolConfig, getDbPoolOptionsFromEnv } from '../src/lib/dbConfig';
import { openingHoursSchema, statsSchema } from '../src/lib/siteContentTypes';

function getDatabaseUrl(): string {
  const url = process.env['DATABASE_URL'];
  if (!url || (!url.startsWith('postgresql://') && !url.startsWith('postgres://'))) {
    throw new Error('DATABASE_URL must be set to a postgresql:// URL');
  }
  return url;
}

const databaseUrl = getDatabaseUrl();
assertSafeDbTarget(databaseUrl);

const pool = new Pool(buildPgPoolConfig(databaseUrl, getDbPoolOptionsFromEnv()));
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const OPENING_HOURS = openingHoursSchema.parse([
  { day: 'Monday', open: '06:00', close: '21:30', isClosed: false },
  { day: 'Tuesday', open: '06:00', close: '21:30', isClosed: false },
  { day: 'Wednesday', open: '06:00', close: '21:30', isClosed: false },
  { day: 'Thursday', open: '06:00', close: '21:30', isClosed: false },
  { day: 'Friday', open: '06:00', close: '21:30', isClosed: false },
  { day: 'Saturday', open: '07:00', close: '19:00', isClosed: false },
  { day: 'Sunday', open: '00:00', close: '00:00', isClosed: true },
]);

const STATS = statsSchema.parse([
  { label: '[PLACEHOLDER] Active Mat Area', value: '0000', suffix: 'sq ft' },
  { label: '[PLACEHOLDER] Weekly Sessions', value: '00', suffix: '+' },
  { label: '[PLACEHOLDER] Coaching Disciplines', value: '05' },
]);

async function seedSiteSetting() {
  const data = {
    gymName: '[PLACEHOLDER] Combat Cartel',
    tagline: '[PLACEHOLDER] MMA & Combat Conditioning Gym',
    heroTitle: '[PLACEHOLDER] Train Like a Contender',
    heroSubtitle: '[PLACEHOLDER] Structured striking, grappling, and conditioning classes.',
    aboutText:
      '[PLACEHOLDER] Combat Cartel is an MMA and fighting gym built around disciplined coaching, technical fundamentals, and measurable progression.',
    phone: '+91 00000 00000',
    whatsappNumber: '910000000000',
    email: 'placeholder@example.com',
    address: '[PLACEHOLDER] 123 Placeholder Road, Example Nagar, Bengaluru 560001',
    mapEmbedUrl: null,
    instagramUrl: null,
    facebookUrl: null,
    youtubeUrl: null,
    openingHours: OPENING_HOURS,
    stats: STATS,
    heroImageUrl: '/placeholders/hero.svg',
    heroImagePublicId: null,
  };

  const existing = await prisma.siteSetting.findFirst({ select: { id: true } });
  if (existing) {
    await prisma.siteSetting.update({ where: { id: existing.id }, data });
  } else {
    await prisma.siteSetting.create({ data });
  }
}

async function seedHighlights() {
  const highlights = [
    {
      title: '[PLACEHOLDER] Structured Curriculum',
      text: '[PLACEHOLDER] Clear progression across striking, grappling, and conditioning.',
      sortOrder: 1,
    },
    {
      title: '[PLACEHOLDER] Small Coach-to-Athlete Ratios',
      text: '[PLACEHOLDER] Hands-on technical feedback in every session.',
      sortOrder: 2,
    },
    {
      title: '[PLACEHOLDER] Beginner Friendly Onboarding',
      text: '[PLACEHOLDER] Fundamental tracks designed for first-time fighters and fitness members.',
      sortOrder: 3,
    },
    {
      title: '[PLACEHOLDER] Dedicated Mat & Bag Zones',
      text: '[PLACEHOLDER] Purpose-built training surface for stand-up and ground work.',
      sortOrder: 4,
    },
    {
      title: '[PLACEHOLDER] Consistent Weekly Timetable',
      text: '[PLACEHOLDER] Morning and evening batches from Monday through Saturday.',
      sortOrder: 5,
    },
  ];

  await prisma.highlight.deleteMany();
  await prisma.highlight.createMany({ data: highlights });
}

async function seedClassTypes() {
  const classes = [
    {
      name: '[PLACEHOLDER] MMA',
      slug: 'mma',
      description: '[PLACEHOLDER] Integrated striking, cage wrestling, and ground transitions.',
      imageUrl: '/placeholders/class.svg',
      sortOrder: 1,
    },
    {
      name: '[PLACEHOLDER] Boxing',
      slug: 'boxing',
      description: '[PLACEHOLDER] Footwork, guard mechanics, combinations, and pad work.',
      imageUrl: '/placeholders/class.svg',
      sortOrder: 2,
    },
    {
      name: '[PLACEHOLDER] Muay Thai',
      slug: 'muay-thai',
      description: '[PLACEHOLDER] Eight-limb striking, clinch fundamentals, and timing drills.',
      imageUrl: '/placeholders/class.svg',
      sortOrder: 3,
    },
    {
      name: '[PLACEHOLDER] Wrestling & Grappling',
      slug: 'wrestling-grappling',
      description: '[PLACEHOLDER] Takedowns, positional control, escapes, and submissions.',
      imageUrl: '/placeholders/class.svg',
      sortOrder: 4,
    },
    {
      name: '[PLACEHOLDER] Conditioning',
      slug: 'conditioning',
      description: '[PLACEHOLDER] Combat-specific strength, anaerobic capacity, and mobility.',
      imageUrl: '/placeholders/class.svg',
      sortOrder: 5,
    },
  ];

  const bySlug = new Map<string, string>();
  for (const item of classes) {
    const record = await prisma.classType.upsert({
      where: { slug: item.slug },
      update: item,
      create: item,
      select: { id: true, slug: true },
    });
    bySlug.set(record.slug, record.id);
  }
  return bySlug;
}

async function seedTrainers() {
  const trainers = [
    {
      name: '[PLACEHOLDER] Coach One',
      title: '[PLACEHOLDER] Head MMA Coach',
      bio: '[PLACEHOLDER] Placeholder coach biography focused on fundamentals and ring IQ.',
      specialties: ['[PLACEHOLDER] MMA', '[PLACEHOLDER] Grappling'],
      achievements: ['[PLACEHOLDER] Regional MMA Champion', '[PLACEHOLDER] BJJ Brown Belt'],
      photoUrl: '/placeholders/trainer.svg',
      sortOrder: 1,
    },
    {
      name: '[PLACEHOLDER] Coach Two',
      title: '[PLACEHOLDER] Boxing Coach',
      bio: '[PLACEHOLDER] Placeholder coach biography focused on footwork and defense.',
      specialties: ['[PLACEHOLDER] Boxing', '[PLACEHOLDER] Pad Work'],
      achievements: ['[PLACEHOLDER] State Amateur Boxing Medalist'],
      photoUrl: '/placeholders/trainer.svg',
      sortOrder: 2,
    },
    {
      name: '[PLACEHOLDER] Coach Three',
      title: '[PLACEHOLDER] Muay Thai Coach',
      bio: '[PLACEHOLDER] Placeholder coach biography focused on clinch and kick technique.',
      specialties: ['[PLACEHOLDER] Muay Thai', '[PLACEHOLDER] Clinch'],
      achievements: ['[PLACEHOLDER] Certified Kru Coaching Credential'],
      photoUrl: '/placeholders/trainer.svg',
      sortOrder: 3,
    },
    {
      name: '[PLACEHOLDER] Coach Four',
      title: '[PLACEHOLDER] Strength & Conditioning Coach',
      bio: '[PLACEHOLDER] Placeholder coach biography focused on fighter conditioning.',
      specialties: ['[PLACEHOLDER] Conditioning', '[PLACEHOLDER] Mobility'],
      achievements: ['[PLACEHOLDER] Certified S&C Specialist'],
      photoUrl: '/placeholders/trainer.svg',
      sortOrder: 4,
    },
  ];

  await prisma.trainer.deleteMany();
  const created: Array<{ id: string; sortOrder: number }> = [];
  for (const trainer of trainers) {
    const record = await prisma.trainer.create({
      data: trainer,
      select: { id: true, sortOrder: true },
    });
    created.push(record);
  }
  return created;
}

async function seedScheduleSlots(
  classIds: Map<string, string>,
  trainers: Array<{ id: string; sortOrder: number }>,
) {
  const mmaId = classIds.get('mma');
  const boxingId = classIds.get('boxing');
  const muayThaiId = classIds.get('muay-thai');
  const grapplingId = classIds.get('wrestling-grappling');
  const conditioningId = classIds.get('conditioning');

  if (!mmaId || !boxingId || !muayThaiId || !grapplingId || !conditioningId) {
    throw new Error('Expected seeded class types were not found');
  }

  const trainer1 = trainers.find((t) => t.sortOrder === 1)?.id ?? null;
  const trainer2 = trainers.find((t) => t.sortOrder === 2)?.id ?? null;
  const trainer3 = trainers.find((t) => t.sortOrder === 3)?.id ?? null;
  const trainer4 = trainers.find((t) => t.sortOrder === 4)?.id ?? null;

  // dayOfWeek: 1 = Monday ... 6 = Saturday
  const slots = [
    { dayOfWeek: 1, startTime: '06:30', endTime: '07:30', classTypeId: conditioningId, trainerId: trainer4 },
    { dayOfWeek: 1, startTime: '18:30', endTime: '19:30', classTypeId: boxingId, trainerId: trainer2 },
    { dayOfWeek: 1, startTime: '19:45', endTime: '20:45', classTypeId: mmaId, trainerId: trainer1 },

    { dayOfWeek: 2, startTime: '06:30', endTime: '07:30', classTypeId: muayThaiId, trainerId: trainer3 },
    { dayOfWeek: 2, startTime: '18:30', endTime: '19:30', classTypeId: grapplingId, trainerId: trainer1 },
    { dayOfWeek: 2, startTime: '19:45', endTime: '20:45', classTypeId: conditioningId, trainerId: trainer4 },

    { dayOfWeek: 3, startTime: '06:30', endTime: '07:30', classTypeId: boxingId, trainerId: trainer2 },
    { dayOfWeek: 3, startTime: '18:30', endTime: '19:30', classTypeId: muayThaiId, trainerId: trainer3 },
    { dayOfWeek: 3, startTime: '19:45', endTime: '20:45', classTypeId: mmaId, trainerId: trainer1 },

    { dayOfWeek: 4, startTime: '06:30', endTime: '07:30', classTypeId: grapplingId, trainerId: trainer1 },
    { dayOfWeek: 4, startTime: '18:30', endTime: '19:30', classTypeId: boxingId, trainerId: trainer2 },
    { dayOfWeek: 4, startTime: '19:45', endTime: '20:45', classTypeId: conditioningId, trainerId: trainer4 },

    { dayOfWeek: 5, startTime: '06:30', endTime: '07:30', classTypeId: mmaId, trainerId: trainer1 },
    { dayOfWeek: 5, startTime: '18:30', endTime: '19:30', classTypeId: muayThaiId, trainerId: trainer3 },
    { dayOfWeek: 5, startTime: '19:45', endTime: '20:45', classTypeId: grapplingId, trainerId: trainer1 },

    { dayOfWeek: 6, startTime: '07:30', endTime: '09:00', classTypeId: mmaId, trainerId: trainer1 },
    { dayOfWeek: 6, startTime: '09:30', endTime: '10:30', classTypeId: conditioningId, trainerId: trainer4 },
  ];

  await prisma.scheduleSlot.deleteMany();
  await prisma.scheduleSlot.createMany({ data: slots });
}

async function seedPricingPlans() {
  const plans = [
    {
      name: 'Alternate-Day Coaching',
      priceInr: 3500,
      periodLabel: 'per month',
      description: 'Structured coaching on alternate days.',
      features: [
        '[PLACEHOLDER] Alternate-day access across listed batches',
        '[PLACEHOLDER] Coach-led technical drills',
        '[PLACEHOLDER] Beginner-friendly progression',
      ],
      isHighlighted: false,
      sortOrder: 1,
    },
    {
      name: 'Unlimited Training',
      priceInr: 5000,
      periodLabel: 'per month',
      description: 'Unlimited training daily Monday to Saturday.',
      features: [
        '[PLACEHOLDER] Daily training Monday to Saturday',
        '[PLACEHOLDER] Full access to all scheduled disciplines',
        '[PLACEHOLDER] Priority sparring & conditioning blocks',
      ],
      isHighlighted: true,
      sortOrder: 2,
    },
  ];

  await prisma.pricingPlan.deleteMany({
    where: {
      name: {
        notIn: plans.map((p) => p.name),
      },
    },
  });

  for (const plan of plans) {
    await prisma.pricingPlan.upsert({
      where: { name: plan.name },
      update: plan,
      create: plan,
    });
  }
}

async function seedGalleryImages() {
  const items = [
    { url: '/placeholders/gallery-1.svg', caption: '[PLACEHOLDER] Main mat floor', sortOrder: 1 },
    { url: '/placeholders/gallery-2.svg', caption: '[PLACEHOLDER] Heavy bag row', sortOrder: 2 },
    { url: '/placeholders/gallery-1.svg', caption: '[PLACEHOLDER] Evening boxing drills', sortOrder: 3 },
    { url: '/placeholders/gallery-2.svg', caption: '[PLACEHOLDER] Grappling fundamentals', sortOrder: 4 },
    { url: '/placeholders/gallery-1.svg', caption: '[PLACEHOLDER] Conditioning zone', sortOrder: 5 },
    { url: '/placeholders/gallery-2.svg', caption: '[PLACEHOLDER] Saturday open mat', sortOrder: 6 },
  ];

  await prisma.galleryImage.deleteMany();
  await prisma.galleryImage.createMany({ data: items });
}

async function seedGearItems() {
  const items = [
    {
      name: '[PLACEHOLDER] Training Gloves (12oz / 14oz)',
      description: '[PLACEHOLDER] Synthetic leather sparring and bag gloves.',
      priceInr: 2500,
      imageUrl: '/placeholders/gear.svg',
      isAvailable: true,
      sortOrder: 1,
    },
    {
      name: '[PLACEHOLDER] Hand Wraps (4.5m)',
      description: '[PLACEHOLDER] Semi-elastic cotton wraps for wrist and knuckle support.',
      priceInr: 450,
      imageUrl: '/placeholders/gear.svg',
      isAvailable: true,
      sortOrder: 2,
    },
    {
      name: '[PLACEHOLDER] Shin Guards',
      description: '[PLACEHOLDER] Contoured Muay Thai and MMA shin protection.',
      priceInr: 2200,
      imageUrl: '/placeholders/gear.svg',
      isAvailable: true,
      sortOrder: 3,
    },
    {
      name: '[PLACEHOLDER] Club Rashguard',
      description: '[PLACEHOLDER] Moisture-wicking grappling compression top.',
      priceInr: null,
      imageUrl: '/placeholders/gear.svg',
      isAvailable: true,
      sortOrder: 4,
    },
  ];

  await prisma.gearItem.deleteMany();
  await prisma.gearItem.createMany({ data: items });
}

async function seedAchievements() {
  const items = [
    {
      title: '[PLACEHOLDER] National Amateur Gold',
      description: '[PLACEHOLDER] Gold medal finish in regional amateur grappling tournament.',
      year: 2024,
      sortOrder: 1,
    },
    {
      title: '[PLACEHOLDER] Team Overall Trophy',
      description: '[PLACEHOLDER] Multiple podium finishes across state kickboxing bouts.',
      year: 2023,
      sortOrder: 2,
    },
    {
      title: '[PLACEHOLDER] Certified Coaching Roster',
      description: '[PLACEHOLDER] All head coaches hold competition and safety certifications.',
      year: 2022,
      sortOrder: 3,
    },
  ];

  await prisma.achievement.deleteMany();
  await prisma.achievement.createMany({ data: items });
}

async function seedTestimonials() {
  const items = [
    {
      name: '[PLACEHOLDER] Rohan Verma',
      detail: '[PLACEHOLDER] Member since 2024',
      quote:
        '[PLACEHOLDER] Coaches focus on fundamentals first, so even a beginner feels supported during pad rounds and sparring drills.',
      sortOrder: 1,
    },
    {
      name: '[PLACEHOLDER] Ananya Nair',
      detail: '[PLACEHOLDER] Morning Muay Thai batch',
      quote:
        '[PLACEHOLDER] Clean mats, clear weekly schedule, and structured progression that keeps every session challenging without rushing.',
      sortOrder: 2,
    },
    {
      name: '[PLACEHOLDER] Vikram Menon',
      detail: '[PLACEHOLDER] Evening MMA & Grappling',
      quote:
        '[PLACEHOLDER] Joined for conditioning and stayed for the technical wrestling and boxing coaching.',
      sortOrder: 3,
    },
  ];

  await prisma.testimonial.deleteMany();
  await prisma.testimonial.createMany({ data: items });
}

async function main() {
  await seedSiteSetting();
  await seedHighlights();
  await seedAchievements();
  await seedTestimonials();
  const classIds = await seedClassTypes();
  const trainers = await seedTrainers();
  await seedScheduleSlots(classIds, trainers);
  await seedPricingPlans();
  await seedGalleryImages();
  await seedGearItems();

  console.log('Seed completed successfully (no admin user created).');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error instanceof Error ? error.message : 'Unknown error');
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
