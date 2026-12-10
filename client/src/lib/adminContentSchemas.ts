import { z } from 'zod';
import { isValidEmailAddress, isValidMapEmbedUrl } from './links';

export const CONTENT_LIMITS = {
  URL_MAX_LENGTH: 2000,
  PUBLIC_ID_MAX_LENGTH: 160,
  UPLOAD_MAX_BYTES: 5 * 1024 * 1024,
  SPECIALTIES_MAX_COUNT: 8,
  SPECIALTY_MAX_LENGTH: 40,
  TRAINER_ACHIEVEMENTS_MAX_COUNT: 6,
  TRAINER_ACHIEVEMENT_MAX_LENGTH: 100,
  ACHIEVEMENT_YEAR_MIN: 1950,
  ACHIEVEMENT_YEAR_MAX: 2100,
  FEATURES_MAX_COUNT: 10,
  FEATURE_MAX_LENGTH: 120,
  STATS_MAX_COUNT: 6,
  STAT_LABEL_MAX_LENGTH: 60,
  STAT_VALUE_MAX_LENGTH: 20,
  STAT_SUFFIX_MAX_LENGTH: 16,
  PRICE_MAX_INR: 1_000_000,
} as const;

export const ALLOWED_UPLOAD_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export const PLACEHOLDER_IMAGE_PATHS = {
  hero: '/placeholders/hero.svg',
  class: '/placeholders/class.svg',
  trainer: '/placeholders/trainer.svg',
  gallery1: '/placeholders/gallery-1.svg',
  gallery2: '/placeholders/gallery-2.svg',
  gear: '/placeholders/gear.svg',
} as const;

const ALL_PLACEHOLDER_SET = new Set<string>(Object.values(PLACEHOLDER_IMAGE_PATHS));

export function isPlaceholderImageUrl(url: string | null | undefined): boolean {
  if (!url) {
    return false;
  }
  return ALL_PLACEHOLDER_SET.has(url.trim());
}

export function validateUploadFile(file: {
  type: string;
  size: number;
}): { ok: true } | { ok: false; message: string } {
  const normalizedType = file.type.trim().toLowerCase();
  if (!ALLOWED_UPLOAD_MIME_TYPES.includes(normalizedType as (typeof ALLOWED_UPLOAD_MIME_TYPES)[number])) {
    return { ok: false, message: 'Only JPEG, PNG, and WebP images are allowed.' };
  }
  if (!Number.isFinite(file.size) || file.size <= 0) {
    return { ok: false, message: 'Selected image file appears to be empty.' };
  }
  if (file.size > CONTENT_LIMITS.UPLOAD_MAX_BYTES) {
    return { ok: false, message: 'Image must be 5 MB or smaller.' };
  }
  return { ok: true };
}

export const DAY_NAMES_BY_NUMBER = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export const WEEKDAY_OPTIONS_MON_FIRST = [
  { value: 1, label: 'Monday' },
  { value: 2, label: 'Tuesday' },
  { value: 3, label: 'Wednesday' },
  { value: 4, label: 'Thursday' },
  { value: 5, label: 'Friday' },
  { value: 6, label: 'Saturday' },
  { value: 0, label: 'Sunday' },
] as const;

export const OPENING_HOUR_DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

const TIME_24H_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;
const WHATSAPP_DIGITS_REGEX = /^\d{10,15}$/;
const INSTAGRAM_HOSTS = new Set(['instagram.com', 'www.instagram.com']);
const FACEBOOK_HOSTS = new Set([
  'facebook.com',
  'www.facebook.com',
  'm.facebook.com',
  'fb.com',
  'www.fb.com',
]);
const YOUTUBE_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be']);

