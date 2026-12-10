import { z } from 'zod';

export const openingHourSchema = z.object({
  day: z.string(),
  open: z.string(),
  close: z.string(),
  isClosed: z.boolean(),
});

export const statItemSchema = z.object({
  label: z.string(),
  value: z.union([z.string(), z.number()]),
  suffix: z.string().optional(),
});

export const publicSettingsSchema = z
  .object({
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
    openingHours: z.array(openingHourSchema),
    stats: z.array(statItemSchema),
    heroImageUrl: z.string(),
  })
  .nullable();

export const publicHighlightSchema = z.object({
  id: z.string(),
  title: z.string(),
  text: z.string(),
});

export const publicHighlightsResponseSchema = z.object({
  items: z.array(publicHighlightSchema),
});

export const publicAchievementSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  year: z.number().nullable(),
});

export const publicAchievementsResponseSchema = z.object({
  items: z.array(publicAchievementSchema),
});

export const publicTestimonialSchema = z.object({
  id: z.string(),
  name: z.string(),
  detail: z.string().nullable(),
  quote: z.string(),
});

export const publicTestimonialsResponseSchema = z.object({
  items: z.array(publicTestimonialSchema),
});

export const publicClassSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  description: z.string(),
  imageUrl: z.string(),
});

export const publicClassesResponseSchema = z.object({
  items: z.array(publicClassSchema),
});

export const publicTrainerSchema = z.object({
  id: z.string(),
  name: z.string(),
  title: z.string(),
  bio: z.string(),
  specialties: z.array(z.string()),
  achievements: z.array(z.string()),
  photoUrl: z.string(),
});

export const publicTrainersResponseSchema = z.object({
  items: z.array(publicTrainerSchema),
});

export const publicScheduleSlotSchema = z.object({
  id: z.string(),
  startTime: z.string(),
  endTime: z.string(),
  classType: z.object({
    id: z.string(),
    name: z.string(),
    slug: z.string(),
  }),
  trainer: z
    .object({
      id: z.string(),
      name: z.string(),
    })
    .nullable(),
});

export const publicScheduleDaySchema = z.object({
  dayOfWeek: z.number(),
  dayName: z.string(),
  slots: z.array(publicScheduleSlotSchema),
});

export const publicScheduleResponseSchema = z.object({
  days: z.array(publicScheduleDaySchema),
});

export const publicPricingPlanSchema = z.object({
  id: z.string(),
  name: z.string(),
  periodLabel: z.string(),
  description: z.string(),
  features: z.array(z.string()),
  isHighlighted: z.boolean(),
});

export const publicPricingResponseSchema = z.object({
  items: z.array(publicPricingPlanSchema),
});

export const publicGalleryImageSchema = z.object({
  id: z.string(),
  url: z.string(),
  caption: z.string(),
});

export const publicGalleryResponseSchema = z.object({
  items: z.array(publicGalleryImageSchema),
});

export const publicGearItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  imageUrl: z.string(),
  isAvailable: z.boolean(),
});

export const publicGearResponseSchema = z.object({
  items: z.array(publicGearItemSchema),
});

export const apiErrorPayloadSchema = z.object({
  error: z.string().optional(),
  fields: z.record(z.string(), z.string()).optional(),
});

export const publicSubmissionResponseSchema = z.object({
  ok: z.literal(true),
  message: z.string(),
});

export type PublicSiteSettings = z.infer<typeof publicSettingsSchema>;
export type PublicHighlight = z.infer<typeof publicHighlightSchema>;
export type PublicAchievement = z.infer<typeof publicAchievementSchema>;
export type PublicTestimonial = z.infer<typeof publicTestimonialSchema>;
export type PublicClass = z.infer<typeof publicClassSchema>;
export type PublicTrainer = z.infer<typeof publicTrainerSchema>;
export type PublicScheduleDay = z.infer<typeof publicScheduleDaySchema>;
export type PublicPricingPlan = z.infer<typeof publicPricingPlanSchema>;
export type PublicGalleryImage = z.infer<typeof publicGalleryImageSchema>;
export type PublicGearItem = z.infer<typeof publicGearItemSchema>;
export type PublicSubmissionResponse = z.infer<typeof publicSubmissionResponseSchema>;
