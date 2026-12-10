import { Writable } from 'node:stream';
import bcrypt from 'bcryptjs';
import pino from 'pino';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';

const TEST_HASH_PEPPER = 'test-only-fake-hash-pepper-0000000000000000';
const TEST_CLOUD_NAME = 'test-cloud';
const TEST_FOLDER = 'combat-cartel-test';

vi.hoisted(() => {
  process.env['NODE_ENV'] = 'test';
  process.env['PORT'] = '4000';
  process.env['DATABASE_URL'] = 'postgresql://test:test@localhost:5432/test_db';
  process.env['CLIENT_ORIGIN'] = 'http://localhost:5173';
  process.env['ALLOWED_HOSTS'] = '127.0.0.1,localhost:4000';
  process.env['TRUST_PROXY_HOPS'] = '0';
  process.env['HASH_PEPPER'] = 'test-only-fake-hash-pepper-0000000000000000';
  process.env['CLOUDINARY_FOLDER'] = 'combat-cartel-test';
});

import { createApp, type AppDatabase } from '../src/app';
import { createCloudinaryUploader, type ImageUploader } from '../src/lib/cloudinary';
import type {
  AdminAchievementRecord,
  AdminClassTypeRecord,
  AdminGalleryImageRecord,
  AdminGearItemRecord,
  AdminHighlightRecord,
  AdminPricingPlanRecord,
  AdminScheduleSlotRecord,
  AdminSiteSettingRecord,
  AdminTestimonialRecord,
  AdminTrainerRecord,
} from '../src/services/adminContent.service';
import type { AdminEnquiryRow, AdminTrialBookingRow } from '../src/services/adminLeads.service';

const CUID_CLASS_1 = 'c000000000000000000000101';
const CUID_CLASS_2 = 'c000000000000000000000102';
const CUID_TRAINER_1 = 'c000000000000000000000201';
const CUID_HIGHLIGHT_1 = 'c000000000000000000000301';
const CUID_HIGHLIGHT_2 = 'c000000000000000000000302';
const CUID_ACHIEVEMENT_1 = 'c000000000000000000000701';
const CUID_ACHIEVEMENT_2 = 'c000000000000000000000702';
const CUID_TESTIMONIAL_1 = 'c000000000000000000000801';
const CUID_TESTIMONIAL_2 = 'c000000000000000000000802';
const CUID_SLOT_1 = 'c000000000000000000000401';
const CUID_TRIAL_1 = 'c000000000000000000000501';
const CUID_ENQUIRY_1 = 'c000000000000000000000601';

const VALID_PNG_BYTES = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);
const VALID_JPEG_BYTES = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);
const VALID_WEBP_BYTES = Buffer.concat([
  Buffer.from('RIFF', 'ascii'),
  Buffer.from([0x24, 0x00, 0x00, 0x00]),
  Buffer.from('WEBP', 'ascii'),
  Buffer.from('VP8 ', 'ascii'),
]);
const VALID_GIF_BYTES = Buffer.from('GIF89a\x01\x00\x01\x00', 'ascii');
const SVG_BYTES = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>', 'utf8');

