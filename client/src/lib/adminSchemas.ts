import { z } from 'zod';
import { isValidEmailAddress, whatsappLink } from './links';

export const ADMIN_LIMITS = {
  EMAIL_MAX_LENGTH: 254,
  PASSWORD_MIN_LENGTH: 12,
  PASSWORD_MAX_LENGTH: 200,
  PAGE_DEFAULT: 1,
  PAGE_SIZE_DEFAULT: 20,
  PAGE_SIZE_MAX: 50,
  SEARCH_MAX_LENGTH: 50,
  LEAD_PURGE_MIN_DAYS: 30,
  LEAD_PURGE_MAX_DAYS: 3650,
} as const;

export const COMMON_ADMIN_PASSWORDS = new Set([
  'password1234',
  '123456789012',
  'qwerty123456',
  'admin1234567',
  'combatcartel',
  'letmein12345',
  'welcome12345',
  'password123!',
  'changeme1234',
  'iloveyou1234',
  'football1234',
  'passw0rd1234',
]);

export const TRIAL_BOOKING_STATUSES = ['NEW', 'CONTACTED', 'ATTENDED', 'CANCELLED'] as const;
export const ENQUIRY_STATUSES = ['NEW', 'HANDLED'] as const;

export type TrialBookingStatus = (typeof TRIAL_BOOKING_STATUSES)[number];
export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];

export const adminLoginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, 'Email is required.')
    .max(ADMIN_LIMITS.EMAIL_MAX_LENGTH, 'Invalid email address.')
    .refine((val) => isValidEmailAddress(val), 'Enter a valid email address.'),
  password: z
    .string()
    .min(1, 'Password is required.')
    .max(ADMIN_LIMITS.PASSWORD_MAX_LENGTH, 'Password is too long.'),
});

export type AdminLoginFormValues = z.infer<typeof adminLoginSchema>;

export function createChangePasswordSchema(adminEmail?: string) {
  const normalizedEmail = (adminEmail ?? '').trim().toLowerCase();
  const localPart = normalizedEmail.split('@')[0] ?? '';

  return z
    .object({
      currentPassword: z
        .string()
        .min(1, 'Current password is required.')
        .max(ADMIN_LIMITS.PASSWORD_MAX_LENGTH, 'Password is too long.'),
      newPassword: z
        .string()
        .min(
          ADMIN_LIMITS.PASSWORD_MIN_LENGTH,
          `New password must be at least ${ADMIN_LIMITS.PASSWORD_MIN_LENGTH} characters long.`,
        )
        .max(
          ADMIN_LIMITS.PASSWORD_MAX_LENGTH,
          `New password must be at most ${ADMIN_LIMITS.PASSWORD_MAX_LENGTH} characters.`,
        )
        .refine(
          (val) => !normalizedEmail || val.toLowerCase() !== normalizedEmail,
          'New password must not match your email address.',
        )
        .refine(
          (val) => !localPart || !val.toLowerCase().includes(localPart),
          'New password must not contain your email username.',
        )
        .refine(
          (val) => {
            const lower = val.toLowerCase();
            return !lower.includes('combat') && !lower.includes('cartel');
          },
          'New password must not contain "combat" or "cartel".',
        )
        .refine(
          (val) => !COMMON_ADMIN_PASSWORDS.has(val.toLowerCase()),
          'Password is too common. Choose a stronger passphrase.',
        ),
      confirmNewPassword: z
        .string()
        .min(1, 'Please confirm your new password.')
        .max(ADMIN_LIMITS.PASSWORD_MAX_LENGTH, 'Password is too long.'),
    })
    .superRefine((values, ctx) => {
      if (values.newPassword === values.currentPassword) {
        ctx.addIssue({
          code: 'custom',
          path: ['newPassword'],
          message: 'New password must be different from your current password.',
        });
      }
      if (values.confirmNewPassword !== values.newPassword) {
        ctx.addIssue({
          code: 'custom',
          path: ['confirmNewPassword'],
          message: 'New passwords do not match.',
        });
      }
    });
}

export const changePasswordSchema = createChangePasswordSchema();
export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;

export const purgeLeadsSchema = z.object({
  olderThanDays: z
    .number({ message: 'Enter a valid number of days.' })
    .int('Days must be a whole number.')
    .min(
      ADMIN_LIMITS.LEAD_PURGE_MIN_DAYS,
      `Minimum retention period is ${ADMIN_LIMITS.LEAD_PURGE_MIN_DAYS} days.`,
    )
    .max(
      ADMIN_LIMITS.LEAD_PURGE_MAX_DAYS,
      `Maximum retention period is ${ADMIN_LIMITS.LEAD_PURGE_MAX_DAYS} days.`,
    ),
});

