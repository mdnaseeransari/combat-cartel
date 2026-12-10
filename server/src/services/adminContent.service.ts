import { clearPublicCache } from '../lib/cache';
import type { ImageUploader } from '../lib/cloudinary';
import type { AppLogger } from '../lib/logger';
import type { OpeningHourEntry, StatEntry } from '../lib/siteContentTypes';
import { validateManagedImagePair } from '../lib/urlRules';
import { AppHttpError } from '../middleware/errorHandler';
import type { DbRetryFn } from './health.service';

export interface AdminHighlightRecord {
  id: string;
  title: string;
  text: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface AdminAchievementRecord {
  id: string;
  title: string;
  description: string | null;
  year: number | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface AdminTestimonialRecord {
  id: string;
  name: string;
  detail: string | null;
  quote: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface AdminClassTypeRecord {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  imagePublicId: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface AdminTrainerRecord {
  id: string;
  name: string;
  title: string;
  bio: string;
  specialties: string[];
  achievements: string[];
  photoUrl: string;
  photoPublicId: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface AdminScheduleSlotRecord {
  id: string;
  classTypeId: string;
  trainerId: string | null;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  classType?: { id: string; name: string };
  trainer?: { id: string; name: string } | null;
}

export interface AdminPricingPlanRecord {
  id: string;
  name: string;
  priceInr: number;
  periodLabel: string;
  description: string;
  features: string[];
  isHighlighted: boolean;
  sortOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface AdminGalleryImageRecord {
  id: string;
  url: string;
  publicId: string | null;
  caption: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface AdminGearItemRecord {
  id: string;
  name: string;
  description: string;
  priceInr: number | null;
  imageUrl: string;
  imagePublicId: string | null;
  isAvailable: boolean;
  sortOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface AdminSiteSettingRecord {
  id: string;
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
  openingHours: unknown;
  stats: unknown;
  heroImageUrl: string;
  heroImagePublicId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface AdminContentDb {
  siteSetting: {
    findFirst: (args: {
      select?: Record<string, boolean>;
    }) => Promise<AdminSiteSettingRecord | null>;
    create: (args: { data: Record<string, unknown> }) => Promise<AdminSiteSettingRecord>;
    update: (args: {
      where: { id: string };
      data: Record<string, unknown>;
    }) => Promise<AdminSiteSettingRecord>;
  };
  highlight: {
    findMany: (args: {
      orderBy?: { sortOrder: 'asc' };
      select?: Record<string, boolean>;
    }) => Promise<AdminHighlightRecord[]>;
    findUnique: (args: { where: { id: string } }) => Promise<AdminHighlightRecord | null>;
    findFirst: (args: {
      orderBy: { sortOrder: 'desc' };
      select: { sortOrder: true };
    }) => Promise<{ sortOrder: number } | null>;
    create: (args: {
      data: { title: string; text: string; sortOrder: number; isActive: boolean };
    }) => Promise<AdminHighlightRecord>;
    update: (args: {
      where: { id: string };
      data: Record<string, unknown>;
    }) => Promise<AdminHighlightRecord>;
    delete: (args: { where: { id: string } }) => Promise<AdminHighlightRecord>;
  };
  achievement: {
    findMany: (args: {
      orderBy?: { sortOrder: 'asc' };
      select?: Record<string, boolean>;
    }) => Promise<AdminAchievementRecord[]>;
    findUnique: (args: { where: { id: string } }) => Promise<AdminAchievementRecord | null>;
    findFirst: (args: {
      orderBy: { sortOrder: 'desc' };
      select: { sortOrder: true };
    }) => Promise<{ sortOrder: number } | null>;
    create: (args: {
      data: {
        title: string;
        description: string | null;
        year: number | null;
        sortOrder: number;
        isActive: boolean;
      };
    }) => Promise<AdminAchievementRecord>;
    update: (args: {
      where: { id: string };
      data: Record<string, unknown>;
    }) => Promise<AdminAchievementRecord>;
    delete: (args: { where: { id: string } }) => Promise<AdminAchievementRecord>;
  };
  testimonial: {
    findMany: (args: {
      orderBy?: { sortOrder: 'asc' };
      select?: Record<string, boolean>;
    }) => Promise<AdminTestimonialRecord[]>;
    findUnique: (args: { where: { id: string } }) => Promise<AdminTestimonialRecord | null>;
    findFirst: (args: {
      orderBy: { sortOrder: 'desc' };
      select: { sortOrder: true };
    }) => Promise<{ sortOrder: number } | null>;
    create: (args: {
      data: {
        name: string;
        detail: string | null;
        quote: string;
        sortOrder: number;
        isActive: boolean;
      };
    }) => Promise<AdminTestimonialRecord>;
    update: (args: {
      where: { id: string };
      data: Record<string, unknown>;
    }) => Promise<AdminTestimonialRecord>;
    delete: (args: { where: { id: string } }) => Promise<AdminTestimonialRecord>;
  };
  classType: {
    findMany: (args: {
      orderBy?: { sortOrder: 'asc' };
      select?: Record<string, boolean>;
    }) => Promise<AdminClassTypeRecord[]>;
    findUnique: (args: { where: { id: string } }) => Promise<AdminClassTypeRecord | null>;
    findFirst: (args: {
      where?: Record<string, unknown>;
      orderBy?: { sortOrder: 'desc' };
      select: Record<string, boolean>;
    }) => Promise<{ id?: string; sortOrder?: number } | null>;
    create: (args: {
      data: {
        name: string;
        slug: string;
        description: string;
        imageUrl: string;
        imagePublicId: string | null;
        sortOrder: number;
        isActive: boolean;
      };
    }) => Promise<AdminClassTypeRecord>;
    update: (args: {
      where: { id: string };
      data: Record<string, unknown>;
    }) => Promise<AdminClassTypeRecord>;
    delete: (args: { where: { id: string } }) => Promise<AdminClassTypeRecord>;
  };
  trainer: {
    findMany: (args: {
      orderBy?: { sortOrder: 'asc' };
      select?: Record<string, boolean>;
    }) => Promise<AdminTrainerRecord[]>;
    findUnique: (args: { where: { id: string } }) => Promise<AdminTrainerRecord | null>;
    findFirst: (args: {
      orderBy: { sortOrder: 'desc' };
      select: { sortOrder: true };
    }) => Promise<{ sortOrder: number } | null>;
    create: (args: {
      data: {
        name: string;
        title: string;
        bio: string;
        specialties: string[];
        achievements: string[];
        photoUrl: string;
        photoPublicId: string | null;
        sortOrder: number;
        isActive: boolean;
      };
    }) => Promise<AdminTrainerRecord>;
    update: (args: {
      where: { id: string };
      data: Record<string, unknown>;
    }) => Promise<AdminTrainerRecord>;
    delete: (args: { where: { id: string } }) => Promise<AdminTrainerRecord>;
  };
  scheduleSlot: {
    findMany: (args: {
      where?: Record<string, unknown>;
      orderBy?: Array<{ dayOfWeek: 'asc' } | { startTime: 'asc' }>;
      include?: {
        classType: { select: { id: true; name: true } };
        trainer: { select: { id: true; name: true } };
      };
    }) => Promise<AdminScheduleSlotRecord[]>;
    findUnique: (args: {
      where: { id: string };
      include?: {
        classType: { select: { id: true; name: true } };
        trainer: { select: { id: true; name: true } };
      };
    }) => Promise<AdminScheduleSlotRecord | null>;
    count: (args: { where: { classTypeId: string } }) => Promise<number>;
    create: (args: {
      data: {
        classTypeId: string;
        trainerId: string | null;
        dayOfWeek: number;
        startTime: string;
        endTime: string;
        isActive: boolean;
      };
      include: {
        classType: { select: { id: true; name: true } };
        trainer: { select: { id: true; name: true } };
      };
    }) => Promise<AdminScheduleSlotRecord>;
    update: (args: {
      where: { id: string };
      data: Record<string, unknown>;
      include: {
        classType: { select: { id: true; name: true } };
        trainer: { select: { id: true; name: true } };
      };
    }) => Promise<AdminScheduleSlotRecord>;
    delete: (args: { where: { id: string } }) => Promise<AdminScheduleSlotRecord>;
  };
  pricingPlan: {
    findMany: (args: {
      orderBy?: { sortOrder: 'asc' };
      select?: Record<string, boolean>;
    }) => Promise<AdminPricingPlanRecord[]>;
    findUnique: (args: { where: { id: string } }) => Promise<AdminPricingPlanRecord | null>;
    findFirst: (args: {
      orderBy: { sortOrder: 'desc' };
      select: { sortOrder: true };
    }) => Promise<{ sortOrder: number } | null>;
    create: (args: {
      data: {
        name: string;
        priceInr: number;
        periodLabel: string;
        description: string;
        features: string[];
        isHighlighted: boolean;
        sortOrder: number;
        isActive: boolean;
      };
    }) => Promise<AdminPricingPlanRecord>;
    update: (args: {
      where: { id: string };
      data: Record<string, unknown>;
    }) => Promise<AdminPricingPlanRecord>;
    delete: (args: { where: { id: string } }) => Promise<AdminPricingPlanRecord>;
  };
  galleryImage: {
    findMany: (args: {
      orderBy?: { sortOrder: 'asc' };
      select?: Record<string, boolean>;
    }) => Promise<AdminGalleryImageRecord[]>;
    findUnique: (args: { where: { id: string } }) => Promise<AdminGalleryImageRecord | null>;
    findFirst: (args: {
      orderBy: { sortOrder: 'desc' };
      select: { sortOrder: true };
    }) => Promise<{ sortOrder: number } | null>;
    create: (args: {
      data: {
        url: string;
        publicId: string | null;
        caption: string;
        sortOrder: number;
        isActive: boolean;
      };
    }) => Promise<AdminGalleryImageRecord>;
    update: (args: {
      where: { id: string };
      data: Record<string, unknown>;
    }) => Promise<AdminGalleryImageRecord>;
    delete: (args: { where: { id: string } }) => Promise<AdminGalleryImageRecord>;
  };
  gearItem: {
    findMany: (args: {
      orderBy?: { sortOrder: 'asc' };
      select?: Record<string, boolean>;
    }) => Promise<AdminGearItemRecord[]>;
    findUnique: (args: { where: { id: string } }) => Promise<AdminGearItemRecord | null>;
    findFirst: (args: {
      orderBy: { sortOrder: 'desc' };
      select: { sortOrder: true };
    }) => Promise<{ sortOrder: number } | null>;
    create: (args: {
      data: {
        name: string;
        description: string;
        priceInr: number | null;
        imageUrl: string;
        imagePublicId: string | null;
        isAvailable: boolean;
        sortOrder: number;
        isActive: boolean;
      };
    }) => Promise<AdminGearItemRecord>;
    update: (args: {
      where: { id: string };
      data: Record<string, unknown>;
    }) => Promise<AdminGearItemRecord>;
    delete: (args: { where: { id: string } }) => Promise<AdminGearItemRecord>;
  };
  $transaction: <T>(fn: (tx: Omit<AdminContentDb, '$transaction'>) => Promise<T>) => Promise<T>;
}

export interface AdminContentServiceDeps {
  db: AdminContentDb;
  withDbRetry: DbRetryFn;
  imageUploader: ImageUploader;
  cloudinaryCloudName?: string;
  cloudinaryFolder: string;
  logger: AppLogger;
  onCacheInvalidate?: () => void;
}

function slugifyName(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base.length > 0 ? base.slice(0, 60) : 'class';
}

function validateReorderSet(existingIds: string[], requestedIds: string[]): void {
  if (existingIds.length !== requestedIds.length) {
    throw new AppHttpError(400, 'Reorder list must match all existing records');
  }
  const existingSet = new Set(existingIds);
  for (const id of requestedIds) {
    if (!existingSet.has(id)) {
      throw new AppHttpError(400, 'Reorder list must match all existing records');
    }
  }
}

export function createAdminContentService({
  db,
  withDbRetry,
  imageUploader,
  cloudinaryCloudName,
  cloudinaryFolder,
  onCacheInvalidate = clearPublicCache,
}: AdminContentServiceDeps) {
  const imageConfig = {
    cloudName: cloudinaryCloudName,
    folder: cloudinaryFolder,
  };

  function assertImage(url: string, publicId: string | null | undefined) {
    const result = validateManagedImagePair(url, publicId, imageConfig);
    if (!result.ok) {
      throw new AppHttpError(400, result.message);
    }
    return result;
  }

  async function cleanupOldAsset(oldPublicId: string | null, newPublicId?: string | null) {
    if (!oldPublicId) {
      return;
    }
    if (newPublicId !== undefined && oldPublicId === newPublicId) {
      return;
    }
    await imageUploader.deleteImage(oldPublicId);
  }

  async function generateUniqueSlug(
    tx: Omit<AdminContentDb, '$transaction'>,
    name: string,
    excludeId?: string,
  ): Promise<string> {
    const base = slugifyName(name);
    let candidate = base;
    let suffix = 2;

    for (;;) {
      const existing = await tx.classType.findFirst({
        where: {
          slug: candidate,
          ...(excludeId ? { id: { not: excludeId } } : {}),
        },
        select: { id: true },
      });
      if (!existing) {
        return candidate;
      }
      candidate = `${base}-${suffix}`;
      suffix += 1;
    }
  }

  async function assertNoTrainerOverlap(
    tx: Omit<AdminContentDb, '$transaction'>,
    params: {
      trainerId: string | null;
      dayOfWeek: number;
      startTime: string;
      endTime: string;
      excludeSlotId?: string;
    },
  ): Promise<void> {
    if (!params.trainerId) {
      return;
    }
    const existingSlots = await tx.scheduleSlot.findMany({
      where: {
        trainerId: params.trainerId,
        dayOfWeek: params.dayOfWeek,
        ...(params.excludeSlotId ? { id: { not: params.excludeSlotId } } : {}),
      },
    });
    for (const slot of existingSlots) {
      if (slot.startTime < params.endTime && params.startTime < slot.endTime) {
        throw new AppHttpError(
          409,
          'Trainer already has an overlapping schedule slot on this day',
        );
      }
    }
  }

  return {
    // --- SiteSetting ---
    async getSettings() {
      const row = await withDbRetry(() => db.siteSetting.findFirst({}));
      if (!row) {
        throw new AppHttpError(404, 'Site settings not found');
      }
      return row;
    },

    async updateSettings(input: {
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
      openingHours: OpeningHourEntry[];
      stats: StatEntry[];
      heroImageUrl: string;
      heroImagePublicId: string | null;
    }) {
      const verifiedImage = assertImage(input.heroImageUrl, input.heroImagePublicId);

      const { updated, oldPublicId } = await withDbRetry(() =>
        db.$transaction(async (tx) => {
          const existing = await tx.siteSetting.findFirst({});
          const data = {
            gymName: input.gymName,
            tagline: input.tagline,
            heroTitle: input.heroTitle,
            heroSubtitle: input.heroSubtitle,
            aboutText: input.aboutText,
            phone: input.phone,
            whatsappNumber: input.whatsappNumber,
            email: input.email,
            address: input.address,
            mapEmbedUrl: input.mapEmbedUrl,
            instagramUrl: input.instagramUrl,
            facebookUrl: input.facebookUrl,
            youtubeUrl: input.youtubeUrl,
            openingHours: input.openingHours,
            stats: input.stats,
            heroImageUrl: verifiedImage.url,
            heroImagePublicId: verifiedImage.publicId,
          };

          if (!existing) {
            const created = await tx.siteSetting.create({ data });
            return { updated: created, oldPublicId: null as string | null };
          }

          const row = await tx.siteSetting.update({ where: { id: existing.id }, data });
          return { updated: row, oldPublicId: existing.heroImagePublicId };
        }),
      );

      await cleanupOldAsset(oldPublicId, verifiedImage.publicId);
      onCacheInvalidate();
      return updated;
    },

    // --- Highlights ---
    listHighlights() {
      return withDbRetry(() => db.highlight.findMany({ orderBy: { sortOrder: 'asc' } }));
    },

    async getHighlight(id: string) {
      const row = await withDbRetry(() => db.highlight.findUnique({ where: { id } }));
      if (!row) throw new AppHttpError(404, 'Record not found');
      return row;
    },

    async createHighlight(input: { title: string; text: string; isActive: boolean }) {
      const created = await withDbRetry(() =>
        db.$transaction(async (tx) => {
          const maxRow = await tx.highlight.findFirst({
            orderBy: { sortOrder: 'desc' },
            select: { sortOrder: true },
          });
          return tx.highlight.create({
            data: {
              title: input.title,
              text: input.text,
              isActive: input.isActive,
              sortOrder: (maxRow?.sortOrder ?? 0) + 1,
            },
          });
        }),
      );
      onCacheInvalidate();
      return created;
    },

    async updateHighlight(
      id: string,
      input: { title?: string; text?: string; isActive?: boolean },
    ) {
      const updated = await withDbRetry(async () => {
        const existing = await db.highlight.findUnique({ where: { id } });
        if (!existing) throw new AppHttpError(404, 'Record not found');
        return db.highlight.update({
          where: { id },
          data: {
            ...(input.title !== undefined ? { title: input.title } : {}),
            ...(input.text !== undefined ? { text: input.text } : {}),
            ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
          },
        });
      });
      onCacheInvalidate();
      return updated;
    },

    async deleteHighlight(id: string) {
      await withDbRetry(async () => {
        const existing = await db.highlight.findUnique({ where: { id } });
        if (!existing) throw new AppHttpError(404, 'Record not found');
        await db.highlight.delete({ where: { id } });
      });
      onCacheInvalidate();
    },

    async reorderHighlights(ids: string[]) {
      await withDbRetry(() =>
        db.$transaction(async (tx) => {
          const rows = await tx.highlight.findMany({ select: { id: true } });
          validateReorderSet(
            rows.map((r) => r.id),
            ids,
          );
          for (let i = 0; i < ids.length; i += 1) {
            const id = ids[i];
            if (id) {
              await tx.highlight.update({ where: { id }, data: { sortOrder: i + 1 } });
            }
          }
        }),
      );
      onCacheInvalidate();
    },

    // --- Achievements ---
    listAchievements() {
      return withDbRetry(() => db.achievement.findMany({ orderBy: { sortOrder: 'asc' } }));
    },

    async getAchievement(id: string) {
      const row = await withDbRetry(() => db.achievement.findUnique({ where: { id } }));
      if (!row) throw new AppHttpError(404, 'Record not found');
      return row;
    },

    async createAchievement(input: {
      title: string;
      description: string | null;
      year: number | null;
      isActive: boolean;
    }) {
      const created = await withDbRetry(() =>
        db.$transaction(async (tx) => {
          const maxRow = await tx.achievement.findFirst({
            orderBy: { sortOrder: 'desc' },
            select: { sortOrder: true },
          });
          return tx.achievement.create({
            data: {
              title: input.title,
              description: input.description,
              year: input.year,
              isActive: input.isActive,
              sortOrder: (maxRow?.sortOrder ?? 0) + 1,
            },
          });
        }),
      );
      onCacheInvalidate();
      return created;
    },

    async updateAchievement(
      id: string,
      input: {
        title?: string;
        description?: string | null;
        year?: number | null;
        isActive?: boolean;
      },
    ) {
      const updated = await withDbRetry(async () => {
        const existing = await db.achievement.findUnique({ where: { id } });
        if (!existing) throw new AppHttpError(404, 'Record not found');
        return db.achievement.update({
          where: { id },
          data: {
            ...(input.title !== undefined ? { title: input.title } : {}),
            ...(input.description !== undefined ? { description: input.description } : {}),
            ...(input.year !== undefined ? { year: input.year } : {}),
            ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
          },
        });
      });
      onCacheInvalidate();
      return updated;
    },

    async deleteAchievement(id: string) {
      await withDbRetry(async () => {
        const existing = await db.achievement.findUnique({ where: { id } });
        if (!existing) throw new AppHttpError(404, 'Record not found');
        await db.achievement.delete({ where: { id } });
      });
      onCacheInvalidate();
    },

    async reorderAchievements(ids: string[]) {
      await withDbRetry(() =>
        db.$transaction(async (tx) => {
          const rows = await tx.achievement.findMany({ select: { id: true } });
          validateReorderSet(
            rows.map((r) => r.id),
            ids,
          );
          for (let i = 0; i < ids.length; i += 1) {
            const id = ids[i];
            if (id) {
              await tx.achievement.update({ where: { id }, data: { sortOrder: i + 1 } });
            }
          }
        }),
      );
      onCacheInvalidate();
    },

    // --- Testimonials ---
    listTestimonials() {
      return withDbRetry(() => db.testimonial.findMany({ orderBy: { sortOrder: 'asc' } }));
    },

    async getTestimonial(id: string) {
      const row = await withDbRetry(() => db.testimonial.findUnique({ where: { id } }));
      if (!row) throw new AppHttpError(404, 'Record not found');
      return row;
    },

    async createTestimonial(input: {
      name: string;
      detail: string | null;
      quote: string;
      isActive: boolean;
    }) {
      const created = await withDbRetry(() =>
        db.$transaction(async (tx) => {
          const maxRow = await tx.testimonial.findFirst({
            orderBy: { sortOrder: 'desc' },
            select: { sortOrder: true },
          });
          return tx.testimonial.create({
            data: {
              name: input.name,
              detail: input.detail,
              quote: input.quote,
              isActive: input.isActive,
              sortOrder: (maxRow?.sortOrder ?? 0) + 1,
            },
          });
        }),
      );
      onCacheInvalidate();
      return created;
    },

    async updateTestimonial(
      id: string,
      input: {
        name?: string;
        detail?: string | null;
        quote?: string;
        isActive?: boolean;
      },
    ) {
      const updated = await withDbRetry(async () => {
        const existing = await db.testimonial.findUnique({ where: { id } });
        if (!existing) throw new AppHttpError(404, 'Record not found');
        return db.testimonial.update({
          where: { id },
          data: {
            ...(input.name !== undefined ? { name: input.name } : {}),
            ...(input.detail !== undefined ? { detail: input.detail } : {}),
            ...(input.quote !== undefined ? { quote: input.quote } : {}),
            ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
          },
        });
      });
      onCacheInvalidate();
      return updated;
    },

    async deleteTestimonial(id: string) {
      await withDbRetry(async () => {
        const existing = await db.testimonial.findUnique({ where: { id } });
        if (!existing) throw new AppHttpError(404, 'Record not found');
        await db.testimonial.delete({ where: { id } });
      });
      onCacheInvalidate();
    },

    async reorderTestimonials(ids: string[]) {
      await withDbRetry(() =>
        db.$transaction(async (tx) => {
          const rows = await tx.testimonial.findMany({ select: { id: true } });
          validateReorderSet(
            rows.map((r) => r.id),
            ids,
          );
          for (let i = 0; i < ids.length; i += 1) {
            const id = ids[i];
            if (id) {
              await tx.testimonial.update({ where: { id }, data: { sortOrder: i + 1 } });
            }
          }
        }),
      );
      onCacheInvalidate();
    },

    // --- ClassTypes ---
    listClasses() {
      return withDbRetry(() => db.classType.findMany({ orderBy: { sortOrder: 'asc' } }));
    },

    async getClass(id: string) {
      const row = await withDbRetry(() => db.classType.findUnique({ where: { id } }));
      if (!row) throw new AppHttpError(404, 'Record not found');
      return row;
    },

    async createClass(input: {
      name: string;
      description: string;
      imageUrl: string;
      imagePublicId: string | null;
      isActive: boolean;
    }) {
      const verifiedImage = assertImage(input.imageUrl, input.imagePublicId);

      const created = await withDbRetry(() =>
        db.$transaction(async (tx) => {
          const slug = await generateUniqueSlug(tx, input.name);
          const maxRow = await tx.classType.findFirst({
            orderBy: { sortOrder: 'desc' },
            select: { sortOrder: true },
          });
          return tx.classType.create({
            data: {
              name: input.name,
              slug,
              description: input.description,
              imageUrl: verifiedImage.url,
              imagePublicId: verifiedImage.publicId,
              isActive: input.isActive,
              sortOrder: ((maxRow?.sortOrder as number | undefined) ?? 0) + 1,
            },
          });
        }),
      );
      onCacheInvalidate();
      return created;
    },

    async updateClass(
      id: string,
      input: {
        name?: string;
        description?: string;
        imageUrl?: string;
        imagePublicId?: string | null;
        isActive?: boolean;
      },
    ) {
      const { updated, oldPublicId, newPublicId } = await withDbRetry(() =>
        db.$transaction(async (tx) => {
          const existing = await tx.classType.findUnique({ where: { id } });
          if (!existing) throw new AppHttpError(404, 'Record not found');

          let imagePatch: { imageUrl?: string; imagePublicId?: string | null } = {};
          if (input.imageUrl !== undefined || input.imagePublicId !== undefined) {
            const targetUrl = input.imageUrl ?? existing.imageUrl;
            const targetPid =
              input.imagePublicId !== undefined ? input.imagePublicId : existing.imagePublicId;
            const verified = assertImage(targetUrl, targetPid);
            imagePatch = { imageUrl: verified.url, imagePublicId: verified.publicId };
          }

          let slugPatch: { slug?: string } = {};
          if (input.name !== undefined && input.name !== existing.name) {
            slugPatch = { slug: await generateUniqueSlug(tx, input.name, id) };
          }

          const row = await tx.classType.update({
            where: { id },
            data: {
              ...(input.name !== undefined ? { name: input.name } : {}),
              ...slugPatch,
              ...(input.description !== undefined ? { description: input.description } : {}),
              ...imagePatch,
              ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
            },
          });

          return {
            updated: row,
            oldPublicId: existing.imagePublicId,
            newPublicId: row.imagePublicId,
          };
        }),
      );

      await cleanupOldAsset(oldPublicId, newPublicId);
      onCacheInvalidate();
      return updated;
    },

    async deleteClass(id: string) {
      const oldPublicId = await withDbRetry(() =>
        db.$transaction(async (tx) => {
          const existing = await tx.classType.findUnique({ where: { id } });
          if (!existing) throw new AppHttpError(404, 'Record not found');

          const slotCount = await tx.scheduleSlot.count({ where: { classTypeId: id } });
          if (slotCount > 0) {
            throw new AppHttpError(
              409,
              'Cannot delete a class that still has schedule slots. Deactivate it instead.',
            );
          }

          await tx.classType.delete({ where: { id } });
          return existing.imagePublicId;
        }),
      );

      await cleanupOldAsset(oldPublicId);
      onCacheInvalidate();
    },

    async reorderClasses(ids: string[]) {
      await withDbRetry(() =>
        db.$transaction(async (tx) => {
          const rows = await tx.classType.findMany({ select: { id: true } });
          validateReorderSet(
            rows.map((r) => r.id),
            ids,
          );
          for (let i = 0; i < ids.length; i += 1) {
            const id = ids[i];
            if (id) {
              await tx.classType.update({ where: { id }, data: { sortOrder: i + 1 } });
            }
          }
        }),
      );
      onCacheInvalidate();
    },

    // --- Trainers ---
    listTrainers() {
      return withDbRetry(() => db.trainer.findMany({ orderBy: { sortOrder: 'asc' } }));
    },

    async getTrainer(id: string) {
      const row = await withDbRetry(() => db.trainer.findUnique({ where: { id } }));
      if (!row) throw new AppHttpError(404, 'Record not found');
      return row;
    },

    async createTrainer(input: {
      name: string;
      title: string;
      bio: string;
      specialties: string[];
      achievements: string[];
      photoUrl: string;
      photoPublicId: string | null;
      isActive: boolean;
    }) {
      const verifiedImage = assertImage(input.photoUrl, input.photoPublicId);

      const created = await withDbRetry(() =>
        db.$transaction(async (tx) => {
          const maxRow = await tx.trainer.findFirst({
            orderBy: { sortOrder: 'desc' },
            select: { sortOrder: true },
          });
          return tx.trainer.create({
            data: {
              name: input.name,
              title: input.title,
              bio: input.bio,
              specialties: input.specialties,
              achievements: input.achievements,
              photoUrl: verifiedImage.url,
              photoPublicId: verifiedImage.publicId,
              isActive: input.isActive,
              sortOrder: (maxRow?.sortOrder ?? 0) + 1,
            },
          });
        }),
      );
      onCacheInvalidate();
      return created;
    },

    async updateTrainer(
      id: string,
      input: {
        name?: string;
        title?: string;
        bio?: string;
        specialties?: string[];
        achievements?: string[];
        photoUrl?: string;
        photoPublicId?: string | null;
        isActive?: boolean;
      },
    ) {
      const { updated, oldPublicId, newPublicId } = await withDbRetry(() =>
        db.$transaction(async (tx) => {
          const existing = await tx.trainer.findUnique({ where: { id } });
          if (!existing) throw new AppHttpError(404, 'Record not found');

          let photoPatch: { photoUrl?: string; photoPublicId?: string | null } = {};
          if (input.photoUrl !== undefined || input.photoPublicId !== undefined) {
            const targetUrl = input.photoUrl ?? existing.photoUrl;
            const targetPid =
              input.photoPublicId !== undefined ? input.photoPublicId : existing.photoPublicId;
            const verified = assertImage(targetUrl, targetPid);
            photoPatch = { photoUrl: verified.url, photoPublicId: verified.publicId };
          }

          const row = await tx.trainer.update({
            where: { id },
            data: {
              ...(input.name !== undefined ? { name: input.name } : {}),
              ...(input.title !== undefined ? { title: input.title } : {}),
              ...(input.bio !== undefined ? { bio: input.bio } : {}),
              ...(input.specialties !== undefined ? { specialties: input.specialties } : {}),
              ...(input.achievements !== undefined ? { achievements: input.achievements } : {}),
              ...photoPatch,
              ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
            },
          });
          return {
            updated: row,
            oldPublicId: existing.photoPublicId,
            newPublicId: row.photoPublicId,
          };
        }),
      );

      await cleanupOldAsset(oldPublicId, newPublicId);
      onCacheInvalidate();
      return updated;
    },

    async deleteTrainer(id: string) {
      const oldPublicId = await withDbRetry(() =>
        db.$transaction(async (tx) => {
          const existing = await tx.trainer.findUnique({ where: { id } });
          if (!existing) throw new AppHttpError(404, 'Record not found');
          await tx.trainer.delete({ where: { id } });
          return existing.photoPublicId;
        }),
      );
      await cleanupOldAsset(oldPublicId);
      onCacheInvalidate();
    },

    async reorderTrainers(ids: string[]) {
      await withDbRetry(() =>
        db.$transaction(async (tx) => {
          const rows = await tx.trainer.findMany({ select: { id: true } });
          validateReorderSet(
            rows.map((r) => r.id),
            ids,
          );
          for (let i = 0; i < ids.length; i += 1) {
            const id = ids[i];
            if (id) {
              await tx.trainer.update({ where: { id }, data: { sortOrder: i + 1 } });
            }
          }
        }),
      );
      onCacheInvalidate();
    },

    // --- ScheduleSlots ---
    listScheduleSlots() {
      return withDbRetry(() =>
        db.scheduleSlot.findMany({
          orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
          include: {
            classType: { select: { id: true, name: true } },
            trainer: { select: { id: true, name: true } },
          },
        }),
      );
    },

    async getScheduleSlot(id: string) {
      const row = await withDbRetry(() =>
        db.scheduleSlot.findUnique({
          where: { id },
          include: {
            classType: { select: { id: true, name: true } },
            trainer: { select: { id: true, name: true } },
          },
        }),
      );
      if (!row) throw new AppHttpError(404, 'Record not found');
      return row;
    },

    async createScheduleSlot(input: {
      classTypeId: string;
      trainerId: string | null;
      dayOfWeek: number;
      startTime: string;
      endTime: string;
      isActive: boolean;
    }) {
      if (input.startTime >= input.endTime) {
        throw new AppHttpError(400, 'Start time must be before end time');
      }

      const created = await withDbRetry(() =>
        db.$transaction(async (tx) => {
          const classRow = await tx.classType.findUnique({ where: { id: input.classTypeId } });
          if (!classRow) {
            throw new AppHttpError(400, 'Selected class does not exist');
          }

          if (input.trainerId) {
            const trainerRow = await tx.trainer.findUnique({ where: { id: input.trainerId } });
            if (!trainerRow) {
              throw new AppHttpError(400, 'Selected trainer does not exist');
            }
          }

          await assertNoTrainerOverlap(tx, {
            trainerId: input.trainerId,
            dayOfWeek: input.dayOfWeek,
            startTime: input.startTime,
            endTime: input.endTime,
          });

          return tx.scheduleSlot.create({
            data: {
              classTypeId: input.classTypeId,
              trainerId: input.trainerId,
              dayOfWeek: input.dayOfWeek,
              startTime: input.startTime,
              endTime: input.endTime,
              isActive: input.isActive,
            },
            include: {
              classType: { select: { id: true, name: true } },
              trainer: { select: { id: true, name: true } },
            },
          });
        }),
      );
      onCacheInvalidate();
      return created;
    },

    async updateScheduleSlot(
      id: string,
      input: {
        classTypeId?: string;
        trainerId?: string | null;
        dayOfWeek?: number;
        startTime?: string;
        endTime?: string;
        isActive?: boolean;
      },
    ) {
      const updated = await withDbRetry(() =>
        db.$transaction(async (tx) => {
          const existing = await tx.scheduleSlot.findUnique({ where: { id } });
          if (!existing) throw new AppHttpError(404, 'Record not found');

          const nextClassId = input.classTypeId ?? existing.classTypeId;
          const nextTrainerId =
            input.trainerId !== undefined ? input.trainerId : existing.trainerId;
          const nextDay = input.dayOfWeek ?? existing.dayOfWeek;
          const nextStart = input.startTime ?? existing.startTime;
          const nextEnd = input.endTime ?? existing.endTime;

          if (nextStart >= nextEnd) {
            throw new AppHttpError(400, 'Start time must be before end time');
          }

          if (input.classTypeId !== undefined) {
            const classRow = await tx.classType.findUnique({ where: { id: nextClassId } });
            if (!classRow) throw new AppHttpError(400, 'Selected class does not exist');
          }

          if (input.trainerId !== undefined && nextTrainerId !== null) {
            const trainerRow = await tx.trainer.findUnique({ where: { id: nextTrainerId } });
            if (!trainerRow) throw new AppHttpError(400, 'Selected trainer does not exist');
          }

          await assertNoTrainerOverlap(tx, {
            trainerId: nextTrainerId,
            dayOfWeek: nextDay,
            startTime: nextStart,
            endTime: nextEnd,
            excludeSlotId: id,
          });

          return tx.scheduleSlot.update({
            where: { id },
            data: {
              classTypeId: nextClassId,
              trainerId: nextTrainerId,
              dayOfWeek: nextDay,
              startTime: nextStart,
              endTime: nextEnd,
              ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
            },
            include: {
              classType: { select: { id: true, name: true } },
              trainer: { select: { id: true, name: true } },
            },
          });
        }),
      );
      onCacheInvalidate();
      return updated;
    },

    async deleteScheduleSlot(id: string) {
      await withDbRetry(async () => {
        const existing = await db.scheduleSlot.findUnique({ where: { id } });
        if (!existing) throw new AppHttpError(404, 'Record not found');
        await db.scheduleSlot.delete({ where: { id } });
      });
      onCacheInvalidate();
    },

    // --- PricingPlans ---
    listPricingPlans() {
      return withDbRetry(() => db.pricingPlan.findMany({ orderBy: { sortOrder: 'asc' } }));
    },

    async getPricingPlan(id: string) {
      const row = await withDbRetry(() => db.pricingPlan.findUnique({ where: { id } }));
      if (!row) throw new AppHttpError(404, 'Record not found');
      return row;
    },

    async createPricingPlan(input: {
      name: string;
      priceInr: number;
      periodLabel: string;
      description: string;
      features: string[];
      isHighlighted: boolean;
      isActive: boolean;
    }) {
      const created = await withDbRetry(() =>
        db.$transaction(async (tx) => {
          const maxRow = await tx.pricingPlan.findFirst({
            orderBy: { sortOrder: 'desc' },
            select: { sortOrder: true },
          });
          return tx.pricingPlan.create({
            data: {
              name: input.name,
              priceInr: input.priceInr,
              periodLabel: input.periodLabel,
              description: input.description,
              features: input.features,
              isHighlighted: input.isHighlighted,
              isActive: input.isActive,
              sortOrder: (maxRow?.sortOrder ?? 0) + 1,
            },
          });
        }),
      );
      onCacheInvalidate();
      return created;
    },

    async updatePricingPlan(
      id: string,
      input: {
        name?: string;
        priceInr?: number;
        periodLabel?: string;
        description?: string;
        features?: string[];
        isHighlighted?: boolean;
        isActive?: boolean;
      },
    ) {
      const updated = await withDbRetry(async () => {
        const existing = await db.pricingPlan.findUnique({ where: { id } });
        if (!existing) throw new AppHttpError(404, 'Record not found');
        return db.pricingPlan.update({
          where: { id },
          data: {
            ...(input.name !== undefined ? { name: input.name } : {}),
            ...(input.priceInr !== undefined ? { priceInr: input.priceInr } : {}),
            ...(input.periodLabel !== undefined ? { periodLabel: input.periodLabel } : {}),
            ...(input.description !== undefined ? { description: input.description } : {}),
            ...(input.features !== undefined ? { features: input.features } : {}),
            ...(input.isHighlighted !== undefined ? { isHighlighted: input.isHighlighted } : {}),
            ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
          },
        });
      });
      onCacheInvalidate();
      return updated;
    },

    async deletePricingPlan(id: string) {
      await withDbRetry(async () => {
        const existing = await db.pricingPlan.findUnique({ where: { id } });
        if (!existing) throw new AppHttpError(404, 'Record not found');
        await db.pricingPlan.delete({ where: { id } });
      });
      onCacheInvalidate();
    },

    async reorderPricingPlans(ids: string[]) {
      await withDbRetry(() =>
        db.$transaction(async (tx) => {
          const rows = await tx.pricingPlan.findMany({ select: { id: true } });
          validateReorderSet(
            rows.map((r) => r.id),
            ids,
          );
          for (let i = 0; i < ids.length; i += 1) {
            const id = ids[i];
            if (id) {
              await tx.pricingPlan.update({ where: { id }, data: { sortOrder: i + 1 } });
            }
          }
        }),
      );
      onCacheInvalidate();
    },

    // --- GalleryImages ---
    listGalleryImages() {
      return withDbRetry(() => db.galleryImage.findMany({ orderBy: { sortOrder: 'asc' } }));
    },

    async getGalleryImage(id: string) {
      const row = await withDbRetry(() => db.galleryImage.findUnique({ where: { id } }));
      if (!row) throw new AppHttpError(404, 'Record not found');
      return row;
    },

    async createGalleryImage(input: {
      url: string;
      publicId: string | null;
      caption: string;
      isActive: boolean;
    }) {
      const verifiedImage = assertImage(input.url, input.publicId);

      const created = await withDbRetry(() =>
        db.$transaction(async (tx) => {
          const maxRow = await tx.galleryImage.findFirst({
            orderBy: { sortOrder: 'desc' },
            select: { sortOrder: true },
          });
          return tx.galleryImage.create({
            data: {
              url: verifiedImage.url,
              publicId: verifiedImage.publicId,
              caption: input.caption,
              isActive: input.isActive,
              sortOrder: (maxRow?.sortOrder ?? 0) + 1,
            },
          });
        }),
      );
      onCacheInvalidate();
      return created;
    },

    async updateGalleryImage(
      id: string,
      input: {
        url?: string;
        publicId?: string | null;
        caption?: string;
        isActive?: boolean;
      },
    ) {
      const { updated, oldPublicId, newPublicId } = await withDbRetry(() =>
        db.$transaction(async (tx) => {
          const existing = await tx.galleryImage.findUnique({ where: { id } });
          if (!existing) throw new AppHttpError(404, 'Record not found');

          let imagePatch: { url?: string; publicId?: string | null } = {};
          if (input.url !== undefined || input.publicId !== undefined) {
            const targetUrl = input.url ?? existing.url;
            const targetPid =
              input.publicId !== undefined ? input.publicId : existing.publicId;
            const verified = assertImage(targetUrl, targetPid);
            imagePatch = { url: verified.url, publicId: verified.publicId };
          }

          const row = await tx.galleryImage.update({
            where: { id },
            data: {
              ...imagePatch,
              ...(input.caption !== undefined ? { caption: input.caption } : {}),
              ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
            },
          });
          return {
            updated: row,
            oldPublicId: existing.publicId,
            newPublicId: row.publicId,
          };
        }),
      );

      await cleanupOldAsset(oldPublicId, newPublicId);
      onCacheInvalidate();
      return updated;
    },

    async deleteGalleryImage(id: string) {
      const oldPublicId = await withDbRetry(() =>
        db.$transaction(async (tx) => {
          const existing = await tx.galleryImage.findUnique({ where: { id } });
          if (!existing) throw new AppHttpError(404, 'Record not found');
          await tx.galleryImage.delete({ where: { id } });
          return existing.publicId;
        }),
      );
      await cleanupOldAsset(oldPublicId);
      onCacheInvalidate();
    },

    async reorderGalleryImages(ids: string[]) {
      await withDbRetry(() =>
        db.$transaction(async (tx) => {
          const rows = await tx.galleryImage.findMany({ select: { id: true } });
          validateReorderSet(
            rows.map((r) => r.id),
            ids,
          );
          for (let i = 0; i < ids.length; i += 1) {
            const id = ids[i];
            if (id) {
              await tx.galleryImage.update({ where: { id }, data: { sortOrder: i + 1 } });
            }
          }
        }),
      );
      onCacheInvalidate();
    },

    // --- GearItems ---
    listGearItems() {
      return withDbRetry(() => db.gearItem.findMany({ orderBy: { sortOrder: 'asc' } }));
    },

    async getGearItem(id: string) {
      const row = await withDbRetry(() => db.gearItem.findUnique({ where: { id } }));
      if (!row) throw new AppHttpError(404, 'Record not found');
      return row;
    },

    async createGearItem(input: {
      name: string;
      description: string;
      priceInr: number | null;
      imageUrl: string;
      imagePublicId: string | null;
      isAvailable: boolean;
      isActive: boolean;
    }) {
      const verifiedImage = assertImage(input.imageUrl, input.imagePublicId);

      const created = await withDbRetry(() =>
        db.$transaction(async (tx) => {
          const maxRow = await tx.gearItem.findFirst({
            orderBy: { sortOrder: 'desc' },
            select: { sortOrder: true },
          });
          return tx.gearItem.create({
            data: {
              name: input.name,
              description: input.description,
              priceInr: input.priceInr,
              imageUrl: verifiedImage.url,
              imagePublicId: verifiedImage.publicId,
              isAvailable: input.isAvailable,
              isActive: input.isActive,
              sortOrder: (maxRow?.sortOrder ?? 0) + 1,
            },
          });
        }),
      );
      onCacheInvalidate();
      return created;
    },

    async updateGearItem(
      id: string,
      input: {
        name?: string;
        description?: string;
        priceInr?: number | null;
        imageUrl?: string;
        imagePublicId?: string | null;
        isAvailable?: boolean;
        isActive?: boolean;
      },
    ) {
      const { updated, oldPublicId, newPublicId } = await withDbRetry(() =>
        db.$transaction(async (tx) => {
          const existing = await tx.gearItem.findUnique({ where: { id } });
          if (!existing) throw new AppHttpError(404, 'Record not found');

          let imagePatch: { imageUrl?: string; imagePublicId?: string | null } = {};
          if (input.imageUrl !== undefined || input.imagePublicId !== undefined) {
            const targetUrl = input.imageUrl ?? existing.imageUrl;
            const targetPid =
              input.imagePublicId !== undefined ? input.imagePublicId : existing.imagePublicId;
            const verified = assertImage(targetUrl, targetPid);
            imagePatch = { imageUrl: verified.url, imagePublicId: verified.publicId };
          }

          const row = await tx.gearItem.update({
            where: { id },
            data: {
              ...(input.name !== undefined ? { name: input.name } : {}),
              ...(input.description !== undefined ? { description: input.description } : {}),
              ...(input.priceInr !== undefined ? { priceInr: input.priceInr } : {}),
              ...imagePatch,
              ...(input.isAvailable !== undefined ? { isAvailable: input.isAvailable } : {}),
              ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
            },
          });
          return {
            updated: row,
            oldPublicId: existing.imagePublicId,
            newPublicId: row.imagePublicId,
          };
        }),
      );

      await cleanupOldAsset(oldPublicId, newPublicId);
      onCacheInvalidate();
      return updated;
    },

    async deleteGearItem(id: string) {
      const oldPublicId = await withDbRetry(() =>
        db.$transaction(async (tx) => {
          const existing = await tx.gearItem.findUnique({ where: { id } });
          if (!existing) throw new AppHttpError(404, 'Record not found');
          await tx.gearItem.delete({ where: { id } });
          return existing.imagePublicId;
        }),
      );
      await cleanupOldAsset(oldPublicId);
      onCacheInvalidate();
    },

    async reorderGearItems(ids: string[]) {
      await withDbRetry(() =>
        db.$transaction(async (tx) => {
          const rows = await tx.gearItem.findMany({ select: { id: true } });
          validateReorderSet(
            rows.map((r) => r.id),
            ids,
          );
          for (let i = 0; i < ids.length; i += 1) {
            const id = ids[i];
            if (id) {
              await tx.gearItem.update({ where: { id }, data: { sortOrder: i + 1 } });
            }
          }
        }),
      );
      onCacheInvalidate();
    },
  };
}
