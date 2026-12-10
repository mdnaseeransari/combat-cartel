import { Router } from 'express';
import { z } from 'zod';
import {
  cuidSchema,
  hhmmTimeSchema,
  idParamSchema,
  logAdminWrite,
  optionalPlainTextSchema,
  plainTextSchema,
  reorderBodySchema,
} from '../../lib/adminSchemas';
import type { ImageUploader } from '../../lib/cloudinary';
import { EMAIL_MAX_LENGTH, URL_MAX_LENGTH } from '../../lib/limits';
import type { AppLogger } from '../../lib/logger';
import { openingHoursSchema, statsSchema } from '../../lib/siteContentTypes';
import {
  isValidFacebookUrl,
  isValidGoogleMapsEmbedUrl,
  isValidInstagramUrl,
  isValidYoutubeUrl,
} from '../../lib/urlRules';
import { createAdminWriteRateLimiter } from '../../middleware/rateLimiter';
import { validateBody, validateParams } from '../../middleware/validate';
import {
  createAdminContentService,
  type AdminContentDb,
} from '../../services/adminContent.service';
import type { DbRetryFn } from '../../services/health.service';

export interface AdminContentRouterDeps {
  db: AdminContentDb;
  withDbRetry: DbRetryFn;
  imageUploader: ImageUploader;
  cloudinaryCloudName?: string;
  cloudinaryFolder: string;
  logger: AppLogger;
  onCacheInvalidate?: () => void;
}

const optionalPublicIdSchema = z
  .union([z.string().trim().min(1).max(160), z.null()])
  .optional()
  .transform((value) => value ?? null);

function optionalAllowlistedUrlSchema(
  validator: (value: string) => boolean,
  errorMessage: string,
) {
  return z
    .union([z.string(), z.null()])
    .optional()
    .transform((value, ctx) => {
      if (value === undefined || value === null) {
        return null;
      }
      const trimmed = value.trim();
      if (trimmed.length === 0) {
        return null;
      }
      if (trimmed.length > URL_MAX_LENGTH || !validator(trimmed)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: errorMessage,
        });
        return z.NEVER;
      }
      return trimmed;
    });
}

const optionalSettingsEmailSchema = z
  .union([z.string(), z.null()])
  .optional()
  .transform((value, ctx) => {
    if (value === undefined || value === null) {
      return null;
    }
    const trimmed = value.trim().toLowerCase();
    if (trimmed.length === 0) {
      return null;
    }
    if (trimmed.length > EMAIL_MAX_LENGTH || !z.string().email().safeParse(trimmed).success) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Enter a valid email address',
      });
      return z.NEVER;
    }
    return trimmed;
  });

const siteSettingsBodySchema = z
  .object({
    gymName: plainTextSchema({ min: 2, max: 100, singleLine: true, label: 'Gym name' }),
    tagline: plainTextSchema({ min: 2, max: 160, singleLine: true, label: 'Tagline' }),
    heroTitle: plainTextSchema({ min: 2, max: 140, singleLine: true, label: 'Hero title' }),
    heroSubtitle: plainTextSchema({ min: 2, max: 280, singleLine: true, label: 'Hero subtitle' }),
    aboutText: plainTextSchema({ min: 10, max: 3000, label: 'About text' }),
    phone: plainTextSchema({ min: 6, max: 30, singleLine: true, label: 'Phone' }),
    whatsappNumber: z
      .string({ message: 'WhatsApp number is required' })
      .trim()
      .regex(/^\d{10,15}$/, 'WhatsApp number must contain 10 to 15 digits only'),
    email: optionalSettingsEmailSchema,
    address: plainTextSchema({ min: 5, max: 300, label: 'Address' }),
    mapEmbedUrl: optionalAllowlistedUrlSchema(
      isValidGoogleMapsEmbedUrl,
      'Map embed URL must start with https://www.google.com/maps/embed',
    ),
    instagramUrl: optionalAllowlistedUrlSchema(
      isValidInstagramUrl,
      'Instagram URL must be an https://instagram.com URL',
    ),
    facebookUrl: optionalAllowlistedUrlSchema(
      isValidFacebookUrl,
      'Facebook URL must be an https://facebook.com URL',
    ),
    youtubeUrl: optionalAllowlistedUrlSchema(
      isValidYoutubeUrl,
      'YouTube URL must be an https://youtube.com or https://youtu.be URL',
    ),
    openingHours: openingHoursSchema,
    stats: statsSchema,
    heroImageUrl: plainTextSchema({ min: 1, max: URL_MAX_LENGTH, singleLine: true, label: 'Hero image URL' }),
    heroImagePublicId: optionalPublicIdSchema,
  })
  .strict();

