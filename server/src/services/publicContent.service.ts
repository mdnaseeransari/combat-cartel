import type { TtlCache } from '../lib/cache';
import { publicContentCache } from '../lib/cache';
import { PUBLIC_CACHE_TTL_MS } from '../lib/limits';
import {
  openingHoursSchema,
  statsSchema,
  type OpeningHourEntry,
  type StatEntry,
} from '../lib/siteContentTypes';
import type { DbRetryFn } from './health.service';

export interface PublicSiteSettingDto {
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
}

export interface PublicHighlightDto {
  id: string;
  title: string;
  text: string;
}

export interface PublicAchievementDto {
  id: string;
  title: string;
  description: string | null;
  year: number | null;
}

export interface PublicTestimonialDto {
  id: string;
  name: string;
  detail: string | null;
  quote: string;
}

export interface PublicClassDto {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
}

export interface PublicTrainerDto {
  id: string;
  name: string;
  title: string;
  bio: string;
  specialties: string[];
  achievements: string[];
  photoUrl: string;
}

export interface PublicScheduleSlotDto {
  id: string;
  startTime: string;
  endTime: string;
  classType: {
    id: string;
    name: string;
    slug: string;
  };
  trainer: {
    id: string;
    name: string;
  } | null;
}

export interface PublicScheduleDayDto {
  dayOfWeek: number;
  dayName: string;
  slots: PublicScheduleSlotDto[];
}

export interface PublicPricingPlanDto {
  id: string;
  name: string;
  periodLabel: string;
  description: string;
  features: string[];
  isHighlighted: boolean;
}

export interface PublicGalleryImageDto {
  id: string;
  url: string;
  caption: string;
}

export interface PublicGearItemDto {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  isAvailable: boolean;
}

export interface PublicContentDb {
  siteSetting: {
    findFirst: (args: {
      select: {
        gymName: true;
        tagline: true;
        heroTitle: true;
        heroSubtitle: true;
        aboutText: true;
        phone: true;
        whatsappNumber: true;
        email: true;
        address: true;
        mapEmbedUrl: true;
        instagramUrl: true;
        facebookUrl: true;
        youtubeUrl: true;
        openingHours: true;
        stats: true;
        heroImageUrl: true;
      };
    }) => Promise<{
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
    } | null>;
  };
  highlight: {
    findMany: (args: {
      where: { isActive: true };
      orderBy: { sortOrder: 'asc' };
      select: { id: true; title: true; text: true };
    }) => Promise<PublicHighlightDto[]>;
  };
  achievement: {
    findMany: (args: {
      where: { isActive: true };
      orderBy: { sortOrder: 'asc' };
      select: { id: true; title: true; description: true; year: true };
    }) => Promise<PublicAchievementDto[]>;
  };
  testimonial: {
    findMany: (args: {
      where: { isActive: true };
      orderBy: { sortOrder: 'asc' };
      select: { id: true; name: true; detail: true; quote: true };
    }) => Promise<PublicTestimonialDto[]>;
  };
  classType: {
    findMany: (args: {
      where: { isActive: true };
      orderBy: { sortOrder: 'asc' };
      select: { id: true; name: true; slug: true; description: true; imageUrl: true };
    }) => Promise<PublicClassDto[]>;
  };
  trainer: {
    findMany: (args: {
      where: { isActive: true };
      orderBy: { sortOrder: 'asc' };
      select: {
        id: true;
        name: true;
        title: true;
        bio: true;
        specialties: true;
        achievements: true;
        photoUrl: true;
      };
    }) => Promise<PublicTrainerDto[]>;
  };
  scheduleSlot: {
    findMany: (args: {
      where: { isActive: true; classType: { isActive: true } };
      orderBy: Array<{ dayOfWeek: 'asc' } | { startTime: 'asc' }>;
      select: {
        id: true;
        dayOfWeek: true;
        startTime: true;
        endTime: true;
        classType: { select: { id: true; name: true; slug: true } };
        trainer: { select: { id: true; name: true; isActive: true } };
      };
    }) => Promise<
      Array<{
        id: string;
        dayOfWeek: number;
        startTime: string;
        endTime: string;
        classType: { id: string; name: string; slug: string };
        trainer: { id: string; name: string; isActive: boolean } | null;
      }>
    >;
  };
  pricingPlan: {
    findMany: (args: {
      where: { isActive: true };
      orderBy: { sortOrder: 'asc' };
      select: {
        id: true;
        name: true;
        periodLabel: true;
        description: true;
        features: true;
        isHighlighted: true;
      };
    }) => Promise<PublicPricingPlanDto[]>;
  };
  galleryImage: {
    findMany: (args: {
      where: { isActive: true };
      orderBy: { sortOrder: 'asc' };
      select: { id: true; url: true; caption: true };
    }) => Promise<PublicGalleryImageDto[]>;
  };
  gearItem: {
    findMany: (args: {
      where: { isActive: true };
      orderBy: { sortOrder: 'asc' };
      select: {
        id: true;
        name: true;
        description: true;
        imageUrl: true;
        isAvailable: true;
      };
    }) => Promise<PublicGearItemDto[]>;
  };
}

