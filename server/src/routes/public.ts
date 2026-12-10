import { Router } from 'express';
import { z } from 'zod';
import type { TtlCache } from '../lib/cache';
import {
  BOOKING_MAX_DAYS_AHEAD,
  CLASS_TYPE_ID_MAX_LENGTH,
  EMAIL_MAX_LENGTH,
  ENQUIRY_MESSAGE_MAX_LENGTH,
  ENQUIRY_MESSAGE_MIN_LENGTH,
  HONEYPOT_MAX_LENGTH,
  IST_TIMEZONE,
  NAME_MAX_LENGTH,
  NAME_MIN_LENGTH,
  NAME_RAW_MAX_LENGTH,
  PHONE_RAW_MAX_LENGTH,
  TRIAL_MESSAGE_MAX_LENGTH,
  TURNSTILE_TOKEN_MAX_LENGTH,
} from '../lib/limits';
import { normalizeIndianPhone } from '../lib/phone';
import type { TurnstileVerifier } from '../lib/turnstile';
import { requireAllowedOrigin } from '../middleware/originGuard';
import { createFormRateLimiter } from '../middleware/rateLimiter';
import { validateBody } from '../middleware/validate';
import type { DbRetryFn } from '../services/health.service';
import {
  createPublicContentService,
  type PublicContentDb,
} from '../services/publicContent.service';
import {
  createPublicSubmissionsService,
  type PublicSubmissionsDb,
} from '../services/publicSubmissions.service';

export type PublicDb = PublicContentDb & PublicSubmissionsDb;

export interface PublicRouterDeps {
  db: PublicDb;
  withDbRetry: DbRetryFn;
  turnstileVerifier: TurnstileVerifier;
  clientOrigin: string;
  cache?: TtlCache;
}