function optionalPlainTextUpdateSchema(options: {
  max: number;
  singleLine?: boolean;
  label?: string;
}) {
  const inner = optionalPlainTextSchema(options);
  return z
    .union([z.string(), z.null()])
    .optional()
    .transform((value, ctx) => {
      if (value === undefined) {
        return undefined;
      }
      const parsed = inner.safeParse(value);
      if (!parsed.success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: parsed.error.issues[0]?.message ?? `${options.label ?? 'Field'} is invalid`,
        });
        return z.NEVER;
      }
      return parsed.data;
    });
}

const highlightCreateSchema = z
  .object({
    title: plainTextSchema({ min: 2, max: 80, singleLine: true, label: 'Title' }),
    text: plainTextSchema({ min: 2, max: 500, label: 'Text' }),
    isActive: z.boolean().default(true),
  })
  .strict();

const highlightUpdateSchema = z
  .object({
    title: plainTextSchema({ min: 2, max: 80, singleLine: true, label: 'Title' }).optional(),
    text: plainTextSchema({ min: 2, max: 500, label: 'Text' }).optional(),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine((val) => Object.keys(val).length > 0, 'At least one field must be provided');

const achievementCreateSchema = z
  .object({
    title: plainTextSchema({ min: 2, max: 120, singleLine: true, label: 'Title' }),
    description: optionalPlainTextSchema({ max: 300, label: 'Description' }),
    year: z
      .union([z.number().int().min(1950).max(2100), z.null()])
      .optional()
      .transform((value) => value ?? null),
    isActive: z.boolean().default(true),
  })
  .strict();

const achievementUpdateSchema = z
  .object({
    title: plainTextSchema({ min: 2, max: 120, singleLine: true, label: 'Title' }).optional(),
    description: optionalPlainTextUpdateSchema({ max: 300, label: 'Description' }),
    year: z.union([z.number().int().min(1950).max(2100), z.null()]).optional(),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine((val) => Object.keys(val).length > 0, 'At least one field must be provided');

const testimonialCreateSchema = z
  .object({
    name: plainTextSchema({ min: 2, max: 80, singleLine: true, label: 'Name' }),
    detail: optionalPlainTextSchema({ max: 80, singleLine: true, label: 'Detail' }),
    quote: plainTextSchema({ min: 10, max: 600, label: 'Quote' }),
    isActive: z.boolean().default(true),
  })
  .strict();

const testimonialUpdateSchema = z
  .object({
    name: plainTextSchema({ min: 2, max: 80, singleLine: true, label: 'Name' }).optional(),
    detail: optionalPlainTextUpdateSchema({ max: 80, singleLine: true, label: 'Detail' }),
    quote: plainTextSchema({ min: 10, max: 600, label: 'Quote' }).optional(),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine((val) => Object.keys(val).length > 0, 'At least one field must be provided');

const classCreateSchema = z
  .object({
    name: plainTextSchema({ min: 2, max: 80, singleLine: true, label: 'Class name' }),
    description: plainTextSchema({ min: 5, max: 1000, label: 'Description' }),
    imageUrl: plainTextSchema({ min: 1, max: URL_MAX_LENGTH, singleLine: true, label: 'Image URL' }),
    imagePublicId: optionalPublicIdSchema,
    isActive: z.boolean().default(true),
  })
  .strict();

const classUpdateSchema = z
  .object({
    name: plainTextSchema({ min: 2, max: 80, singleLine: true, label: 'Class name' }).optional(),
    description: plainTextSchema({ min: 5, max: 1000, label: 'Description' }).optional(),
    imageUrl: plainTextSchema({ min: 1, max: URL_MAX_LENGTH, singleLine: true, label: 'Image URL' }).optional(),
    imagePublicId: z.union([z.string().trim().min(1).max(160), z.null()]).optional(),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine((val) => Object.keys(val).length > 0, 'At least one field must be provided');

const specialtiesSchema = z
  .array(plainTextSchema({ min: 1, max: 40, singleLine: true, label: 'Specialty' }))
  .max(8, 'At most 8 specialties are allowed');

const trainerAchievementsSchema = z
  .array(plainTextSchema({ min: 1, max: 100, singleLine: true, label: 'Achievement' }))
  .max(6, 'At most 6 achievements are allowed');

const trainerCreateSchema = z
  .object({
    name: plainTextSchema({ min: 2, max: 80, singleLine: true, label: 'Name' }),
    title: plainTextSchema({ min: 2, max: 100, singleLine: true, label: 'Title' }),
    bio: plainTextSchema({ min: 5, max: 1500, label: 'Bio' }),
    specialties: specialtiesSchema,
    achievements: trainerAchievementsSchema.default([]),
    photoUrl: plainTextSchema({ min: 1, max: URL_MAX_LENGTH, singleLine: true, label: 'Photo URL' }),
    photoPublicId: optionalPublicIdSchema,
    isActive: z.boolean().default(true),
  })
  .strict();

const trainerUpdateSchema = z
  .object({
    name: plainTextSchema({ min: 2, max: 80, singleLine: true, label: 'Name' }).optional(),
    title: plainTextSchema({ min: 2, max: 100, singleLine: true, label: 'Title' }).optional(),
    bio: plainTextSchema({ min: 5, max: 1500, label: 'Bio' }).optional(),
    specialties: specialtiesSchema.optional(),
    achievements: trainerAchievementsSchema.optional(),
    photoUrl: plainTextSchema({ min: 1, max: URL_MAX_LENGTH, singleLine: true, label: 'Photo URL' }).optional(),
    photoPublicId: z.union([z.string().trim().min(1).max(160), z.null()]).optional(),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine((val) => Object.keys(val).length > 0, 'At least one field must be provided');

const scheduleCreateSchema = z
  .object({
    classTypeId: cuidSchema,
    trainerId: z.union([cuidSchema, z.null()]).optional().transform((v) => v ?? null),
    dayOfWeek: z.number().int().min(0).max(6),
    startTime: hhmmTimeSchema,
    endTime: hhmmTimeSchema,
    isActive: z.boolean().default(true),
  })
  .strict()
  .refine((val) => val.startTime < val.endTime, {
    message: 'Start time must be before end time',
    path: ['endTime'],
  });

const scheduleUpdateSchema = z
  .object({
    classTypeId: cuidSchema.optional(),
    trainerId: z.union([cuidSchema, z.null()]).optional(),
    dayOfWeek: z.number().int().min(0).max(6).optional(),
    startTime: hhmmTimeSchema.optional(),
    endTime: hhmmTimeSchema.optional(),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine((val) => Object.keys(val).length > 0, 'At least one field must be provided');

const featuresSchema = z
  .array(plainTextSchema({ min: 1, max: 120, singleLine: true, label: 'Feature' }))
  .max(10, 'At most 10 features are allowed');

const pricingCreateSchema = z
  .object({
    name: plainTextSchema({ min: 2, max: 80, singleLine: true, label: 'Plan name' }),
    priceInr: z.number().int().min(1).max(1_000_000),
    periodLabel: plainTextSchema({ min: 1, max: 40, singleLine: true, label: 'Period label' }),
    description: plainTextSchema({ min: 5, max: 400, label: 'Description' }),
    features: featuresSchema,
    isHighlighted: z.boolean().default(false),
    isActive: z.boolean().default(true),
  })
  .strict();

const pricingUpdateSchema = z
  .object({
    name: plainTextSchema({ min: 2, max: 80, singleLine: true, label: 'Plan name' }).optional(),
    priceInr: z.number().int().min(1).max(1_000_000).optional(),
    periodLabel: plainTextSchema({ min: 1, max: 40, singleLine: true, label: 'Period label' }).optional(),
    description: plainTextSchema({ min: 5, max: 400, label: 'Description' }).optional(),
    features: featuresSchema.optional(),
    isHighlighted: z.boolean().optional(),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine((val) => Object.keys(val).length > 0, 'At least one field must be provided');

const galleryCreateSchema = z
  .object({
    url: plainTextSchema({ min: 1, max: URL_MAX_LENGTH, singleLine: true, label: 'Image URL' }),
    publicId: optionalPublicIdSchema,
    caption: plainTextSchema({ min: 1, max: 200, singleLine: true, label: 'Caption' }),
    isActive: z.boolean().default(true),
  })
  .strict();

const galleryUpdateSchema = z
  .object({
    url: plainTextSchema({ min: 1, max: URL_MAX_LENGTH, singleLine: true, label: 'Image URL' }).optional(),
    publicId: z.union([z.string().trim().min(1).max(160), z.null()]).optional(),
    caption: plainTextSchema({ min: 1, max: 200, singleLine: true, label: 'Caption' }).optional(),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine((val) => Object.keys(val).length > 0, 'At least one field must be provided');

const gearCreateSchema = z
  .object({
    name: plainTextSchema({ min: 2, max: 100, singleLine: true, label: 'Item name' }),
    description: plainTextSchema({ min: 5, max: 600, label: 'Description' }),
    priceInr: z.union([z.number().int().min(1).max(1_000_000), z.null()]).optional().transform((v) => v ?? null),
    imageUrl: plainTextSchema({ min: 1, max: URL_MAX_LENGTH, singleLine: true, label: 'Image URL' }),
    imagePublicId: optionalPublicIdSchema,
    isAvailable: z.boolean().default(true),
    isActive: z.boolean().default(true),
  })
  .strict();

const gearUpdateSchema = z
  .object({
    name: plainTextSchema({ min: 2, max: 100, singleLine: true, label: 'Item name' }).optional(),
    description: plainTextSchema({ min: 5, max: 600, label: 'Description' }).optional(),
    priceInr: z.union([z.number().int().min(1).max(1_000_000), z.null()]).optional(),
    imageUrl: plainTextSchema({ min: 1, max: URL_MAX_LENGTH, singleLine: true, label: 'Image URL' }).optional(),
    imagePublicId: z.union([z.string().trim().min(1).max(160), z.null()]).optional(),
    isAvailable: z.boolean().optional(),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine((val) => Object.keys(val).length > 0, 'At least one field must be provided');

export function createAdminContentRouter(deps: AdminContentRouterDeps): Router {
  const router = Router();
  const writeLimiter = createAdminWriteRateLimiter();
  const service = createAdminContentService({
    db: deps.db,
    withDbRetry: deps.withDbRetry,
    imageUploader: deps.imageUploader,
    cloudinaryCloudName: deps.cloudinaryCloudName,
    cloudinaryFolder: deps.cloudinaryFolder,
    logger: deps.logger,
    onCacheInvalidate: deps.onCacheInvalidate,
  });

  // --- Site Settings ---
  router.get('/settings', async (_req, res) => {
    const item = await service.getSettings();
    res.status(200).json({ item });
  });

  router.put(
    '/settings',
    writeLimiter,
    validateBody(siteSettingsBodySchema),
    async (req, res) => {
      const body = req.body as z.infer<typeof siteSettingsBodySchema>;
      const item = await service.updateSettings(body);
      logAdminWrite(deps.logger, {
        resource: 'siteSetting',
        action: 'update',
        recordId: item.id,
        reqId: req.id,
      });
      res.status(200).json({ item });
    },
  );

  // --- Highlights ---
  router.get('/highlights', async (_req, res) => {
    const items = await service.listHighlights();
    res.status(200).json({ items });
  });

  router.put(
    '/highlights/reorder',
    writeLimiter,
    validateBody(reorderBodySchema),
    async (req, res) => {
      const body = req.body as z.infer<typeof reorderBodySchema>;
      await service.reorderHighlights(body.ids);
      logAdminWrite(deps.logger, { resource: 'highlight', action: 'reorder', reqId: req.id });
      res.status(200).json({ ok: true });
    },
  );

  router.get('/highlights/:id', validateParams(idParamSchema), async (req, res) => {
    const { id } = req.params as z.infer<typeof idParamSchema>;
    const item = await service.getHighlight(id);
    res.status(200).json({ item });
  });

  router.post(
    '/highlights',
    writeLimiter,
    validateBody(highlightCreateSchema),
    async (req, res) => {
      const body = req.body as z.infer<typeof highlightCreateSchema>;
      const item = await service.createHighlight(body);
      logAdminWrite(deps.logger, {
        resource: 'highlight',
        action: 'create',
        recordId: item.id,
        reqId: req.id,
      });
      res.status(201).json({ item });
    },
  );

  router.put(
    '/highlights/:id',
    writeLimiter,
    validateParams(idParamSchema),
    validateBody(highlightUpdateSchema),
    async (req, res) => {
      const { id } = req.params as z.infer<typeof idParamSchema>;
      const body = req.body as z.infer<typeof highlightUpdateSchema>;
      const item = await service.updateHighlight(id, body);
      logAdminWrite(deps.logger, {
        resource: 'highlight',
        action: 'update',
        recordId: id,
        reqId: req.id,
      });
      res.status(200).json({ item });
    },
  );

  router.delete(
    '/highlights/:id',
    writeLimiter,
    validateParams(idParamSchema),
    async (req, res) => {
      const { id } = req.params as z.infer<typeof idParamSchema>;
      await service.deleteHighlight(id);
      logAdminWrite(deps.logger, {
        resource: 'highlight',
        action: 'delete',
        recordId: id,
        reqId: req.id,
      });
      res.status(200).json({ ok: true });
    },
  );

  // --- Achievements ---
  router.get('/achievements', async (_req, res) => {
    const items = await service.listAchievements();
    res.status(200).json({ items });
  });

  router.put(
    '/achievements/reorder',
    writeLimiter,
    validateBody(reorderBodySchema),
    async (req, res) => {
      const body = req.body as z.infer<typeof reorderBodySchema>;
      await service.reorderAchievements(body.ids);
      logAdminWrite(deps.logger, { resource: 'achievement', action: 'reorder', reqId: req.id });
      res.status(200).json({ ok: true });
    },
  );

  router.get('/achievements/:id', validateParams(idParamSchema), async (req, res) => {
    const { id } = req.params as z.infer<typeof idParamSchema>;
    const item = await service.getAchievement(id);
    res.status(200).json({ item });
  });

  router.post(
    '/achievements',
    writeLimiter,
    validateBody(achievementCreateSchema),
    async (req, res) => {
      const body = req.body as z.infer<typeof achievementCreateSchema>;
      const item = await service.createAchievement(body);
      logAdminWrite(deps.logger, {
        resource: 'achievement',
        action: 'create',
        recordId: item.id,
        reqId: req.id,
      });
      res.status(201).json({ item });
    },
  );

  router.put(
    '/achievements/:id',
    writeLimiter,
    validateParams(idParamSchema),
    validateBody(achievementUpdateSchema),
    async (req, res) => {
      const { id } = req.params as z.infer<typeof idParamSchema>;
      const body = req.body as z.infer<typeof achievementUpdateSchema>;
      const item = await service.updateAchievement(id, body);
      logAdminWrite(deps.logger, {
        resource: 'achievement',
        action: 'update',
        recordId: id,
        reqId: req.id,
      });
      res.status(200).json({ item });
    },
  );

  router.delete(
    '/achievements/:id',
    writeLimiter,
    validateParams(idParamSchema),
    async (req, res) => {
      const { id } = req.params as z.infer<typeof idParamSchema>;
      await service.deleteAchievement(id);
      logAdminWrite(deps.logger, {
        resource: 'achievement',
        action: 'delete',
        recordId: id,
        reqId: req.id,
      });
      res.status(200).json({ ok: true });
    },
  );

  // --- Testimonials ---
  router.get('/testimonials', async (_req, res) => {
    const items = await service.listTestimonials();
    res.status(200).json({ items });
  });

  router.put(
    '/testimonials/reorder',
    writeLimiter,
    validateBody(reorderBodySchema),
    async (req, res) => {
      const body = req.body as z.infer<typeof reorderBodySchema>;
      await service.reorderTestimonials(body.ids);
      logAdminWrite(deps.logger, { resource: 'testimonial', action: 'reorder', reqId: req.id });
      res.status(200).json({ ok: true });
    },
  );

  router.get('/testimonials/:id', validateParams(idParamSchema), async (req, res) => {
    const { id } = req.params as z.infer<typeof idParamSchema>;
    const item = await service.getTestimonial(id);
    res.status(200).json({ item });
  });

  router.post(
    '/testimonials',
    writeLimiter,
    validateBody(testimonialCreateSchema),
    async (req, res) => {
      const body = req.body as z.infer<typeof testimonialCreateSchema>;
      const item = await service.createTestimonial(body);
      logAdminWrite(deps.logger, {
        resource: 'testimonial',
        action: 'create',
        recordId: item.id,
        reqId: req.id,
      });
      res.status(201).json({ item });
    },
  );

  router.put(
    '/testimonials/:id',
    writeLimiter,
    validateParams(idParamSchema),
    validateBody(testimonialUpdateSchema),
    async (req, res) => {
      const { id } = req.params as z.infer<typeof idParamSchema>;
      const body = req.body as z.infer<typeof testimonialUpdateSchema>;
      const item = await service.updateTestimonial(id, body);
      logAdminWrite(deps.logger, {
        resource: 'testimonial',
        action: 'update',
        recordId: id,
        reqId: req.id,
      });
      res.status(200).json({ item });
    },
  );

  router.delete(
    '/testimonials/:id',
    writeLimiter,
    validateParams(idParamSchema),
    async (req, res) => {
      const { id } = req.params as z.infer<typeof idParamSchema>;
      await service.deleteTestimonial(id);
      logAdminWrite(deps.logger, {
        resource: 'testimonial',
        action: 'delete',
        recordId: id,
        reqId: req.id,
      });
      res.status(200).json({ ok: true });
    },
  );

  // --- Classes ---
  router.get('/classes', async (_req, res) => {
    const items = await service.listClasses();
    res.status(200).json({ items });
  });

  router.put(
    '/classes/reorder',
    writeLimiter,
    validateBody(reorderBodySchema),
    async (req, res) => {
      const body = req.body as z.infer<typeof reorderBodySchema>;
      await service.reorderClasses(body.ids);
      logAdminWrite(deps.logger, { resource: 'classType', action: 'reorder', reqId: req.id });
      res.status(200).json({ ok: true });
    },
  );

  router.get('/classes/:id', validateParams(idParamSchema), async (req, res) => {
    const { id } = req.params as z.infer<typeof idParamSchema>;
    const item = await service.getClass(id);
    res.status(200).json({ item });
  });

  router.post(
    '/classes',
    writeLimiter,
    validateBody(classCreateSchema),
    async (req, res) => {
      const body = req.body as z.infer<typeof classCreateSchema>;
      const item = await service.createClass(body);
      logAdminWrite(deps.logger, {
        resource: 'classType',
        action: 'create',
        recordId: item.id,
        reqId: req.id,
      });
      res.status(201).json({ item });
    },
  );

  router.put(
    '/classes/:id',
    writeLimiter,
    validateParams(idParamSchema),
    validateBody(classUpdateSchema),
    async (req, res) => {
      const { id } = req.params as z.infer<typeof idParamSchema>;
      const body = req.body as z.infer<typeof classUpdateSchema>;
      const item = await service.updateClass(id, body);
      logAdminWrite(deps.logger, {
        resource: 'classType',
        action: 'update',
        recordId: id,
        reqId: req.id,
      });
      res.status(200).json({ item });
    },
  );

  router.delete(
    '/classes/:id',
    writeLimiter,
    validateParams(idParamSchema),
    async (req, res) => {
      const { id } = req.params as z.infer<typeof idParamSchema>;
      await service.deleteClass(id);
      logAdminWrite(deps.logger, {
        resource: 'classType',
        action: 'delete',
        recordId: id,
        reqId: req.id,
      });
      res.status(200).json({ ok: true });
    },
  );

  // --- Trainers ---
  router.get('/trainers', async (_req, res) => {
    const items = await service.listTrainers();
    res.status(200).json({ items });
  });

  router.put(
    '/trainers/reorder',
    writeLimiter,
    validateBody(reorderBodySchema),
    async (req, res) => {
      const body = req.body as z.infer<typeof reorderBodySchema>;
      await service.reorderTrainers(body.ids);
      logAdminWrite(deps.logger, { resource: 'trainer', action: 'reorder', reqId: req.id });
      res.status(200).json({ ok: true });
    },
  );

  router.get('/trainers/:id', validateParams(idParamSchema), async (req, res) => {
    const { id } = req.params as z.infer<typeof idParamSchema>;
    const item = await service.getTrainer(id);
    res.status(200).json({ item });
  });

  router.post(
    '/trainers',
    writeLimiter,
    validateBody(trainerCreateSchema),
    async (req, res) => {
      const body = req.body as z.infer<typeof trainerCreateSchema>;
      const item = await service.createTrainer(body);
      logAdminWrite(deps.logger, {
        resource: 'trainer',
        action: 'create',
        recordId: item.id,
        reqId: req.id,
      });
      res.status(201).json({ item });
    },
  );

  router.put(
    '/trainers/:id',
    writeLimiter,
    validateParams(idParamSchema),
    validateBody(trainerUpdateSchema),
    async (req, res) => {
      const { id } = req.params as z.infer<typeof idParamSchema>;
      const body = req.body as z.infer<typeof trainerUpdateSchema>;
      const item = await service.updateTrainer(id, body);
      logAdminWrite(deps.logger, {
        resource: 'trainer',
        action: 'update',
        recordId: id,
        reqId: req.id,
      });
      res.status(200).json({ item });
    },
  );

  router.delete(
    '/trainers/:id',
    writeLimiter,
    validateParams(idParamSchema),
    async (req, res) => {
      const { id } = req.params as z.infer<typeof idParamSchema>;
      await service.deleteTrainer(id);
      logAdminWrite(deps.logger, {
        resource: 'trainer',
        action: 'delete',
        recordId: id,
        reqId: req.id,
      });
      res.status(200).json({ ok: true });
    },
  );

  // --- Schedule ---
  router.get('/schedule', async (_req, res) => {
    const items = await service.listScheduleSlots();
    res.status(200).json({ items });
  });

  router.get('/schedule/:id', validateParams(idParamSchema), async (req, res) => {
    const { id } = req.params as z.infer<typeof idParamSchema>;
    const item = await service.getScheduleSlot(id);
    res.status(200).json({ item });
  });

  router.post(
    '/schedule',
    writeLimiter,
    validateBody(scheduleCreateSchema),
    async (req, res) => {
      const body = req.body as z.infer<typeof scheduleCreateSchema>;
      const item = await service.createScheduleSlot(body);
      logAdminWrite(deps.logger, {
        resource: 'scheduleSlot',
        action: 'create',
        recordId: item.id,
        reqId: req.id,
      });
      res.status(201).json({ item });
    },
  );

  router.put(
    '/schedule/:id',
    writeLimiter,
    validateParams(idParamSchema),
    validateBody(scheduleUpdateSchema),
    async (req, res) => {
      const { id } = req.params as z.infer<typeof idParamSchema>;
      const body = req.body as z.infer<typeof scheduleUpdateSchema>;
      const item = await service.updateScheduleSlot(id, body);
      logAdminWrite(deps.logger, {
        resource: 'scheduleSlot',
        action: 'update',
        recordId: id,
        reqId: req.id,
      });
      res.status(200).json({ item });
    },
  );

  router.delete(
    '/schedule/:id',
    writeLimiter,
    validateParams(idParamSchema),
    async (req, res) => {
      const { id } = req.params as z.infer<typeof idParamSchema>;
      await service.deleteScheduleSlot(id);
      logAdminWrite(deps.logger, {
        resource: 'scheduleSlot',
        action: 'delete',
        recordId: id,
        reqId: req.id,
      });
      res.status(200).json({ ok: true });
    },
  );

  // --- Pricing ---
  router.get('/pricing', async (_req, res) => {
    const items = await service.listPricingPlans();
    res.status(200).json({ items });
  });

  router.put(
    '/pricing/reorder',
    writeLimiter,
    validateBody(reorderBodySchema),
    async (req, res) => {
      const body = req.body as z.infer<typeof reorderBodySchema>;
      await service.reorderPricingPlans(body.ids);
      logAdminWrite(deps.logger, { resource: 'pricingPlan', action: 'reorder', reqId: req.id });
      res.status(200).json({ ok: true });
    },
  );

  router.get('/pricing/:id', validateParams(idParamSchema), async (req, res) => {
    const { id } = req.params as z.infer<typeof idParamSchema>;
    const item = await service.getPricingPlan(id);
    res.status(200).json({ item });
  });

  router.post(
    '/pricing',
    writeLimiter,
    validateBody(pricingCreateSchema),
    async (req, res) => {
      const body = req.body as z.infer<typeof pricingCreateSchema>;
      const item = await service.createPricingPlan(body);
      logAdminWrite(deps.logger, {
        resource: 'pricingPlan',
        action: 'create',
        recordId: item.id,
        reqId: req.id,
      });
      res.status(201).json({ item });
    },
  );

  router.put(
    '/pricing/:id',
    writeLimiter,
    validateParams(idParamSchema),
    validateBody(pricingUpdateSchema),
    async (req, res) => {
      const { id } = req.params as z.infer<typeof idParamSchema>;
      const body = req.body as z.infer<typeof pricingUpdateSchema>;
      const item = await service.updatePricingPlan(id, body);
      logAdminWrite(deps.logger, {
        resource: 'pricingPlan',
        action: 'update',
        recordId: id,
        reqId: req.id,
      });
      res.status(200).json({ item });
    },
  );

  router.delete(
    '/pricing/:id',
    writeLimiter,
    validateParams(idParamSchema),
    async (req, res) => {
      const { id } = req.params as z.infer<typeof idParamSchema>;
      await service.deletePricingPlan(id);
      logAdminWrite(deps.logger, {
        resource: 'pricingPlan',
        action: 'delete',
        recordId: id,
        reqId: req.id,
      });
      res.status(200).json({ ok: true });
    },
  );

  // --- Gallery ---
  router.get('/gallery', async (_req, res) => {
    const items = await service.listGalleryImages();
    res.status(200).json({ items });
  });

  router.put(
    '/gallery/reorder',
    writeLimiter,
    validateBody(reorderBodySchema),
    async (req, res) => {
      const body = req.body as z.infer<typeof reorderBodySchema>;
      await service.reorderGalleryImages(body.ids);
      logAdminWrite(deps.logger, { resource: 'galleryImage', action: 'reorder', reqId: req.id });
      res.status(200).json({ ok: true });
    },
  );

  router.get('/gallery/:id', validateParams(idParamSchema), async (req, res) => {
    const { id } = req.params as z.infer<typeof idParamSchema>;
    const item = await service.getGalleryImage(id);
    res.status(200).json({ item });
  });

  router.post(
    '/gallery',
    writeLimiter,
    validateBody(galleryCreateSchema),
    async (req, res) => {
      const body = req.body as z.infer<typeof galleryCreateSchema>;
      const item = await service.createGalleryImage(body);
      logAdminWrite(deps.logger, {
        resource: 'galleryImage',
        action: 'create',
        recordId: item.id,
        reqId: req.id,
      });
      res.status(201).json({ item });
    },
  );

  router.put(
    '/gallery/:id',
    writeLimiter,
    validateParams(idParamSchema),
    validateBody(galleryUpdateSchema),
    async (req, res) => {
      const { id } = req.params as z.infer<typeof idParamSchema>;
      const body = req.body as z.infer<typeof galleryUpdateSchema>;
      const item = await service.updateGalleryImage(id, body);
      logAdminWrite(deps.logger, {
        resource: 'galleryImage',
        action: 'update',
        recordId: id,
        reqId: req.id,
      });
      res.status(200).json({ item });
    },
  );

  router.delete(
    '/gallery/:id',
    writeLimiter,
    validateParams(idParamSchema),
    async (req, res) => {
      const { id } = req.params as z.infer<typeof idParamSchema>;
      await service.deleteGalleryImage(id);
      logAdminWrite(deps.logger, {
        resource: 'galleryImage',
        action: 'delete',
        recordId: id,
        reqId: req.id,
      });
      res.status(200).json({ ok: true });
    },
  );

  // --- Gear ---
  router.get('/gear', async (_req, res) => {
    const items = await service.listGearItems();
    res.status(200).json({ items });
  });

  router.put(
    '/gear/reorder',
    writeLimiter,
    validateBody(reorderBodySchema),
    async (req, res) => {
      const body = req.body as z.infer<typeof reorderBodySchema>;
      await service.reorderGearItems(body.ids);
      logAdminWrite(deps.logger, { resource: 'gearItem', action: 'reorder', reqId: req.id });
      res.status(200).json({ ok: true });
    },
  );

  router.get('/gear/:id', validateParams(idParamSchema), async (req, res) => {
    const { id } = req.params as z.infer<typeof idParamSchema>;
    const item = await service.getGearItem(id);
    res.status(200).json({ item });
  });

  router.post('/gear', writeLimiter, validateBody(gearCreateSchema), async (req, res) => {
    const body = req.body as z.infer<typeof gearCreateSchema>;
    const item = await service.createGearItem(body);
    logAdminWrite(deps.logger, {
      resource: 'gearItem',
      action: 'create',
      recordId: item.id,
      reqId: req.id,
    });
    res.status(201).json({ item });
  });

  router.put(
    '/gear/:id',
    writeLimiter,
    validateParams(idParamSchema),
    validateBody(gearUpdateSchema),
    async (req, res) => {
      const { id } = req.params as z.infer<typeof idParamSchema>;
      const body = req.body as z.infer<typeof gearUpdateSchema>;
      const item = await service.updateGearItem(id, body);
      logAdminWrite(deps.logger, {
        resource: 'gearItem',
        action: 'update',
        recordId: id,
        reqId: req.id,
      });
      res.status(200).json({ item });
    },
  );

  router.delete(
    '/gear/:id',
    writeLimiter,
    validateParams(idParamSchema),
    async (req, res) => {
      const { id } = req.params as z.infer<typeof idParamSchema>;
      await service.deleteGearItem(id);
      logAdminWrite(deps.logger, {
        resource: 'gearItem',
        action: 'delete',
        recordId: id,
        reqId: req.id,
      });
      res.status(200).json({ ok: true });
    },
  );

  return router;
}