function createInMemoryAdminDb() {
  const admin = {
    id: 'adm_1',
    email: 'owner@combatcartel.test',
    passwordHash: bcrypt.hashSync('Correct-Test-Passphrase-99!', 4),
  };
  const sessions = new Map<
    string,
    { id: string; adminId: string; tokenHash: string; lastSeenAt: Date; expiresAt: Date }
  >();
  let seq = 1000;
  const nextCuid = () => {
    seq += 1;
    return `c00000000000000000000${seq}`;
  };

  let settings: AdminSiteSettingRecord = {
    id: 'c000000000000000000000001',
    gymName: '[PLACEHOLDER] Combat Cartel',
    tagline: '[PLACEHOLDER] MMA Gym',
    heroTitle: '[PLACEHOLDER] Train',
    heroSubtitle: '[PLACEHOLDER] Subtitle',
    aboutText: '[PLACEHOLDER] About the gym in detail.',
    phone: '+91 00000 00000',
    whatsappNumber: '910000000000',
    email: 'placeholder@example.com',
    address: '[PLACEHOLDER] 123 Road, Bengaluru',
    mapEmbedUrl: null,
    instagramUrl: null,
    facebookUrl: null,
    youtubeUrl: null,
    openingHours: [{ day: 'Monday', open: '06:00', close: '21:30', isClosed: false }],
    stats: [{ label: '[PLACEHOLDER] Mats', value: '00' }],
    heroImageUrl: '/placeholders/hero.svg',
    heroImagePublicId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const highlights = new Map<string, AdminHighlightRecord>([
    [
      CUID_HIGHLIGHT_1,
      {
        id: CUID_HIGHLIGHT_1,
        title: '[PLACEHOLDER] Highlight 1',
        text: '[PLACEHOLDER] Highlight text 1',
        sortOrder: 1,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ],
    [
      CUID_HIGHLIGHT_2,
      {
        id: CUID_HIGHLIGHT_2,
        title: '[PLACEHOLDER] Highlight 2',
        text: '[PLACEHOLDER] Highlight text 2',
        sortOrder: 2,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ],
  ]);

  const achievements = new Map<string, AdminAchievementRecord>([
    [
      CUID_ACHIEVEMENT_1,
      {
        id: CUID_ACHIEVEMENT_1,
        title: '[PLACEHOLDER] National Gold',
        description: '[PLACEHOLDER] Amateur MMA Gold',
        year: 2024,
        sortOrder: 1,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ],
    [
      CUID_ACHIEVEMENT_2,
      {
        id: CUID_ACHIEVEMENT_2,
        title: '[PLACEHOLDER] Team Trophy',
        description: null,
        year: 2023,
        sortOrder: 2,
        isActive: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ],
  ]);

  const testimonials = new Map<string, AdminTestimonialRecord>([
    [
      CUID_TESTIMONIAL_1,
      {
        id: CUID_TESTIMONIAL_1,
        name: '[PLACEHOLDER] Rohan',
        detail: 'Member since 2024',
        quote: '[PLACEHOLDER] Great structured classes with attentive coaching.',
        sortOrder: 1,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ],
    [
      CUID_TESTIMONIAL_2,
      {
        id: CUID_TESTIMONIAL_2,
        name: '[PLACEHOLDER] Mira',
        detail: null,
        quote: '[PLACEHOLDER] Friendly beginner track and clean mats.',
        sortOrder: 2,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ],
  ]);

  const classes = new Map<string, AdminClassTypeRecord>([
    [
      CUID_CLASS_1,
      {
        id: CUID_CLASS_1,
        name: 'MMA',
        slug: 'mma',
        description: '[PLACEHOLDER] Mixed martial arts training.',
        imageUrl: `https://res.cloudinary.com/${TEST_CLOUD_NAME}/image/upload/v1/${TEST_FOLDER}/oldimg.jpg`,
        imagePublicId: `${TEST_FOLDER}/oldimg`,
        sortOrder: 1,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ],
    [
      CUID_CLASS_2,
      {
        id: CUID_CLASS_2,
        name: 'Boxing',
        slug: 'boxing',
        description: '[PLACEHOLDER] Boxing training.',
        imageUrl: '/placeholders/class.svg',
        imagePublicId: null,
        sortOrder: 2,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ],
  ]);

  const trainers = new Map<string, AdminTrainerRecord>([
    [
      CUID_TRAINER_1,
      {
        id: CUID_TRAINER_1,
        name: '[PLACEHOLDER] Coach One',
        title: '[PLACEHOLDER] Head Coach',
        bio: '[PLACEHOLDER] Bio text.',
        specialties: ['MMA'],
        achievements: ['[PLACEHOLDER] State Champion'],
        photoUrl: '/placeholders/trainer.svg',
        photoPublicId: null,
        sortOrder: 1,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ],
  ]);

  const slots = new Map<string, AdminScheduleSlotRecord>([
    [
      CUID_SLOT_1,
      {
        id: CUID_SLOT_1,
        classTypeId: CUID_CLASS_1,
        trainerId: CUID_TRAINER_1,
        dayOfWeek: 1,
        startTime: '06:30',
        endTime: '07:30',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ],
  ]);

  const pricing = new Map<string, AdminPricingPlanRecord>();
  const gallery = new Map<string, AdminGalleryImageRecord>();
  const gear = new Map<string, AdminGearItemRecord>();

  const trialBookings = new Map<string, AdminTrialBookingRow>([
    [
      CUID_TRIAL_1,
      {
        id: CUID_TRIAL_1,
        name: 'Lead One',
        phone: '+919876543210',
        email: 'lead1@example.com',
        classTypeId: CUID_CLASS_1,
        preferredDate: new Date('2026-12-01T00:00:00.000Z'),
        message: 'Interested in MMA',
        consent: true,
        status: 'NEW',
        createdAt: new Date('2026-11-28T10:00:00.000Z'),
        updatedAt: new Date('2026-11-28T10:00:00.000Z'),
        classType: { id: CUID_CLASS_1, name: 'MMA' },
      },
    ],
  ]);

  const enquiries = new Map<string, AdminEnquiryRow>([
    [
      CUID_ENQUIRY_1,
      {
        id: CUID_ENQUIRY_1,
        name: 'Enquiry One',
        phone: '+919876543211',
        email: null,
        message: 'What are the morning batch timings?',
        consent: true,
        status: 'NEW',
        createdAt: new Date('2026-10-01T10:00:00.000Z'),
        updatedAt: new Date('2026-10-01T10:00:00.000Z'),
      },
    ],
  ]);

  const db: AppDatabase = {
    siteSetting: {
      findFirst: vi.fn(async () => settings) as AppDatabase['siteSetting']['findFirst'],
      create: vi.fn(async ({ data }) => {
        settings = { ...settings, ...data, updatedAt: new Date() };
        return settings;
      }),
      update: vi.fn(async ({ data }) => {
        settings = { ...settings, ...data, updatedAt: new Date() };
        return settings;
      }),
    },
    highlight: {
      findMany: vi.fn(async () =>
        Array.from(highlights.values()).sort((a, b) => a.sortOrder - b.sortOrder),
      ) as AppDatabase['highlight']['findMany'],
      findUnique: vi.fn(async ({ where }) => highlights.get(where.id) ?? null),
      findFirst: vi.fn(async () => {
        const sorted = Array.from(highlights.values()).sort((a, b) => b.sortOrder - a.sortOrder);
        return sorted[0] ? { sortOrder: sorted[0].sortOrder } : null;
      }),
      create: vi.fn(async ({ data }) => {
        const id = nextCuid();
        const rec: AdminHighlightRecord = {
          id,
          ...data,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        highlights.set(id, rec);
        return rec;
      }),
      update: vi.fn(async ({ where, data }) => {
        const existing = highlights.get(where.id)!;
        const updated = { ...existing, ...data, updatedAt: new Date() };
        highlights.set(where.id, updated);
        return updated;
      }),
      delete: vi.fn(async ({ where }) => {
        const existing = highlights.get(where.id)!;
        highlights.delete(where.id);
        return existing;
      }),
    },
    achievement: {
      findMany: vi.fn(async () =>
        Array.from(achievements.values()).sort((a, b) => a.sortOrder - b.sortOrder),
      ) as AppDatabase['achievement']['findMany'],
      findUnique: vi.fn(async ({ where }) => achievements.get(where.id) ?? null),
      findFirst: vi.fn(async () => {
        const sorted = Array.from(achievements.values()).sort((a, b) => b.sortOrder - a.sortOrder);
        return sorted[0] ? { sortOrder: sorted[0].sortOrder } : null;
      }),
      create: vi.fn(async ({ data }) => {
        const id = nextCuid();
        const rec: AdminAchievementRecord = {
          id,
          ...data,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        achievements.set(id, rec);
        return rec;
      }),
      update: vi.fn(async ({ where, data }) => {
        const existing = achievements.get(where.id)!;
        const updated = { ...existing, ...data, updatedAt: new Date() };
        achievements.set(where.id, updated);
        return updated;
      }),
      delete: vi.fn(async ({ where }) => {
        const existing = achievements.get(where.id)!;
        achievements.delete(where.id);
        return existing;
      }),
    },
    testimonial: {
      findMany: vi.fn(async () =>
        Array.from(testimonials.values()).sort((a, b) => a.sortOrder - b.sortOrder),
      ) as AppDatabase['testimonial']['findMany'],
      findUnique: vi.fn(async ({ where }) => testimonials.get(where.id) ?? null),
      findFirst: vi.fn(async () => {
        const sorted = Array.from(testimonials.values()).sort((a, b) => b.sortOrder - a.sortOrder);
        return sorted[0] ? { sortOrder: sorted[0].sortOrder } : null;
      }),
      create: vi.fn(async ({ data }) => {
        const id = nextCuid();
        const rec: AdminTestimonialRecord = {
          id,
          ...data,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        testimonials.set(id, rec);
        return rec;
      }),
      update: vi.fn(async ({ where, data }) => {
        const existing = testimonials.get(where.id)!;
        const updated = { ...existing, ...data, updatedAt: new Date() };
        testimonials.set(where.id, updated);
        return updated;
      }),
      delete: vi.fn(async ({ where }) => {
        const existing = testimonials.get(where.id)!;
        testimonials.delete(where.id);
        return existing;
      }),
    },
    classType: {
      findMany: vi.fn(async () =>
        Array.from(classes.values()).sort((a, b) => a.sortOrder - b.sortOrder),
      ) as AppDatabase['classType']['findMany'],
      findUnique: vi.fn(async ({ where }) => classes.get(where.id) ?? null),
      findFirst: vi.fn(async (args) => {
        if (args.where && 'slug' in args.where) {
          const slug = args.where['slug'];
          const notId = (args.where['id'] as { not?: string } | undefined)?.not;
          for (const cls of classes.values()) {
            if (cls.slug === slug && cls.id !== notId) {
              return { id: cls.id };
            }
          }
          return null;
        }
        const sorted = Array.from(classes.values()).sort((a, b) => b.sortOrder - a.sortOrder);
        return sorted[0] ? { sortOrder: sorted[0].sortOrder } : null;
      }),
      create: vi.fn(async ({ data }) => {
        const id = nextCuid();
        const rec: AdminClassTypeRecord = {
          id,
          ...data,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        classes.set(id, rec);
        return rec;
      }),
      update: vi.fn(async ({ where, data }) => {
        const existing = classes.get(where.id)!;
        const updated = { ...existing, ...data, updatedAt: new Date() };
        classes.set(where.id, updated);
        return updated;
      }),
      delete: vi.fn(async ({ where }) => {
        const existing = classes.get(where.id)!;
        classes.delete(where.id);
        return existing;
      }),
    },
    trainer: {
      findMany: vi.fn(async () =>
        Array.from(trainers.values()).sort((a, b) => a.sortOrder - b.sortOrder),
      ) as AppDatabase['trainer']['findMany'],
      findUnique: vi.fn(async ({ where }) => trainers.get(where.id) ?? null),
      findFirst: vi.fn(async () => {
        const sorted = Array.from(trainers.values()).sort((a, b) => b.sortOrder - a.sortOrder);
        return sorted[0] ? { sortOrder: sorted[0].sortOrder } : null;
      }),
      create: vi.fn(async ({ data }) => {
        const id = nextCuid();
        const rec: AdminTrainerRecord = {
          id,
          ...data,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        trainers.set(id, rec);
        return rec;
      }),
      update: vi.fn(async ({ where, data }) => {
        const existing = trainers.get(where.id)!;
        const updated = { ...existing, ...data, updatedAt: new Date() };
        trainers.set(where.id, updated);
        return updated;
      }),
      delete: vi.fn(async ({ where }) => {
        const existing = trainers.get(where.id)!;
        trainers.delete(where.id);
        return existing;
      }),
    },
    scheduleSlot: {
      findMany: vi.fn(async (args) => {
        const where = (args as { where?: Record<string, unknown> }).where ?? {};
        return Array.from(slots.values())
          .filter((slot) => {
            if (where['trainerId'] && slot.trainerId !== where['trainerId']) return false;
            if (where['dayOfWeek'] !== undefined && slot.dayOfWeek !== where['dayOfWeek']) {
              return false;
            }
            const notId = (where['id'] as { not?: string } | undefined)?.not;
            if (notId && slot.id === notId) return false;
            return true;
          })
          .map((slot) => ({
            ...slot,
            classType: { id: slot.classTypeId, name: classes.get(slot.classTypeId)?.name ?? '' },
            trainer: slot.trainerId
              ? { id: slot.trainerId, name: trainers.get(slot.trainerId)?.name ?? '' }
              : null,
          }));
      }) as AppDatabase['scheduleSlot']['findMany'],
      findUnique: vi.fn(async ({ where }) => slots.get(where.id) ?? null),
      count: vi.fn(async ({ where }) => {
        let c = 0;
        for (const slot of slots.values()) {
          if (slot.classTypeId === where.classTypeId) c += 1;
        }
        return c;
      }),
      create: vi.fn(async ({ data }) => {
        const id = nextCuid();
        const rec: AdminScheduleSlotRecord = {
          id,
          ...data,
          createdAt: new Date(),
          updatedAt: new Date(),
          classType: { id: data.classTypeId, name: classes.get(data.classTypeId)?.name ?? '' },
          trainer: data.trainerId
            ? { id: data.trainerId, name: trainers.get(data.trainerId)?.name ?? '' }
            : null,
        };
        slots.set(id, rec);
        return rec;
      }),
      update: vi.fn(async ({ where, data }) => {
        const existing = slots.get(where.id)!;
        const updated = { ...existing, ...data, updatedAt: new Date() };
        slots.set(where.id, updated);
        return updated;
      }),
      delete: vi.fn(async ({ where }) => {
        const existing = slots.get(where.id)!;
        slots.delete(where.id);
        return existing;
      }),
    },
    pricingPlan: {
      findMany: vi.fn(async () => Array.from(pricing.values())) as AppDatabase['pricingPlan']['findMany'],
      findUnique: vi.fn(async ({ where }) => pricing.get(where.id) ?? null),
      findFirst: vi.fn(async () => null),
      create: vi.fn(async ({ data }) => {
        const id = nextCuid();
        const rec: AdminPricingPlanRecord = { id, ...data, createdAt: new Date(), updatedAt: new Date() };
        pricing.set(id, rec);
        return rec;
      }),
      update: vi.fn(async ({ where, data }) => {
        const existing = pricing.get(where.id)!;
        const updated = { ...existing, ...data, updatedAt: new Date() };
        pricing.set(where.id, updated);
        return updated;
      }),
      delete: vi.fn(async ({ where }) => {
        const existing = pricing.get(where.id)!;
        pricing.delete(where.id);
        return existing;
      }),
    },
    galleryImage: {
      findMany: vi.fn(async () => Array.from(gallery.values())) as AppDatabase['galleryImage']['findMany'],
      findUnique: vi.fn(async ({ where }) => gallery.get(where.id) ?? null),
      findFirst: vi.fn(async () => null),
      create: vi.fn(async ({ data }) => {
        const id = nextCuid();
        const rec: AdminGalleryImageRecord = { id, ...data, createdAt: new Date(), updatedAt: new Date() };
        gallery.set(id, rec);
        return rec;
      }),
      update: vi.fn(async ({ where, data }) => {
        const existing = gallery.get(where.id)!;
        const updated = { ...existing, ...data, updatedAt: new Date() };
        gallery.set(where.id, updated);
        return updated;
      }),
      delete: vi.fn(async ({ where }) => {
        const existing = gallery.get(where.id)!;
        gallery.delete(where.id);
        return existing;
      }),
    },
    gearItem: {
      findMany: vi.fn(async () => Array.from(gear.values())) as AppDatabase['gearItem']['findMany'],
      findUnique: vi.fn(async ({ where }) => gear.get(where.id) ?? null),
      findFirst: vi.fn(async () => null),
      create: vi.fn(async ({ data }) => {
        const id = nextCuid();
        const rec: AdminGearItemRecord = { id, ...data, createdAt: new Date(), updatedAt: new Date() };
        gear.set(id, rec);
        return rec;
      }),
      update: vi.fn(async ({ where, data }) => {
        const existing = gear.get(where.id)!;
        const updated = { ...existing, ...data, updatedAt: new Date() };
        gear.set(where.id, updated);
        return updated;
      }),
      delete: vi.fn(async ({ where }) => {
        const existing = gear.get(where.id)!;
        gear.delete(where.id);
        return existing;
      }),
    },
    trialBooking: {
      count: vi.fn(async () => trialBookings.size),
      findMany: vi.fn(async () => Array.from(trialBookings.values())),
      findUnique: vi.fn(async ({ where }) =>
        trialBookings.has(where.id) ? { id: where.id } : null,
      ),
      update: vi.fn(async ({ where, data }) => {
        const existing = trialBookings.get(where.id)!;
        const updated = { ...existing, status: data.status, updatedAt: new Date() };
        trialBookings.set(where.id, updated);
        return updated;
      }),
      delete: vi.fn(async ({ where }) => {
        trialBookings.delete(where.id);
        return { id: where.id };
      }),
      deleteMany: vi.fn(async ({ where }) => {
        let count = 0;
        for (const [id, row] of trialBookings.entries()) {
          if (row.createdAt < where.createdAt.lt) {
            trialBookings.delete(id);
            count += 1;
          }
        }
        return { count };
      }),
    },
    enquiry: {
      count: vi.fn(async () => enquiries.size),
      findMany: vi.fn(async () => Array.from(enquiries.values())),
      findUnique: vi.fn(async ({ where }) => (enquiries.has(where.id) ? { id: where.id } : null)),
      update: vi.fn(async ({ where, data }) => {
        const existing = enquiries.get(where.id)!;
        const updated = { ...existing, status: data.status, updatedAt: new Date() };
        enquiries.set(where.id, updated);
        return updated;
      }),
      delete: vi.fn(async ({ where }) => {
        enquiries.delete(where.id);
        return { id: where.id };
      }),
      deleteMany: vi.fn(async ({ where }) => {
        let count = 0;
        for (const [id, row] of enquiries.entries()) {
          if (row.createdAt < where.createdAt.lt) {
            enquiries.delete(id);
            count += 1;
          }
        }
        return { count };
      }),
    },
    adminUser: {
      findUnique: vi.fn(async ({ where }) => {
        if ('email' in where && where.email === admin.email) return admin;
        if ('id' in where && where.id === admin.id) return admin;
        return null;
      }),
      update: vi.fn(async () => ({ id: admin.id })),
    },
    adminSession: {
      findUnique: vi.fn(async ({ where }) => {
        for (const sess of sessions.values()) {
          if (sess.tokenHash === where.tokenHash) {
            return {
              id: sess.id,
              adminId: sess.adminId,
              expiresAt: sess.expiresAt,
              lastSeenAt: sess.lastSeenAt,
              admin: { id: admin.id, email: admin.email },
            };
          }
        }
        return null;
      }),
      create: vi.fn(async ({ data }) => {
        const id = `sess_${sessions.size + 1}`;
        sessions.set(id, {
          id,
          adminId: data.adminId,
          tokenHash: data.tokenHash,
          lastSeenAt: data.lastSeenAt,
          expiresAt: data.expiresAt,
        });
        return { id };
      }),
      updateMany: vi.fn(async () => ({ count: 0 })),
      deleteMany: vi.fn(async () => ({ count: 0 })),
    },
    loginThrottle: {
      findMany: vi.fn(async () => []),
      upsert: vi.fn(async () => ({ id: 'thr_1' })),
      deleteMany: vi.fn(async () => ({ count: 0 })),
    },
    $transaction: vi.fn(async (fn) => fn(db as never)) as AppDatabase['$transaction'],
  };

  return { db, highlights, classes, slots, trialBookings, enquiries, admin };
}

function buildApp(customUploader?: ImageUploader) {
  const store = createInMemoryAdminDb();
  const onCacheInvalidate = vi.fn();
  const deleteImage = vi.fn(async () => undefined);
  const uploadImage = vi.fn(async () => ({
    url: `https://res.cloudinary.com/${TEST_CLOUD_NAME}/image/upload/v1/${TEST_FOLDER}/srvgen123.png`,
    publicId: `${TEST_FOLDER}/srvgen123`,
  }));

  const uploader: ImageUploader = customUploader ?? {
    uploadImage,
    deleteImage,
  };

  const logLines: string[] = [];
  const logger = pino(
    { level: 'info' },
    new Writable({
      write(chunk, _enc, cb) {
        logLines.push(chunk.toString('utf8'));
        cb();
      },
    }),
  );

  const app = createApp({
    db: store.db,
    withDbRetry: async (op) => op(),
    turnstileVerifier: vi.fn(async () => true),
    imageUploader: uploader,
    cloudinaryCloudName: TEST_CLOUD_NAME,
    cloudinaryFolder: TEST_FOLDER,
    onCacheInvalidate,
    hashPepper: TEST_HASH_PEPPER,
    logger,
  });

  return { app, store, onCacheInvalidate, uploadImage, deleteImage, logger, logLines };
}

async function loginCookie(app: ReturnType<typeof createApp>): Promise<string> {
  const res = await request(app)
    .post('/api/admin/login')
    .set('Host', 'localhost:4000')
    .set('Origin', 'http://localhost:5173')
    .set('X-Requested-With', 'cc-admin')
    .send({ email: 'owner@combatcartel.test', password: 'Correct-Test-Passphrase-99!' });
  expect(res.status).toBe(200);
  const setCookie = res.headers['set-cookie']?.[0] ?? '';
  return setCookie.split(';')[0] ?? '';
}

describe('Admin content, leads, and upload security', () => {
  it('returns 401 without session and 403 without CSRF across admin routes', async () => {
    const { app } = buildApp();

    const unauthRoutes: Array<{ method: 'get' | 'post' | 'put' | 'patch' | 'delete'; path: string }> = [
      { method: 'get', path: '/api/admin/settings' },
      { method: 'put', path: '/api/admin/settings' },
      { method: 'get', path: '/api/admin/highlights' },
      { method: 'post', path: '/api/admin/highlights' },
      { method: 'put', path: '/api/admin/highlights/reorder' },
      { method: 'get', path: '/api/admin/classes' },
      { method: 'post', path: '/api/admin/classes' },
      { method: 'get', path: '/api/admin/trainers' },
      { method: 'get', path: '/api/admin/schedule' },
      { method: 'get', path: '/api/admin/pricing' },
      { method: 'get', path: '/api/admin/gallery' },
      { method: 'get', path: '/api/admin/gear' },
      { method: 'get', path: '/api/admin/trial-bookings' },
      { method: 'patch', path: `/api/admin/trial-bookings/${CUID_TRIAL_1}` },
      { method: 'get', path: '/api/admin/enquiries' },
      { method: 'post', path: '/api/admin/leads/purge' },
      { method: 'post', path: '/api/admin/uploads' },
    ];

    for (const r of unauthRoutes) {
      const req = request(app)[r.method](r.path).set('Host', 'localhost:4000');
      if (r.method !== 'get') {
        req.set('Origin', 'http://localhost:5173').set('X-Requested-With', 'cc-admin');
      }
      const res = await req;
      expect(res.status).toBe(401);
    }

    const cookie = await loginCookie(app);

    const noCsrf = await request(app)
      .post('/api/admin/highlights')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('Cookie', cookie)
      .send({ title: 'Test', text: 'Body text' });
    expect(noCsrf.status).toBe(403);

    const wrongOrigin = await request(app)
      .post('/api/admin/leads/purge')
      .set('Host', 'localhost:4000')
      .set('Origin', 'https://evil.example.com')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie)
      .send({ type: 'enquiries', olderThanDays: 30, confirm: true });
    expect(wrongOrigin.status).toBe(403);
  });

  it('validates settings URLs, image URL/folder rules, unknown keys, and cleans up old assets', async () => {
    const { app, onCacheInvalidate, deleteImage } = buildApp();
    const cookie = await loginCookie(app);

    const baseSettings = {
      gymName: '[PLACEHOLDER] Combat Cartel',
      tagline: '[PLACEHOLDER] MMA Gym',
      heroTitle: '[PLACEHOLDER] Train Hard',
      heroSubtitle: '[PLACEHOLDER] Subtitle',
      aboutText: '[PLACEHOLDER] About Combat Cartel gym.',
      phone: '+91 00000 00000',
      whatsappNumber: '910000000000',
      email: 'placeholder@example.com',
      address: '[PLACEHOLDER] 123 Road, Bengaluru',
      mapEmbedUrl: 'https://www.google.com/maps/embed?pb=!1m18',
      instagramUrl: 'https://www.instagram.com/combatcartel',
      facebookUrl: 'https://www.facebook.com/combatcartel',
      youtubeUrl: 'https://www.youtube.com/@combatcartel',
      openingHours: [{ day: 'Monday', open: '06:00', close: '21:30', isClosed: false }],
      stats: [{ label: '[PLACEHOLDER] Mats', value: '05' }],
      heroImageUrl: '/placeholders/hero.svg',
      heroImagePublicId: null,
    };

    // Unknown key rejected
    const unknownRes = await request(app)
      .put('/api/admin/settings')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie)
      .send({ ...baseSettings, unexpectedKey: 'nope' });
    expect(unknownRes.status).toBe(400);

    // Bad URLs rejected
    const badUrls = [
      { instagramUrl: 'javascript:alert(1)' },
      { instagramUrl: 'data:text/html,<script>1</script>' },
      { instagramUrl: 'http://www.instagram.com/combatcartel' },
      { instagramUrl: 'https://evil.example.com/combatcartel' },
      { mapEmbedUrl: 'https://www.google.com/maps/place/Bengaluru' },
      { mapEmbedUrl: 'https://maps.evil.com/maps/embed?pb=1' },
    ];
    for (const patch of badUrls) {
      const badRes = await request(app)
        .put('/api/admin/settings')
        .set('Host', 'localhost:4000')
        .set('Origin', 'http://localhost:5173')
        .set('X-Requested-With', 'cc-admin')
        .set('Cookie', cookie)
        .send({ ...baseSettings, ...patch });
      expect(badRes.status).toBe(400);
    }

    // Foreign image host rejected
    const foreignImg = await request(app)
      .put('/api/admin/settings')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie)
      .send({
        ...baseSettings,
        heroImageUrl: 'https://evil.example.com/photo.jpg',
        heroImagePublicId: `${TEST_FOLDER}/photo`,
      });
    expect(foreignImg.status).toBe(400);

    // PublicId outside configured folder rejected
    const wrongFolderPid = await request(app)
      .put('/api/admin/settings')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie)
      .send({
        ...baseSettings,
        heroImageUrl: `https://res.cloudinary.com/${TEST_CLOUD_NAME}/image/upload/v1/other-folder/photo.jpg`,
        heroImagePublicId: 'other-folder/photo',
      });
    expect(wrongFolderPid.status).toBe(400);

    // Valid Cloudinary URL & folder publicId accepted and invalidates cache
    const validCloudRes = await request(app)
      .put('/api/admin/settings')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie)
      .send({
        ...baseSettings,
        heroImageUrl: `https://res.cloudinary.com/${TEST_CLOUD_NAME}/image/upload/v1/${TEST_FOLDER}/hero123.webp`,
        heroImagePublicId: `${TEST_FOLDER}/hero123`,
      });
    expect(validCloudRes.status).toBe(200);
    expect(onCacheInvalidate).toHaveBeenCalledTimes(1);

    // Replacing class image triggers cleanup of old publicId inside configured folder
    const updateClassRes = await request(app)
      .put(`/api/admin/classes/${CUID_CLASS_1}`)
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie)
      .send({
        name: 'MMA Pro',
        imageUrl: '/placeholders/class.svg',
        imagePublicId: null,
      });
    expect(updateClassRes.status).toBe(200);
    expect(updateClassRes.body.item.slug).toBe('mma-pro');
    expect(deleteImage).toHaveBeenCalledWith(`${TEST_FOLDER}/oldimg`);

    // Direct Cloudinary delete guard refuses deleting outside configured folder
    const warnSpy = vi.fn();
    const realGuardUploader = createCloudinaryUploader({
      cloudName: TEST_CLOUD_NAME,
      folder: TEST_FOLDER,
      logger: { info: vi.fn(), warn: warnSpy, error: vi.fn() } as never,
    });
    await realGuardUploader.deleteImage('other-folder/victim');
    expect(warnSpy).toHaveBeenCalledWith(
      { event: 'cloudinary_delete_blocked' },
      expect.any(String),
    );
  });

  it('validates reorder sets, class delete 409 guard, and schedule slot overlap/times', async () => {
    const { app, onCacheInvalidate } = buildApp();
    const cookie = await loginCookie(app);

    // Partial reorder set rejected
    const partialReorder = await request(app)
      .put('/api/admin/highlights/reorder')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie)
      .send({ ids: [CUID_HIGHLIGHT_1] });
    expect(partialReorder.status).toBe(400);

    // Exact reorder set succeeds and invalidates cache
    const validReorder = await request(app)
      .put('/api/admin/highlights/reorder')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie)
      .send({ ids: [CUID_HIGHLIGHT_2, CUID_HIGHLIGHT_1] });
    expect(validReorder.status).toBe(200);
    expect(onCacheInvalidate).toHaveBeenCalled();

    // Class delete blocked with 409 when schedule slots exist
    const blockedDelete = await request(app)
      .delete(`/api/admin/classes/${CUID_CLASS_1}`)
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie);
    expect(blockedDelete.status).toBe(409);

    // Class with no slots deletes cleanly
    const okDelete = await request(app)
      .delete(`/api/admin/classes/${CUID_CLASS_2}`)
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie);
    expect(okDelete.status).toBe(200);

    // Schedule start >= end rejected
    const badTime = await request(app)
      .post('/api/admin/schedule')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie)
      .send({
        classTypeId: CUID_CLASS_1,
        trainerId: CUID_TRAINER_1,
        dayOfWeek: 1,
        startTime: '10:00',
        endTime: '09:00',
        isActive: true,
      });
    expect(badTime.status).toBe(400);

    // Overlapping trainer slot on same day rejected with 409 (existing is Mon 06:30-07:30)
    const overlapSlot = await request(app)
      .post('/api/admin/schedule')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie)
      .send({
        classTypeId: CUID_CLASS_1,
        trainerId: CUID_TRAINER_1,
        dayOfWeek: 1,
        startTime: '07:00',
        endTime: '08:00',
        isActive: true,
      });
    expect(overlapSlot.status).toBe(409);
  });

  it('enforces leads pagination caps, status-only PATCH, and purge confirm/age', async () => {
    const { app, store } = buildApp();
    const cookie = await loginCookie(app);

    const overCap = await request(app)
      .get('/api/admin/trial-bookings?page=1&pageSize=51')
      .set('Host', 'localhost:4000')
      .set('Cookie', cookie);
    expect(overCap.status).toBe(400);

    const listBookings = await request(app)
      .get('/api/admin/trial-bookings?page=1&pageSize=20')
      .set('Host', 'localhost:4000')
      .set('Cookie', cookie);
    expect(listBookings.status).toBe(200);
    expect(listBookings.body.items[0].classType.name).toBe('MMA');
    expect(JSON.stringify(listBookings.body)).not.toContain('passwordHash');
    expect(JSON.stringify(listBookings.body)).not.toContain('tokenHash');

    // PATCH cannot edit submitted fields
    const badPatch = await request(app)
      .patch(`/api/admin/trial-bookings/${CUID_TRIAL_1}`)
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie)
      .send({ status: 'CONTACTED', phone: '+919999999999' });
    expect(badPatch.status).toBe(400);

    const okPatch = await request(app)
      .patch(`/api/admin/trial-bookings/${CUID_TRIAL_1}`)
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie)
      .send({ status: 'CONTACTED' });
    expect(okPatch.status).toBe(200);
    expect(okPatch.body.item.status).toBe('CONTACTED');

    // Purge requires confirm=true and olderThanDays >= 30
    const noConfirm = await request(app)
      .post('/api/admin/leads/purge')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie)
      .send({ type: 'enquiries', olderThanDays: 30, confirm: false });
    expect(noConfirm.status).toBe(400);

    const tooRecent = await request(app)
      .post('/api/admin/leads/purge')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie)
      .send({ type: 'enquiries', olderThanDays: 29, confirm: true });
    expect(tooRecent.status).toBe(400);

    const okPurge = await request(app)
      .post('/api/admin/leads/purge')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie)
      .send({ type: 'enquiries', olderThanDays: 30, confirm: true });
    expect(okPurge.status).toBe(200);
    expect(okPurge.body).toEqual({ deletedCount: 1 });
    expect(store.enquiries.size).toBe(0);
  });

  it('validates uploads strictly, rejects multipart on other routes, and returns 503 if unconfigured', async () => {
    const { app, uploadImage } = buildApp();
    const cookie = await loginCookie(app);

    // Multipart rejected with 415 on any other route
    const otherAdminMultipart = await request(app)
      .post('/api/admin/highlights')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie)
      .attach('file', VALID_PNG_BYTES, { filename: 'x.png', contentType: 'image/png' });
    expect(otherAdminMultipart.status).toBe(415);

    const publicMultipart = await request(app)
      .post('/api/public/enquiries')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .attach('file', VALID_PNG_BYTES, { filename: 'x.png', contentType: 'image/png' });
    expect(publicMultipart.status).toBe(415);

    // Missing file
    const missingFile = await request(app)
      .post('/api/admin/uploads')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie)
      .field('note', 'no file');
    expect(missingFile.status).toBe(400);

    // Wrong MIME
    const wrongMime = await request(app)
      .post('/api/admin/uploads')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie)
      .attach('file', VALID_PNG_BYTES, { filename: 'x.txt', contentType: 'text/plain' });
    expect(wrongMime.status).toBe(400);

    // Mismatched magic bytes (JPEG MIME with PNG bytes)
    const mismatched = await request(app)
      .post('/api/admin/uploads')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie)
      .attach('file', VALID_PNG_BYTES, { filename: 'fake.jpg', contentType: 'image/jpeg' });
    expect(mismatched.status).toBe(400);

    // SVG rejected (even disguised as image/png)
    const svgUpload = await request(app)
      .post('/api/admin/uploads')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie)
      .attach('file', SVG_BYTES, { filename: 'evil.svg', contentType: 'image/png' });
    expect(svgUpload.status).toBe(400);

    // GIF rejected
    const gifUpload = await request(app)
      .post('/api/admin/uploads')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie)
      .attach('file', VALID_GIF_BYTES, { filename: 'anim.gif', contentType: 'image/gif' });
    expect(gifUpload.status).toBe(400);

    // Oversize > 5 MB rejected with 413
    const oversize = Buffer.alloc(5 * 1024 * 1024 + 64, 0);
    VALID_PNG_BYTES.copy(oversize, 0);
    const oversizeRes = await request(app)
      .post('/api/admin/uploads')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie)
      .attach('file', oversize, { filename: 'big.png', contentType: 'image/png' });
    expect(oversizeRes.status).toBe(413);

    // Multiple files rejected with 400
    const multiFile = await request(app)
      .post('/api/admin/uploads')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie)
      .attach('file', VALID_PNG_BYTES, { filename: 'a.png', contentType: 'image/png' })
      .attach('file', VALID_JPEG_BYTES, { filename: 'b.jpg', contentType: 'image/jpeg' });
    expect(multiFile.status).toBe(400);

    // Valid PNG, JPEG, and WebP succeed; publicId never includes client filename
    for (const sample of [
      { bytes: VALID_PNG_BYTES, filename: 'client-secret-name.png', contentType: 'image/png' },
      { bytes: VALID_JPEG_BYTES, filename: 'client-secret-name.jpg', contentType: 'image/jpeg' },
      { bytes: VALID_WEBP_BYTES, filename: 'client-secret-name.webp', contentType: 'image/webp' },
    ]) {
      const okRes = await request(app)
        .post('/api/admin/uploads')
        .set('Host', 'localhost:4000')
        .set('Origin', 'http://localhost:5173')
        .set('X-Requested-With', 'cc-admin')
        .set('Cookie', cookie)
        .attach('file', sample.bytes, {
          filename: sample.filename,
          contentType: sample.contentType,
        });
      expect(okRes.status).toBe(201);
      expect(okRes.body.publicId).toMatch(new RegExp(`^${TEST_FOLDER}/`));
      expect(okRes.body.publicId).not.toContain('client-secret-name');
    }
    expect(uploadImage).toHaveBeenCalledTimes(3);

    // Missing Cloudinary credentials returns 503 cleanly
    const unconfiguredUploader = createCloudinaryUploader({
      folder: TEST_FOLDER,
      logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } as never,
    });
    const unconfigured = buildApp(unconfiguredUploader);
    const cookie2 = await loginCookie(unconfigured.app);
    const unconfRes = await request(unconfigured.app)
      .post('/api/admin/uploads')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie2)
      .attach('file', VALID_PNG_BYTES, { filename: 'ok.png', contentType: 'image/png' });
    expect(unconfRes.status).toBe(503);
    expect(unconfRes.body).toEqual({ error: 'Image uploads are not configured' });
  });

  it('covers remaining auth/CSRF, reorder/schedule edge cases, admin headers, and response secret hygiene', async () => {
    const { app, onCacheInvalidate } = buildApp();

    // Remaining admin endpoints return 401 when unauthenticated
    const remainingUnauth: Array<{ method: 'get' | 'post' | 'put' | 'patch' | 'delete'; path: string }> = [
      { method: 'get', path: '/api/admin/me' },
      { method: 'post', path: '/api/admin/logout' },
      { method: 'post', path: '/api/admin/change-password' },
      { method: 'get', path: `/api/admin/classes/${CUID_CLASS_1}` },
      { method: 'put', path: `/api/admin/classes/${CUID_CLASS_1}` },
      { method: 'delete', path: `/api/admin/classes/${CUID_CLASS_1}` },
      { method: 'put', path: '/api/admin/classes/reorder' },
      { method: 'put', path: '/api/admin/trainers/reorder' },
      { method: 'put', path: '/api/admin/pricing/reorder' },
      { method: 'put', path: '/api/admin/gallery/reorder' },
      { method: 'put', path: '/api/admin/gear/reorder' },
      { method: 'delete', path: `/api/admin/trial-bookings/${CUID_TRIAL_1}` },
      { method: 'patch', path: `/api/admin/enquiries/${CUID_ENQUIRY_1}` },
      { method: 'delete', path: `/api/admin/enquiries/${CUID_ENQUIRY_1}` },
    ];
    for (const r of remainingUnauth) {
      const req = request(app)[r.method](r.path).set('Host', 'localhost:4000');
      if (r.method !== 'get') {
        req.set('Origin', 'http://localhost:5173').set('X-Requested-With', 'cc-admin');
      }
      const res = await req;
      expect(res.status).toBe(401);
      expect(res.headers['cache-control']).toBe('no-store');
      expect(res.headers['x-robots-tag']).toBe('noindex, nofollow');
      expect(res.headers['content-security-policy']).toContain("default-src 'none'");
    }

    const cookie = await loginCookie(app);

    // Wrong CSRF header value and missing Origin return 403
    const wrongCsrfVal = await request(app)
      .post('/api/admin/classes')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'wrong-value')
      .set('Cookie', cookie)
      .send({});
    expect(wrongCsrfVal.status).toBe(403);

    const missingOrigin = await request(app)
      .delete(`/api/admin/enquiries/${CUID_ENQUIRY_1}`)
      .set('Host', 'localhost:4000')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie);
    expect(missingOrigin.status).toBe(403);

    // Rejects bad facebookUrl / youtubeUrl
    const badSocial = await request(app)
      .put('/api/admin/settings')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie)
      .send({
        gymName: '[PLACEHOLDER] Combat Cartel',
        tagline: '[PLACEHOLDER] MMA Gym',
        heroTitle: '[PLACEHOLDER] Train Hard',
        heroSubtitle: '[PLACEHOLDER] Subtitle',
        aboutText: '[PLACEHOLDER] About Combat Cartel gym.',
        phone: '+91 00000 00000',
        whatsappNumber: '910000000000',
        email: null,
        address: '[PLACEHOLDER] 123 Road, Bengaluru',
        mapEmbedUrl: null,
        instagramUrl: null,
        facebookUrl: 'https://evil.example.com/fb',
        youtubeUrl: 'javascript:alert(1)',
        openingHours: [{ day: 'Monday', open: '06:00', close: '21:30', isClosed: false }],
        stats: [],
        heroImageUrl: '/placeholders/hero.svg',
        heroImagePublicId: null,
      });
    expect(badSocial.status).toBe(400);

    // Rejects unknown keys on class create and accepts valid placeholder + Cloudinary image pairs
    const badClassUnknownKey = await request(app)
      .post('/api/admin/classes')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie)
      .send({
        name: 'Wrestling',
        description: 'Takedowns and mat control.',
        imageUrl: '/placeholders/class.svg',
        imagePublicId: null,
        extraKey: 'nope',
      });
    expect(badClassUnknownKey.status).toBe(400);

    const cloudGalleryRes = await request(app)
      .post('/api/admin/gallery')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie)
      .send({
        url: `https://res.cloudinary.com/${TEST_CLOUD_NAME}/image/upload/v1/${TEST_FOLDER}/matpic.webp`,
        publicId: `${TEST_FOLDER}/matpic`,
        caption: 'Mat session',
      });
    expect(cloudGalleryRes.status).toBe(201);
    expect(onCacheInvalidate).toHaveBeenCalled();

    // Reorder rejects wrong/unknown IDs and duplicate IDs
    const unknownReorder = await request(app)
      .put('/api/admin/highlights/reorder')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie)
      .send({ ids: [CUID_HIGHLIGHT_1, 'cm11111111111111111111999'] });
    expect(unknownReorder.status).toBe(400);

    const dupReorder = await request(app)
      .put('/api/admin/highlights/reorder')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie)
      .send({ ids: [CUID_HIGHLIGHT_1, CUID_HIGHLIGHT_1] });
    expect(dupReorder.status).toBe(400);

    // Adjacent non-overlapping trainer slot and unassigned trainer slot succeed
    const adjacentSlot = await request(app)
      .post('/api/admin/schedule')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie)
      .send({
        classTypeId: CUID_CLASS_1,
        trainerId: CUID_TRAINER_1,
        dayOfWeek: 1,
        startTime: '07:30',
        endTime: '08:30',
        isActive: true,
      });
    expect(adjacentSlot.status).toBe(201);

    // Updating slot into overlap returns 409
    const updateOverlap = await request(app)
      .put(`/api/admin/schedule/${adjacentSlot.body.item.id}`)
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie)
      .send({ startTime: '07:00', endTime: '08:00' });
    expect(updateOverlap.status).toBe(409);

    // Lead search > 50 chars rejected; deleting enquiry works cleanly
    const longSearch = await request(app)
      .get(`/api/admin/enquiries?search=${'a'.repeat(51)}`)
      .set('Host', 'localhost:4000')
      .set('Cookie', cookie);
    expect(longSearch.status).toBe(400);

    const deleteEnq = await request(app)
      .delete(`/api/admin/enquiries/${CUID_ENQUIRY_1}`)
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie);
    expect(deleteEnq.status).toBe(200);
    expect(JSON.stringify(deleteEnq.body)).not.toContain('passwordHash');
  });

  it('protects achievements, testimonials, and trainer.achievements with auth, CSRF, strict validation, and reorder guards', async () => {
    const { app, onCacheInvalidate } = buildApp();
    const cookie = await loginCookie(app);

    // 401 without session
    expect((await request(app).get('/api/admin/achievements').set('Host', 'localhost:4000')).status).toBe(401);
    expect((await request(app).get('/api/admin/testimonials').set('Host', 'localhost:4000')).status).toBe(401);

    // 403 without CSRF or wrong Origin
    expect(
      (
        await request(app)
          .post('/api/admin/achievements')
          .set('Host', 'localhost:4000')
          .set('Origin', 'http://localhost:5173')
          .set('Cookie', cookie)
          .send({ title: 'Title One' })
      ).status,
    ).toBe(403);
    expect(
      (
        await request(app)
          .post('/api/admin/testimonials')
          .set('Host', 'localhost:4000')
          .set('Origin', 'https://evil.example.com')
          .set('X-Requested-With', 'cc-admin')
          .set('Cookie', cookie)
          .send({ name: 'Rohan', quote: 'Great coaching and mat discipline.' })
      ).status,
    ).toBe(403);

    // Strict unknown keys & bounds checks for Achievements
    expect(
      (
        await request(app)
          .post('/api/admin/achievements')
          .set('Host', 'localhost:4000')
          .set('Origin', 'http://localhost:5173')
          .set('X-Requested-With', 'cc-admin')
          .set('Cookie', cookie)
          .send({ title: 'State Gold', unknownField: 'nope' })
      ).status,
    ).toBe(400);
    expect(
      (
        await request(app)
          .post('/api/admin/achievements')
          .set('Host', 'localhost:4000')
          .set('Origin', 'http://localhost:5173')
          .set('X-Requested-With', 'cc-admin')
          .set('Cookie', cookie)
          .send({ title: 'State Gold', year: 1940 })
      ).status,
    ).toBe(400);
    expect(
      (
        await request(app)
          .post('/api/admin/achievements')
          .set('Host', 'localhost:4000')
          .set('Origin', 'http://localhost:5173')
          .set('X-Requested-With', 'cc-admin')
          .set('Cookie', cookie)
          .send({ title: 'A'.repeat(121) })
      ).status,
    ).toBe(400);

    // Valid Achievement create + plain text whitespace normalization + cache invalidation
    onCacheInvalidate.mockClear();
    const createAch = await request(app)
      .post('/api/admin/achievements')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie)
      .send({
        title: '  National   Championship\u0007 ',
        description: 'Top podium\u0000 finish',
        year: 2025,
        isActive: true,
      });
    expect(createAch.status).toBe(201);
    expect(createAch.body.item.title).toBe('National Championship');
    expect(createAch.body.item.description).toBe('Top podium finish');
    expect(onCacheInvalidate).toHaveBeenCalledTimes(1);

    // Partial update preserves existing description when omitted and allows updating title
    const updateAch = await request(app)
      .put(`/api/admin/achievements/${createAch.body.item.id}`)
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie)
      .send({ title: 'National Championship Gold' });
    expect(updateAch.status).toBe(200);
    expect(updateAch.body.item.title).toBe('National Championship Gold');
    expect(updateAch.body.item.description).toBe('Top podium finish');

    // Achievement reorder rejects partial set & accepts full set
    expect(
      (
        await request(app)
          .put('/api/admin/achievements/reorder')
          .set('Host', 'localhost:4000')
          .set('Origin', 'http://localhost:5173')
          .set('X-Requested-With', 'cc-admin')
          .set('Cookie', cookie)
          .send({ ids: [CUID_ACHIEVEMENT_1] })
      ).status,
    ).toBe(400);
    expect(
      (
        await request(app)
          .put('/api/admin/achievements/reorder')
          .set('Host', 'localhost:4000')
          .set('Origin', 'http://localhost:5173')
          .set('X-Requested-With', 'cc-admin')
          .set('Cookie', cookie)
          .send({ ids: [createAch.body.item.id, CUID_ACHIEVEMENT_2, CUID_ACHIEVEMENT_1] })
      ).status,
    ).toBe(200);

    // Testimonial validation + create + reorder + delete
    expect(
      (
        await request(app)
          .post('/api/admin/testimonials')
          .set('Host', 'localhost:4000')
          .set('Origin', 'http://localhost:5173')
          .set('X-Requested-With', 'cc-admin')
          .set('Cookie', cookie)
          .send({ name: 'Rohan', quote: 'Short' })
      ).status,
    ).toBe(400);

    const createTest = await request(app)
      .post('/api/admin/testimonials')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie)
      .send({
        name: '  Meera   Rao  ',
        detail: 'Member since 2025',
        quote: 'Structured drills and supportive coaches every evening session.',
        isActive: true,
      });
    expect(createTest.status).toBe(201);
    expect(createTest.body.item.name).toBe('Meera Rao');

    expect(
      (
        await request(app)
          .put('/api/admin/testimonials/reorder')
          .set('Host', 'localhost:4000')
          .set('Origin', 'http://localhost:5173')
          .set('X-Requested-With', 'cc-admin')
          .set('Cookie', cookie)
          .send({ ids: [CUID_TESTIMONIAL_1] })
      ).status,
    ).toBe(400);
    expect(
      (
        await request(app)
          .delete(`/api/admin/testimonials/${createTest.body.item.id}`)
          .set('Host', 'localhost:4000')
          .set('Origin', 'http://localhost:5173')
          .set('X-Requested-With', 'cc-admin')
          .set('Cookie', cookie)
      ).status,
    ).toBe(200);

    // Trainer.achievements limits (>6 items rejected, <=6 accepted)
    expect(
      (
        await request(app)
          .put(`/api/admin/trainers/${CUID_TRAINER_1}`)
          .set('Host', 'localhost:4000')
          .set('Origin', 'http://localhost:5173')
          .set('X-Requested-With', 'cc-admin')
          .set('Cookie', cookie)
          .send({ achievements: ['1', '2', '3', '4', '5', '6', '7'] })
      ).status,
    ).toBe(400);
    const trainerAchRes = await request(app)
      .put(`/api/admin/trainers/${CUID_TRAINER_1}`)
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'cc-admin')
      .set('Cookie', cookie)
      .send({ achievements: ['National Grappling Medalist', 'Certified MMA Coach'] });
    expect(trainerAchRes.status).toBe(200);
    expect(trainerAchRes.body.item.achievements).toEqual([
      'National Grappling Medalist',
      'Certified MMA Coach',
    ]);
  });
});