function parseHttpsNoCredsUrl(raw: string): URL | null {
  const trimmed = raw.trim();
  if (trimmed.length === 0 || trimmed.length > CONTENT_LIMITS.URL_MAX_LENGTH) {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' || parsed.username !== '' || parsed.password !== '') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function isValidInstagramUrl(raw: string): boolean {
  const parsed = parseHttpsNoCredsUrl(raw);
  return parsed !== null && INSTAGRAM_HOSTS.has(parsed.hostname.toLowerCase());
}

export function isValidFacebookUrl(raw: string): boolean {
  const parsed = parseHttpsNoCredsUrl(raw);
  return parsed !== null && FACEBOOK_HOSTS.has(parsed.hostname.toLowerCase());
}

export function isValidYoutubeUrl(raw: string): boolean {
  const parsed = parseHttpsNoCredsUrl(raw);
  return parsed !== null && YOUTUBE_HOSTS.has(parsed.hostname.toLowerCase());
}

export function containsIframeMarkup(raw: string): boolean {
  return /<\s*iframe/i.test(raw);
}

export function isStartBeforeEndTime(startTime: string, endTime: string): boolean {
  const start = startTime.trim();
  const end = endTime.trim();
  if (!TIME_24H_REGEX.test(start) || !TIME_24H_REGEX.test(end)) {
    return false;
  }
  return start < end;
}

export function moveReorderId(
  ids: readonly string[],
  index: number,
  direction: 'up' | 'down',
): string[] | null {
  if (index < 0 || index >= ids.length) {
    return null;
  }
  const targetIndex = direction === 'up' ? index - 1 : index + 1;
  if (targetIndex < 0 || targetIndex >= ids.length) {
    return null;
  }
  const copy = [...ids];
  const currentItem = copy[index];
  const targetItem = copy[targetIndex];
  if (currentItem === undefined || targetItem === undefined) {
    return null;
  }
  copy[index] = targetItem;
  copy[targetIndex] = currentItem;
  return copy;
}

export function addStringListItem(
  items: readonly string[],
  rawValue: string,
  maxItems: number,
  maxLength: number,
): { ok: true; items: string[] } | { ok: false; message: string } {
  const clean = rawValue.trim().replace(/\s+/g, ' ');
  if (clean.length === 0) {
    return { ok: false, message: 'Enter text before adding.' };
  }
  if (clean.length > maxLength) {
    return { ok: false, message: `Each entry must be at most ${maxLength} characters.` };
  }
  if (items.length >= maxItems) {
    return { ok: false, message: `At most ${maxItems} entries are allowed.` };
  }
  return { ok: true, items: [...items, clean] };
}

export function removeStringListItem(items: readonly string[], index: number): string[] {
  return items.filter((_, i) => i !== index);
}

function stripControlChars(value: string): string {
  let out = '';
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code === 0x0a || code === 0x0d || (code > 0x1f && code !== 0x7f)) {
      out += value[i];
    }
  }
  return out.replace(/\r\n?/g, '\n').trim();
}

function cleanSingleLine(value: string): string {
  return stripControlChars(value).replace(/\s+/g, ' ');
}

function singleLineTextSchema(min: number, max: number, label: string) {
  return z
    .string()
    .refine((val) => cleanSingleLine(val).length >= min, `${label} must be at least ${min} characters.`)
    .refine((val) => cleanSingleLine(val).length <= max, `${label} must be at most ${max} characters.`);
}

function multiLineTextSchema(min: number, max: number, label: string) {
  return z
    .string()
    .refine((val) => stripControlChars(val).length >= min, `${label} must be at least ${min} characters.`)
    .refine((val) => stripControlChars(val).length <= max, `${label} must be at most ${max} characters.`);
}

function optionalSingleLineTextSchema(max: number, label: string) {
  return z
    .string()
    .refine((val) => cleanSingleLine(val).length <= max, `${label} must be at most ${max} characters.`);
}

function optionalMultiLineTextSchema(max: number, label: string) {
  return z
    .string()
    .refine((val) => stripControlChars(val).length <= max, `${label} must be at most ${max} characters.`);
}

export const adminUploadResponseSchema = z.object({
  url: z.string(),
  publicId: z.string(),
});

export const adminHighlightRecordSchema = z.object({
  id: z.string(),
  title: z.string(),
  text: z.string(),
  sortOrder: z.number(),
  isActive: z.boolean(),
});

export const adminAchievementRecordSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  year: z.number().nullable(),
  sortOrder: z.number(),
  isActive: z.boolean(),
});

export const adminTestimonialRecordSchema = z.object({
  id: z.string(),
  name: z.string(),
  detail: z.string().nullable(),
  quote: z.string(),
  sortOrder: z.number(),
  isActive: z.boolean(),
});

export const adminClassRecordSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  description: z.string(),
  imageUrl: z.string(),
  imagePublicId: z.string().nullable(),
  sortOrder: z.number(),
  isActive: z.boolean(),
});

export const adminTrainerRecordSchema = z.object({
  id: z.string(),
  name: z.string(),
  title: z.string(),
  bio: z.string(),
  specialties: z.array(z.string()),
  achievements: z.array(z.string()).default([]),
  photoUrl: z.string(),
  photoPublicId: z.string().nullable(),
  sortOrder: z.number(),
  isActive: z.boolean(),
});

