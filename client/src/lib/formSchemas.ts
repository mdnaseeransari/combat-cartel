import { z } from 'zod';
import { isValidEmailAddress } from './links';

export const FORM_LIMITS = {
  NAME_MIN_LENGTH: 2,
  NAME_MAX_LENGTH: 80,
  NAME_RAW_MAX_LENGTH: 160,
  PHONE_RAW_MAX_LENGTH: 24,
  EMAIL_MAX_LENGTH: 254,
  CLASS_TYPE_ID_MAX_LENGTH: 64,
  TRIAL_MESSAGE_MAX_LENGTH: 500,
  ENQUIRY_MESSAGE_MIN_LENGTH: 10,
  ENQUIRY_MESSAGE_MAX_LENGTH: 1000,
  HONEYPOT_MAX_LENGTH: 500,
  TURNSTILE_TOKEN_MAX_LENGTH: 4096,
  BOOKING_MAX_DAYS_AHEAD: 60,
  IST_TIMEZONE: 'Asia/Kolkata',
} as const;

const NAME_CHARS_REGEX = /^[\p{L} .'-]+$/u;
const INDIAN_PHONE_REGEX = /^(?:\+?91|0)?([6-9]\d{9})$/;
const CLASS_ID_REGEX = /^[A-Za-z0-9_-]+$/;
const YMD_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS_REGEX = /[\u0000-\u0009\u000B\u000C\u000E-\u001F\u007F]/g;

export function collapseNameWhitespace(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

export function stripMessageControlChars(raw: string): string {
  return raw.replace(CONTROL_CHARS_REGEX, '').trim();
}

export function normalizeIndianPhone(raw: string): string | null {
  const trimmed = raw.trim();
  if (trimmed.length === 0 || trimmed.length > FORM_LIMITS.PHONE_RAW_MAX_LENGTH) {
    return null;
  }
  const compact = trimmed.replace(/[\s()-]/g, '');
  const match = INDIAN_PHONE_REGEX.exec(compact);
  if (!match) {
    return null;
  }
  return `+91${match[1]}`;
}

export function isValidYmdDate(ymd: string): boolean {
  const match = YMD_REGEX.exec(ymd);
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const utcDate = new Date(Date.UTC(year, month - 1, day));
  return (
    utcDate.getUTCFullYear() === year &&
    utcDate.getUTCMonth() === month - 1 &&
    utcDate.getUTCDate() === day
  );
}

export function getIstTodayYmd(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: FORM_LIMITS.IST_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const year = parts.find((p) => p.type === 'year')?.value ?? '';
  const month = parts.find((p) => p.type === 'month')?.value ?? '';
  const day = parts.find((p) => p.type === 'day')?.value ?? '';
  return `${year}-${month}-${day}`;
}

export function addDaysToYmd(ymd: string, days: number): string {
  const match = YMD_REGEX.exec(ymd);
  if (!match) {
    throw new Error('Invalid YYYY-MM-DD date string');
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const next = new Date(Date.UTC(year, month - 1, day + days));
  const nextYear = String(next.getUTCFullYear()).padStart(4, '0');
  const nextMonth = String(next.getUTCMonth() + 1).padStart(2, '0');
  const nextDay = String(next.getUTCDate()).padStart(2, '0');
  return `${nextYear}-${nextMonth}-${nextDay}`;
}

export function getIstDateBounds(now: Date = new Date()): { minDate: string; maxDate: string } {
  const minDate = getIstTodayYmd(now);
  const maxDate = addDaysToYmd(minDate, FORM_LIMITS.BOOKING_MAX_DAYS_AHEAD);
  return { minDate, maxDate };
}

const nameFieldSchema = z
  .string()
  .max(FORM_LIMITS.NAME_RAW_MAX_LENGTH, 'Name is too long.')
  .superRefine((value, ctx) => {
    const collapsed = collapseNameWhitespace(value);
    if (collapsed.length < FORM_LIMITS.NAME_MIN_LENGTH) {
      ctx.addIssue({
        code: 'custom',
        message: 'Please enter your name (at least 2 characters).',
      });
      return;
    }
    if (collapsed.length > FORM_LIMITS.NAME_MAX_LENGTH) {
      ctx.addIssue({
        code: 'custom',
        message: `Name must be at most ${FORM_LIMITS.NAME_MAX_LENGTH} characters.`,
      });
      return;
    }
    if (!NAME_CHARS_REGEX.test(collapsed)) {
      ctx.addIssue({
        code: 'custom',
        message: "Name can only contain letters, spaces, periods, hyphens, and apostrophes.",
      });
    }
  });

const phoneFieldSchema = z
  .string()
  .max(FORM_LIMITS.PHONE_RAW_MAX_LENGTH, 'Phone number is too long.')
  .refine((value) => normalizeIndianPhone(value) !== null, {
    message: 'Enter a valid 10-digit Indian mobile number (e.g. +91 98765 43210).',
  });

const optionalEmailFieldSchema = z
  .string()
  .max(FORM_LIMITS.EMAIL_MAX_LENGTH, 'Email address is too long.')
  .refine((value) => {
    const trimmed = value.trim();
    return trimmed.length === 0 || isValidEmailAddress(trimmed);
  }, 'Enter a valid email address or leave this field blank.');

const consentFieldSchema = z.boolean().refine((val) => val === true, {
  message: 'Please confirm that we may contact you regarding your request.',
});

const honeypotFieldSchema = z.string().max(FORM_LIMITS.HONEYPOT_MAX_LENGTH);

const turnstileFieldSchema = z
  .string()
  .trim()
  .min(1, 'Please complete the human verification check.')
  .max(FORM_LIMITS.TURNSTILE_TOKEN_MAX_LENGTH, 'Verification token is invalid.');

export const trialBookingSchema = z.object({
  name: nameFieldSchema,
  phone: phoneFieldSchema,
  email: optionalEmailFieldSchema,
  classTypeId: z
    .string()
    .trim()
    .max(FORM_LIMITS.CLASS_TYPE_ID_MAX_LENGTH, 'Invalid class selection.')
    .refine((value) => value.length === 0 || CLASS_ID_REGEX.test(value), {
      message: 'Invalid class selection.',
    }),
  preferredDate: z.string().superRefine((value, ctx) => {
    const trimmed = value.trim();
    if (trimmed.length === 0) {
      return;
    }
    if (!isValidYmdDate(trimmed)) {
      ctx.addIssue({
        code: 'custom',
        message: 'Choose a valid date in YYYY-MM-DD format.',
      });
      return;
    }
    const { minDate, maxDate } = getIstDateBounds();
    if (trimmed < minDate || trimmed > maxDate) {
      ctx.addIssue({
        code: 'custom',
        message: `Preferred date must be between today and ${maxDate}.`,
      });
    }
  }),
  message: z.string().refine(
    (value) => stripMessageControlChars(value).length <= FORM_LIMITS.TRIAL_MESSAGE_MAX_LENGTH,
    {
      message: `Notes must be at most ${FORM_LIMITS.TRIAL_MESSAGE_MAX_LENGTH} characters.`,
    },
  ),
  consent: consentFieldSchema,
  website: honeypotFieldSchema,
  turnstileToken: turnstileFieldSchema,
});

export const enquirySchema = z.object({
  name: nameFieldSchema,
  phone: phoneFieldSchema,
  email: optionalEmailFieldSchema,
  message: z.string().superRefine((value, ctx) => {
    const clean = stripMessageControlChars(value);
    if (clean.length < FORM_LIMITS.ENQUIRY_MESSAGE_MIN_LENGTH) {
      ctx.addIssue({
        code: 'custom',
        message: `Please enter at least ${FORM_LIMITS.ENQUIRY_MESSAGE_MIN_LENGTH} characters.`,
      });
      return;
    }
    if (clean.length > FORM_LIMITS.ENQUIRY_MESSAGE_MAX_LENGTH) {
      ctx.addIssue({
        code: 'custom',
        message: `Message must be at most ${FORM_LIMITS.ENQUIRY_MESSAGE_MAX_LENGTH} characters.`,
      });
    }
  }),
  consent: consentFieldSchema,
  website: honeypotFieldSchema,
  turnstileToken: turnstileFieldSchema,
});

export type TrialBookingFormValues = z.infer<typeof trialBookingSchema>;
export type EnquiryFormValues = z.infer<typeof enquirySchema>;

export interface TrialBookingPayload {
  name: string;
  phone: string;
  email?: string;
  classTypeId?: string;
  preferredDate?: string;
  message?: string;
  consent: true;
  website: string;
  turnstileToken: string;
}

export interface EnquiryPayload {
  name: string;
  phone: string;
  email?: string;
  message: string;
  consent: true;
  website: string;
  turnstileToken: string;
}

export function toTrialBookingPayload(values: TrialBookingFormValues): TrialBookingPayload {
  const cleanEmail = values.email.trim().toLowerCase();
  const cleanClassId = values.classTypeId.trim();
  const cleanDate = values.preferredDate.trim();
  const cleanMessage = stripMessageControlChars(values.message);

  return {
    name: collapseNameWhitespace(values.name),
    phone: normalizeIndianPhone(values.phone) ?? values.phone.trim(),
    ...(cleanEmail ? { email: cleanEmail } : {}),
    ...(cleanClassId ? { classTypeId: cleanClassId } : {}),
    ...(cleanDate ? { preferredDate: cleanDate } : {}),
    ...(cleanMessage ? { message: cleanMessage } : {}),
    consent: true,
    website: values.website,
    turnstileToken: values.turnstileToken.trim(),
  };
}

export function toEnquiryPayload(values: EnquiryFormValues): EnquiryPayload {
  const cleanEmail = values.email.trim().toLowerCase();

  return {
    name: collapseNameWhitespace(values.name),
    phone: normalizeIndianPhone(values.phone) ?? values.phone.trim(),
    ...(cleanEmail ? { email: cleanEmail } : {}),
    message: stripMessageControlChars(values.message),
    consent: true,
    website: values.website,
    turnstileToken: values.turnstileToken.trim(),
  };
}