const NAME_ALLOWED_CHARS = /^[\p{L} .'-]+$/u;
const SAFE_ID_REGEX = /^[A-Za-z0-9_-]+$/;
const DATE_YMD_REGEX = /^\d{4}-\d{2}-\d{2}$/;
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS_REGEX = /[\u0000-\u0009\u000B\u000C\u000E-\u001F\u007F]/g;

function stripControlCharacters(value: string): string {
  return value.replace(/\r\n?/g, '\n').replace(CONTROL_CHARS_REGEX, '').trim();
}

function getKolkataDateBounds(): { todayYmd: string; maxYmd: string } {
  const todayYmd = new Intl.DateTimeFormat('en-CA', {
    timeZone: IST_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

  const parts = todayYmd.split('-').map(Number);
  const year = parts[0] ?? 1970;
  const month = parts[1] ?? 1;
  const day = parts[2] ?? 1;
  const maxUtcMs = Date.UTC(year, month - 1, day) + BOOKING_MAX_DAYS_AHEAD * 86_400_000;
  const maxYmd = new Date(maxUtcMs).toISOString().slice(0, 10);

  return { todayYmd, maxYmd };
}

function isValidCalendarDate(ymd: string): boolean {
  const parts = ymd.split('-').map(Number);
  const year = parts[0];
  const month = parts[1];
  const day = parts[2];
  if (!year || !month || !day) {
    return false;
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

const nameSchema = z
  .string({ message: 'Name is required' })
  .max(NAME_RAW_MAX_LENGTH, 'Name is too long')
  .transform((value) => value.trim().replace(/\s+/g, ' '))
  .refine(
    (value) => value.length >= NAME_MIN_LENGTH && value.length <= NAME_MAX_LENGTH,
    `Name must be between ${NAME_MIN_LENGTH} and ${NAME_MAX_LENGTH} characters`,
  )
  .refine(
    (value) => NAME_ALLOWED_CHARS.test(value),
    "Name may contain only letters, spaces, '.', \"'\", and '-'",
  );

const phoneSchema = z
  .string({ message: 'Phone number is required' })
  .max(PHONE_RAW_MAX_LENGTH, 'Enter a valid 10-digit Indian mobile number')
  .transform((value, ctx) => {
    const normalized = normalizeIndianPhone(value);
    if (!normalized) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Enter a valid 10-digit Indian mobile number',
      });
      return z.NEVER;
    }
    return normalized;
  });

const optionalEmailSchema = z
  .string()
  .optional()
  .transform((value, ctx) => {
    if (value === undefined) {
      return undefined;
    }
    const trimmed = value.trim().toLowerCase();
    if (trimmed.length === 0) {
      return undefined;
    }
    if (trimmed.length > EMAIL_MAX_LENGTH) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Email must be at most ${EMAIL_MAX_LENGTH} characters`,
      });
      return z.NEVER;
    }
    const check = z.string().email('Enter a valid email address').safeParse(trimmed);
    if (!check.success) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Enter a valid email address',
      });
      return z.NEVER;
    }
    return check.data;
  });

const optionalClassTypeIdSchema = z
  .string()
  .optional()
  .transform((value, ctx) => {
    if (value === undefined) {
      return undefined;
    }
    const trimmed = value.trim();
    if (trimmed.length === 0) {
      return undefined;
    }
    if (trimmed.length > CLASS_TYPE_ID_MAX_LENGTH || !SAFE_ID_REGEX.test(trimmed)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Invalid class selection',
      });
      return z.NEVER;
    }
    return trimmed;
  });

const optionalPreferredDateSchema = z
  .string()
  .optional()
  .transform((value, ctx) => {
    if (value === undefined) {
      return undefined;
    }
    const trimmed = value.trim();
    if (trimmed.length === 0) {
      return undefined;
    }
    if (!DATE_YMD_REGEX.test(trimmed) || !isValidCalendarDate(trimmed)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Enter a valid date in YYYY-MM-DD format',
      });
      return z.NEVER;
    }
    const { todayYmd, maxYmd } = getKolkataDateBounds();
    if (trimmed < todayYmd) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Preferred date cannot be in the past',
      });
      return z.NEVER;
    }
    if (trimmed > maxYmd) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Preferred date must be within ${BOOKING_MAX_DAYS_AHEAD} days`,
      });
      return z.NEVER;
    }
    return new Date(`${trimmed}T00:00:00.000+05:30`);
  });