export const adminScheduleRecordSchema = z.object({
  id: z.string(),
  classTypeId: z.string(),
  trainerId: z.string().nullable(),
  dayOfWeek: z.number(),
  startTime: z.string(),
  endTime: z.string(),
  isActive: z.boolean(),
  classType: z.object({ id: z.string(), name: z.string() }).optional(),
  trainer: z.object({ id: z.string(), name: z.string() }).nullable().optional(),
});

export const adminPricingRecordSchema = z.object({
  id: z.string(),
  name: z.string(),
  priceInr: z.number(),
  periodLabel: z.string(),
  description: z.string(),
  features: z.array(z.string()),
  isHighlighted: z.boolean(),
  sortOrder: z.number(),
  isActive: z.boolean(),
});

export const adminGalleryRecordSchema = z.object({
  id: z.string(),
  url: z.string(),
  publicId: z.string().nullable(),
  caption: z.string(),
  sortOrder: z.number(),
  isActive: z.boolean(),
});

export const adminGearRecordSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  priceInr: z.number().nullable(),
  imageUrl: z.string(),
  imagePublicId: z.string().nullable(),
  isAvailable: z.boolean(),
  sortOrder: z.number(),
  isActive: z.boolean(),
});

export const openingHourEntrySchema = z.object({
  day: z.enum(OPENING_HOUR_DAYS),
  open: z.string().trim().regex(TIME_24H_REGEX, 'Use HH:mm 24-hour format.'),
  close: z.string().trim().regex(TIME_24H_REGEX, 'Use HH:mm 24-hour format.'),
  isClosed: z.boolean(),
});

export const statEntrySchema = z.object({
  label: singleLineTextSchema(1, CONTENT_LIMITS.STAT_LABEL_MAX_LENGTH, 'Stat label'),
  value: singleLineTextSchema(1, CONTENT_LIMITS.STAT_VALUE_MAX_LENGTH, 'Stat value'),
  suffix: z
    .string()
    .refine(
      (val) => cleanSingleLine(val).length <= CONTENT_LIMITS.STAT_SUFFIX_MAX_LENGTH,
      `Suffix must be at most ${CONTENT_LIMITS.STAT_SUFFIX_MAX_LENGTH} characters.`,
    ),
});

export const adminSiteSettingRecordSchema = z.object({
  id: z.string(),
  gymName: z.string(),
  tagline: z.string(),
  heroTitle: z.string(),
  heroSubtitle: z.string(),
  aboutText: z.string(),
  phone: z.string(),
  whatsappNumber: z.string(),
  email: z.string().nullable(),
  address: z.string(),
  mapEmbedUrl: z.string().nullable(),
  instagramUrl: z.string().nullable(),
  facebookUrl: z.string().nullable(),
  youtubeUrl: z.string().nullable(),
  openingHours: z.array(openingHourEntrySchema),
  stats: z.array(
    z.object({
      label: z.string(),
      value: z.union([z.string(), z.number()]),
      suffix: z.string().optional(),
    }),
  ),
  heroImageUrl: z.string(),
  heroImagePublicId: z.string().nullable(),
});

export const highlightFormSchema = z.object({
  title: singleLineTextSchema(2, 80, 'Title'),
  text: multiLineTextSchema(2, 500, 'Description'),
  isActive: z.boolean(),
});

export const achievementFormSchema = z.object({
  title: singleLineTextSchema(2, 120, 'Title'),
  description: optionalMultiLineTextSchema(300, 'Description'),
  year: z
    .string()
    .trim()
    .refine((val) => {
      if (val === '') {
        return true;
      }
      if (!/^\d{4}$/.test(val)) {
        return false;
      }
      const n = Number(val);
      return (
        Number.isInteger(n) &&
        n >= CONTENT_LIMITS.ACHIEVEMENT_YEAR_MIN &&
        n <= CONTENT_LIMITS.ACHIEVEMENT_YEAR_MAX
      );
    }, `Enter a year between ${CONTENT_LIMITS.ACHIEVEMENT_YEAR_MIN} and ${CONTENT_LIMITS.ACHIEVEMENT_YEAR_MAX}, or leave blank.`),
  isActive: z.boolean(),
});

export const testimonialFormSchema = z.object({
  name: singleLineTextSchema(2, 80, 'Name'),
  detail: optionalSingleLineTextSchema(80, 'Detail'),
  quote: multiLineTextSchema(10, 600, 'Quote'),
  isActive: z.boolean(),
});