export interface PublicContentServiceDeps {
  db: PublicContentDb;
  withDbRetry: DbRetryFn;
  cache?: TtlCache;
}

const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

async function cachedRead<T>(
  cache: TtlCache,
  key: string,
  loader: () => Promise<T>,
): Promise<T> {
  const existing = cache.get<T>(key);
  if (existing !== undefined) {
    return existing;
  }
  const fresh = await loader();
  cache.set(key, fresh, PUBLIC_CACHE_TTL_MS);
  return fresh;
}

export function createPublicContentService({
  db,
  withDbRetry,
  cache = publicContentCache,
}: PublicContentServiceDeps) {
  return {
    getSettings(): Promise<PublicSiteSettingDto | null> {
      return cachedRead(cache, 'public:settings', async () => {
        const row = await withDbRetry(() =>
          db.siteSetting.findFirst({
            select: {
              gymName: true,
              tagline: true,
              heroTitle: true,
              heroSubtitle: true,
              aboutText: true,
              phone: true,
              whatsappNumber: true,
              email: true,
              address: true,
              mapEmbedUrl: true,
              instagramUrl: true,
              facebookUrl: true,
              youtubeUrl: true,
              openingHours: true,
              stats: true,
              heroImageUrl: true,
            },
          }),
        );

        if (!row) {
          return null;
        }

        const parsedOpeningHours = openingHoursSchema.safeParse(row.openingHours);
        const parsedStats = statsSchema.safeParse(row.stats);

        return {
          gymName: row.gymName,
          tagline: row.tagline,
          heroTitle: row.heroTitle,
          heroSubtitle: row.heroSubtitle,
          aboutText: row.aboutText,
          phone: row.phone,
          whatsappNumber: row.whatsappNumber,
          email: row.email,
          address: row.address,
          mapEmbedUrl: row.mapEmbedUrl,
          instagramUrl: row.instagramUrl,
          facebookUrl: row.facebookUrl,
          youtubeUrl: row.youtubeUrl,
          openingHours: parsedOpeningHours.success ? parsedOpeningHours.data : [],
          stats: parsedStats.success ? parsedStats.data : [],
          heroImageUrl: row.heroImageUrl,
        };
      });
    },

    getHighlights(): Promise<PublicHighlightDto[]> {
      return cachedRead(cache, 'public:highlights', async () => {
        const rows = await withDbRetry(() =>
          db.highlight.findMany({
            where: { isActive: true },
            orderBy: { sortOrder: 'asc' },
            select: { id: true, title: true, text: true },
          }),
        );
        return rows.map((row) => ({ id: row.id, title: row.title, text: row.text }));
      });
    },

    getAchievements(): Promise<PublicAchievementDto[]> {
      return cachedRead(cache, 'public:achievements', async () => {
        const rows = await withDbRetry(() =>
          db.achievement.findMany({
            where: { isActive: true },
            orderBy: { sortOrder: 'asc' },
            select: { id: true, title: true, description: true, year: true },
          }),
        );
        return rows.map((row) => ({
          id: row.id,
          title: row.title,
          description: row.description,
          year: row.year,
        }));
      });
    },

    getTestimonials(): Promise<PublicTestimonialDto[]> {
      return cachedRead(cache, 'public:testimonials', async () => {
        const rows = await withDbRetry(() =>
          db.testimonial.findMany({
            where: { isActive: true },
            orderBy: { sortOrder: 'asc' },
            select: { id: true, name: true, detail: true, quote: true },
          }),
        );
        return rows.map((row) => ({
          id: row.id,
          name: row.name,
          detail: row.detail,
          quote: row.quote,
        }));
      });
    },

    getClasses(): Promise<PublicClassDto[]> {
      return cachedRead(cache, 'public:classes', async () => {
        const rows = await withDbRetry(() =>
          db.classType.findMany({
            where: { isActive: true },
            orderBy: { sortOrder: 'asc' },
            select: { id: true, name: true, slug: true, description: true, imageUrl: true },
          }),
        );
        return rows.map((row) => ({
          id: row.id,
          name: row.name,
          slug: row.slug,
          description: row.description,
          imageUrl: row.imageUrl,
        }));
      });
    },

    getTrainers(): Promise<PublicTrainerDto[]> {
      return cachedRead(cache, 'public:trainers', async () => {
        const rows = await withDbRetry(() =>
          db.trainer.findMany({
            where: { isActive: true },
            orderBy: { sortOrder: 'asc' },
            select: {
              id: true,
              name: true,
              title: true,
              bio: true,
              specialties: true,
              achievements: true,
              photoUrl: true,
            },
          }),
        );
        return rows.map((row) => ({
          id: row.id,
          name: row.name,
          title: row.title,
          bio: row.bio,
          specialties: [...row.specialties],
          achievements: [...row.achievements],
          photoUrl: row.photoUrl,
        }));
      });
    },

    getSchedule(): Promise<PublicScheduleDayDto[]> {
      return cachedRead(cache, 'public:schedule', async () => {
        const rows = await withDbRetry(() =>
          db.scheduleSlot.findMany({
            where: { isActive: true, classType: { isActive: true } },
            orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
            select: {
              id: true,
              dayOfWeek: true,
              startTime: true,
              endTime: true,
              classType: { select: { id: true, name: true, slug: true } },
              trainer: { select: { id: true, name: true, isActive: true } },
            },
          }),
        );

        const grouped = new Map<number, PublicScheduleSlotDto[]>();
        for (const row of rows) {
          const list = grouped.get(row.dayOfWeek) ?? [];
          list.push({
            id: row.id,
            startTime: row.startTime,
            endTime: row.endTime,
            classType: {
              id: row.classType.id,
              name: row.classType.name,
              slug: row.classType.slug,
            },
            trainer:
              row.trainer && row.trainer.isActive
                ? { id: row.trainer.id, name: row.trainer.name }
                : null,
          });
          grouped.set(row.dayOfWeek, list);
        }

        return Array.from(grouped.entries())
          .sort(([a], [b]) => a - b)
          .map(([dayOfWeek, slots]) => ({
            dayOfWeek,
            dayName: DAY_NAMES[dayOfWeek] ?? 'Day',
            slots,
          }));
      });
    },

    getPricing(): Promise<PublicPricingPlanDto[]> {
      return cachedRead(cache, 'public:pricing', async () => {
        const rows = await withDbRetry(() =>
          db.pricingPlan.findMany({
            where: { isActive: true },
            orderBy: { sortOrder: 'asc' },
            select: {
              id: true,
              name: true,
              periodLabel: true,
              description: true,
              features: true,
              isHighlighted: true,
            },
          }),
        );
        return rows.map((row) => ({
          id: row.id,
          name: row.name,
          periodLabel: row.periodLabel,
          description: row.description,
          features: [...row.features],
          isHighlighted: row.isHighlighted,
        }));
      });
    },

    getGallery(): Promise<PublicGalleryImageDto[]> {
      return cachedRead(cache, 'public:gallery', async () => {
        const rows = await withDbRetry(() =>
          db.galleryImage.findMany({
            where: { isActive: true },
            orderBy: { sortOrder: 'asc' },
            select: { id: true, url: true, caption: true },
          }),
        );
        return rows.map((row) => ({ id: row.id, url: row.url, caption: row.caption }));
      });
    },

    getGear(): Promise<PublicGearItemDto[]> {
      return cachedRead(cache, 'public:gear', async () => {
        const rows = await withDbRetry(() =>
          db.gearItem.findMany({
            where: { isActive: true },
            orderBy: { sortOrder: 'asc' },
            select: {
              id: true,
              name: true,
              description: true,
              imageUrl: true,
              isAvailable: true,
            },
          }),
        );
        return rows.map((row) => ({
          id: row.id,
          name: row.name,
          description: row.description,
          imageUrl: row.imageUrl,
          isAvailable: row.isAvailable,
        }));
      });
    },
  };
}