const optionalTrialMessageSchema = z
  .string()
  .optional()
  .transform((value, ctx) => {
    if (value === undefined) {
      return undefined;
    }
    const cleaned = stripControlCharacters(value);
    if (cleaned.length === 0) {
      return undefined;
    }
    if (cleaned.length > TRIAL_MESSAGE_MAX_LENGTH) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Message must be at most ${TRIAL_MESSAGE_MAX_LENGTH} characters`,
      });
      return z.NEVER;
    }
    return cleaned;
  });

const enquiryMessageSchema = z
  .string({ message: 'Message is required' })
  .transform((value, ctx) => {
    const cleaned = stripControlCharacters(value);
    if (cleaned.length < ENQUIRY_MESSAGE_MIN_LENGTH) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Message must be at least ${ENQUIRY_MESSAGE_MIN_LENGTH} characters`,
      });
      return z.NEVER;
    }
    if (cleaned.length > ENQUIRY_MESSAGE_MAX_LENGTH) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Message must be at most ${ENQUIRY_MESSAGE_MAX_LENGTH} characters`,
      });
      return z.NEVER;
    }
    return cleaned;
  });

const consentSchema = z.literal(true, { message: 'Consent is required' });

const turnstileTokenSchema = z
  .string({ message: 'Verification token is required' })
  .trim()
  .min(1, 'Verification token is required')
  .max(TURNSTILE_TOKEN_MAX_LENGTH, 'Verification token is invalid');

const honeypotSchema = z
  .string()
  .max(HONEYPOT_MAX_LENGTH, 'Invalid submission')
  .optional()
  .default('');

const trialBookingBodySchema = z
  .object({
    name: nameSchema,
    phone: phoneSchema,
    email: optionalEmailSchema,
    classTypeId: optionalClassTypeIdSchema,
    preferredDate: optionalPreferredDateSchema,
    message: optionalTrialMessageSchema,
    consent: consentSchema,
    turnstileToken: turnstileTokenSchema,
    website: honeypotSchema,
  })
  .strict();

const enquiryBodySchema = z
  .object({
    name: nameSchema,
    phone: phoneSchema,
    email: optionalEmailSchema,
    message: enquiryMessageSchema,
    consent: consentSchema,
    turnstileToken: turnstileTokenSchema,
    website: honeypotSchema,
  })
  .strict();

export function createPublicRouter({
  db,
  withDbRetry,
  turnstileVerifier,
  clientOrigin,
  cache,
}: PublicRouterDeps): Router {
  const router = Router();
  const contentService = createPublicContentService({ db, withDbRetry, cache });
  const submissionsService = createPublicSubmissionsService({
    db,
    withDbRetry,
    turnstileVerifier,
  });

  const originGuard = requireAllowedOrigin(clientOrigin);
  const trialBookingLimiter = createFormRateLimiter();
  const enquiryLimiter = createFormRateLimiter();

  const setPublicCacheHeader = (res: { setHeader: (name: string, value: string) => void }) => {
    res.setHeader('Cache-Control', 'public, max-age=60');
  };

  router.get('/settings', async (_req, res) => {
    const settings = await contentService.getSettings();
    setPublicCacheHeader(res);
    res.status(200).json(settings);
  });

  router.get('/highlights', async (_req, res) => {
    const items = await contentService.getHighlights();
    setPublicCacheHeader(res);
    res.status(200).json({ items });
  });

  router.get('/achievements', async (_req, res) => {
    const items = await contentService.getAchievements();
    setPublicCacheHeader(res);
    res.status(200).json({ items });
  });

  router.get('/testimonials', async (_req, res) => {
    const items = await contentService.getTestimonials();
    setPublicCacheHeader(res);
    res.status(200).json({ items });
  });

  router.get('/classes', async (_req, res) => {
    const items = await contentService.getClasses();
    setPublicCacheHeader(res);
    res.status(200).json({ items });
  });

  router.get('/trainers', async (_req, res) => {
    const items = await contentService.getTrainers();
    setPublicCacheHeader(res);
    res.status(200).json({ items });
  });

  router.get('/schedule', async (_req, res) => {
    const days = await contentService.getSchedule();
    setPublicCacheHeader(res);
    res.status(200).json({ days });
  });

  router.get('/pricing', async (_req, res) => {
    const items = await contentService.getPricing();
    setPublicCacheHeader(res);
    res.status(200).json({ items });
  });

  router.get('/gallery', async (_req, res) => {
    const items = await contentService.getGallery();
    setPublicCacheHeader(res);
    res.status(200).json({ items });
  });

  router.get('/gear', async (_req, res) => {
    const items = await contentService.getGear();
    setPublicCacheHeader(res);
    res.status(200).json({ items });
  });

  router.post(
    '/trial-bookings',
    originGuard,
    trialBookingLimiter,
    validateBody(trialBookingBodySchema),
    async (req, res) => {
      const body = req.body as z.infer<typeof trialBookingBodySchema>;
      const result = await submissionsService.submitTrialBooking(body, {
        remoteIp: req.ip,
        reqId: req.id,
      });
      res.setHeader('Cache-Control', 'no-store');
      res.status(201).json(result);
    },
  );

  router.post(
    '/enquiries',
    originGuard,
    enquiryLimiter,
    validateBody(enquiryBodySchema),
    async (req, res) => {
      const body = req.body as z.infer<typeof enquiryBodySchema>;
      const result = await submissionsService.submitEnquiry(body, {
        remoteIp: req.ip,
        reqId: req.id,
      });
      res.setHeader('Cache-Control', 'no-store');
      res.status(201).json(result);
    },
  );

  return router;
}