export const classFormSchema = z.object({
  name: singleLineTextSchema(2, 80, 'Class name'),
  description: multiLineTextSchema(5, 1000, 'Description'),
  imageUrl: singleLineTextSchema(1, CONTENT_LIMITS.URL_MAX_LENGTH, 'Class image'),
  imagePublicId: z.string().nullable(),
  isActive: z.boolean(),
});

export const trainerFormSchema = z.object({
  name: singleLineTextSchema(2, 80, 'Trainer name'),
  title: singleLineTextSchema(2, 100, 'Role / Title'),
  bio: multiLineTextSchema(5, 1500, 'Bio'),
  specialties: z
    .array(singleLineTextSchema(1, CONTENT_LIMITS.SPECIALTY_MAX_LENGTH, 'Specialty'))
    .max(CONTENT_LIMITS.SPECIALTIES_MAX_COUNT, 'At most 8 specialties are allowed.'),
  achievements: z
    .array(singleLineTextSchema(1, CONTENT_LIMITS.TRAINER_ACHIEVEMENT_MAX_LENGTH, 'Achievement'))
    .max(CONTENT_LIMITS.TRAINER_ACHIEVEMENTS_MAX_COUNT, 'At most 6 achievements are allowed.'),
  photoUrl: singleLineTextSchema(1, CONTENT_LIMITS.URL_MAX_LENGTH, 'Trainer photo'),
  photoPublicId: z.string().nullable(),
  isActive: z.boolean(),
});

export const scheduleFormSchema = z
  .object({
    classTypeId: z.string().trim().min(1, 'Please select a class.'),
    trainerId: z.string().trim(),
    dayOfWeek: z.number().int().min(0).max(6),
    startTime: z.string().trim().regex(TIME_24H_REGEX, 'Choose a valid start time (HH:mm).'),
    endTime: z.string().trim().regex(TIME_24H_REGEX, 'Choose a valid end time (HH:mm).'),
    isActive: z.boolean(),
  })
  .refine((val) => isStartBeforeEndTime(val.startTime, val.endTime), {
    message: 'Start time must be before end time.',
    path: ['endTime'],
  });

export const pricingFormSchema = z.object({
  name: singleLineTextSchema(2, 80, 'Plan name'),
  priceInr: z
    .string()
    .trim()
    .regex(/^\d+$/, 'Enter a whole rupee amount.')
    .refine((val) => {
      const n = Number(val);
      return Number.isInteger(n) && n >= 1 && n <= CONTENT_LIMITS.PRICE_MAX_INR;
    }, `Price must be between ₹1 and ₹${CONTENT_LIMITS.PRICE_MAX_INR.toLocaleString('en-IN')}.`),
  periodLabel: singleLineTextSchema(1, 40, 'Billing period'),
  description: multiLineTextSchema(5, 400, 'Description'),
  features: z
    .array(singleLineTextSchema(1, CONTENT_LIMITS.FEATURE_MAX_LENGTH, 'Feature'))
    .max(CONTENT_LIMITS.FEATURES_MAX_COUNT, 'At most 10 features are allowed.'),
  isHighlighted: z.boolean(),
  isActive: z.boolean(),
});

export const galleryFormSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1, 'Please upload a photo.')
    .max(CONTENT_LIMITS.URL_MAX_LENGTH, 'Image URL is too long.')
    .refine(
      (val) => !isPlaceholderImageUrl(val),
      'Gallery requires a real uploaded photo (JPEG, PNG, or WebP).',
    ),
  publicId: z.string().nullable(),
  caption: singleLineTextSchema(1, 200, 'Caption'),
  isActive: z.boolean(),
});

export const gearFormSchema = z.object({
  name: singleLineTextSchema(2, 100, 'Item name'),
  description: multiLineTextSchema(5, 600, 'Description'),
  priceInr: z
    .string()
    .trim()
    .refine((val) => {
      if (val === '') {
        return true;
      }
      if (!/^\d+$/.test(val)) {
        return false;
      }
      const n = Number(val);
      return Number.isInteger(n) && n >= 1 && n <= CONTENT_LIMITS.PRICE_MAX_INR;
    }, `Leave blank for price on enquiry, or enter whole rupees up to ₹${CONTENT_LIMITS.PRICE_MAX_INR.toLocaleString('en-IN')}.`),
  imageUrl: singleLineTextSchema(1, CONTENT_LIMITS.URL_MAX_LENGTH, 'Gear image'),
  imagePublicId: z.string().nullable(),
  isAvailable: z.boolean(),
  isActive: z.boolean(),
});