export const adminMeSchema = z.object({
  email: z.string(),
});

export const adminOkSchema = z.object({
  ok: z.literal(true),
});

export const adminTrialBookingSchema = z.object({
  id: z.string(),
  name: z.string(),
  phone: z.string(),
  email: z.string().nullable(),
  classTypeId: z.string().nullable(),
  preferredDate: z.string().nullable(),
  message: z.string().nullable(),
  consent: z.boolean(),
  status: z.enum(TRIAL_BOOKING_STATUSES),
  createdAt: z.string(),
  updatedAt: z.string(),
  classType: z
    .object({
      id: z.string(),
      name: z.string(),
    })
    .nullable(),
});

export const adminTrialBookingsResponseSchema = z.object({
  items: z.array(adminTrialBookingSchema),
  page: z.number(),
  pageSize: z.number(),
  total: z.number(),
  totalPages: z.number(),
});

export const adminTrialBookingPatchResponseSchema = z.object({
  item: adminTrialBookingSchema,
});

export const adminEnquirySchema = z.object({
  id: z.string(),
  name: z.string(),
  phone: z.string(),
  email: z.string().nullable(),
  message: z.string(),
  consent: z.boolean(),
  status: z.enum(ENQUIRY_STATUSES),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const adminEnquiriesResponseSchema = z.object({
  items: z.array(adminEnquirySchema),
  page: z.number(),
  pageSize: z.number(),
  total: z.number(),
  totalPages: z.number(),
});

export const adminEnquiryPatchResponseSchema = z.object({
  item: adminEnquirySchema,
});

export const adminPurgeResponseSchema = z.object({
  deletedCount: z.number().int().nonnegative(),
});

export type AdminTrialBookingItem = z.infer<typeof adminTrialBookingSchema>;
export type AdminTrialBookingsResponse = z.infer<typeof adminTrialBookingsResponseSchema>;
export type AdminEnquiryItem = z.infer<typeof adminEnquirySchema>;
export type AdminEnquiriesResponse = z.infer<typeof adminEnquiriesResponseSchema>;

export function parseRetryAfterMinutes(retryAfterSeconds: number | null): number | null {
  if (retryAfterSeconds === null || !Number.isFinite(retryAfterSeconds) || retryAfterSeconds <= 0) {
    return null;
  }
  return Math.max(1, Math.ceil(retryAfterSeconds / 60));
}

export function normalizeLeadWhatsAppDigits(rawPhone: string): string | null {
  const trimmed = rawPhone.trim();
  if (!/^[+\d\s()-]{7,24}$/.test(trimmed)) {
    return null;
  }

  const digits = trimmed.replace(/\D/g, '');
  if (/^[6-9]\d{9}$/.test(digits)) {
    return `91${digits}`;
  }
  if (/^91[6-9]\d{9}$/.test(digits)) {
    return digits;
  }
  if (/^\d{10,15}$/.test(digits)) {
    return digits;
  }
  return null;
}

export function buildLeadWhatsAppLink(rawPhone: string, leadName: string): string | null {
  const digits = normalizeLeadWhatsAppDigits(rawPhone);
  if (!digits) {
    return null;
  }

  const safeName = leadName.trim().replace(/\s+/g, ' ').slice(0, 80);
  const greeting = safeName ? `Hi ${safeName}` : 'Hi';
  const message = `${greeting}, this is Combat Cartel reaching out about your request.`;
  return whatsappLink(digits, message);
}

const istDateTimeFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});

const istDateOnlyFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

export function formatIstDateTime(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return `${istDateTimeFormatter.format(date)} IST`;
}

export function formatIstDateOnly(isoOrYmd: string | null): string {
  if (!isoOrYmd) {
    return '—';
  }
  const date = new Date(isoOrYmd);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return istDateOnlyFormatter.format(date);
}

export function truncateText(
  text: string | null | undefined,
  maxLength = 80,
): { text: string; isTruncated: boolean } {
  const trimmed = (text ?? '').trim();
  if (!trimmed) {
    return { text: '', isTruncated: false };
  }
  const safeMax = Math.max(4, maxLength);
  if (trimmed.length <= safeMax) {
    return { text: trimmed, isTruncated: false };
  }
  return {
    text: `${trimmed.slice(0, safeMax - 3).trimEnd()}...`,
    isTruncated: true,
  };
}