export const siteSettingsFormSchema = z.object({
  gymName: singleLineTextSchema(2, 100, 'Gym name'),
  tagline: singleLineTextSchema(2, 160, 'Tagline'),
  heroTitle: singleLineTextSchema(2, 140, 'Hero title'),
  heroSubtitle: singleLineTextSchema(2, 280, 'Hero subtitle'),
  aboutText: multiLineTextSchema(10, 3000, 'About text'),
  phone: singleLineTextSchema(6, 30, 'Phone'),
  whatsappNumber: z
    .string()
    .trim()
    .regex(WHATSAPP_DIGITS_REGEX, 'WhatsApp number must contain 10 to 15 digits only (e.g. 919876543210).'),
  email: z
    .string()
    .trim()
    .max(254, 'Email is too long.')
    .refine((val) => val === '' || isValidEmailAddress(val), 'Enter a valid email address or leave blank.'),
  address: multiLineTextSchema(5, 300, 'Address'),
  mapEmbedUrl: z.string().superRefine((val, ctx) => {
    const trimmed = val.trim();
    if (trimmed === '') {
      return;
    }
    if (containsIframeMarkup(trimmed)) {
      ctx.addIssue({
        code: 'custom',
        message: 'Paste ONLY the URL inside src="...", not the full <iframe> embed code.',
      });
      return;
    }
    if (!isValidMapEmbedUrl(trimmed)) {
      ctx.addIssue({
        code: 'custom',
        message: 'Map embed URL must start with https://www.google.com/maps/embed.',
      });
    }
  }),
  instagramUrl: z
    .string()
    .trim()
    .refine(
      (val) => val === '' || isValidInstagramUrl(val),
      'Instagram URL must be an https://instagram.com URL.',
    ),
  facebookUrl: z
    .string()
    .trim()
    .refine(
      (val) => val === '' || isValidFacebookUrl(val),
      'Facebook URL must be an https://facebook.com or https://fb.com URL.',
    ),
  youtubeUrl: z
    .string()
    .trim()
    .refine(
      (val) => val === '' || isValidYoutubeUrl(val),
      'YouTube URL must be an https://youtube.com or https://youtu.be URL.',
    ),
  openingHours: z.array(openingHourEntrySchema).min(1).max(7),
  stats: z.array(statEntrySchema).max(CONTENT_LIMITS.STATS_MAX_COUNT, 'At most 6 stats are allowed.'),
  heroImageUrl: singleLineTextSchema(1, CONTENT_LIMITS.URL_MAX_LENGTH, 'Hero image'),
  heroImagePublicId: z.string().nullable(),
});

export type AdminHighlightRecord = z.infer<typeof adminHighlightRecordSchema>;
export type AdminAchievementRecord = z.infer<typeof adminAchievementRecordSchema>;
export type AdminTestimonialRecord = z.infer<typeof adminTestimonialRecordSchema>;
export type AdminClassRecord = z.infer<typeof adminClassRecordSchema>;
export type AdminTrainerRecord = z.infer<typeof adminTrainerRecordSchema>;
export type AdminScheduleRecord = z.infer<typeof adminScheduleRecordSchema>;
export type AdminPricingRecord = z.infer<typeof adminPricingRecordSchema>;
export type AdminGalleryRecord = z.infer<typeof adminGalleryRecordSchema>;
export type AdminGearRecord = z.infer<typeof adminGearRecordSchema>;
export type AdminSiteSettingRecord = z.infer<typeof adminSiteSettingRecordSchema>;

export type HighlightFormValues = z.infer<typeof highlightFormSchema>;
export type AchievementFormValues = z.infer<typeof achievementFormSchema>;
export type TestimonialFormValues = z.infer<typeof testimonialFormSchema>;
export type ClassFormValues = z.infer<typeof classFormSchema>;
export type TrainerFormValues = z.infer<typeof trainerFormSchema>;
export type ScheduleFormValues = z.infer<typeof scheduleFormSchema>;
export type PricingFormValues = z.infer<typeof pricingFormSchema>;
export type GalleryFormValues = z.infer<typeof galleryFormSchema>;
export type GearFormValues = z.infer<typeof gearFormSchema>;
export type SiteSettingsFormValues = z.infer<typeof siteSettingsFormSchema>;
export type OpeningHourFormEntry = z.infer<typeof openingHourEntrySchema>;
export type StatFormEntry = z.infer<typeof statEntrySchema>;
