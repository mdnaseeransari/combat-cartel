import type { ZodType } from 'zod';
import type { EnquiryPayload, TrialBookingPayload } from './formSchemas';
import {
  apiErrorPayloadSchema,
  publicAchievementsResponseSchema,
  publicClassesResponseSchema,
  publicGalleryResponseSchema,
  publicGearResponseSchema,
  publicHighlightsResponseSchema,
  publicPricingResponseSchema,
  publicScheduleResponseSchema,
  publicSettingsSchema,
  publicSubmissionResponseSchema,
  publicTestimonialsResponseSchema,
  publicTrainersResponseSchema,
  type PublicAchievement,
  type PublicClass,
  type PublicGalleryImage,
  type PublicGearItem,
  type PublicHighlight,
  type PublicPricingPlan,
  type PublicScheduleDay,
  type PublicSiteSettings,
  type PublicSubmissionResponse,
  type PublicTestimonial,
  type PublicTrainer,
} from './schemas';

const SAFE_PUBLIC_400_MESSAGES: Record<string, string> = {
  'Validation failed': 'Please check the highlighted fields and try again.',
  'Verification failed. Please try again.': 'Verification failed. Please try again.',
  'Selected class is not available.': 'Selected class is not available.',
};

export function parseRetryAfterSeconds(headerValue: string | null): number | null {
  if (!headerValue) {
    return null;
  }
  const trimmed = headerValue.trim();
  if (/^\d+$/.test(trimmed)) {
    const seconds = Number(trimmed);
    return Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds) : null;
  }
  const targetMs = Date.parse(trimmed);
  if (!Number.isNaN(targetMs)) {
    const diffSeconds = Math.ceil((targetMs - Date.now()) / 1000);
    return diffSeconds > 0 ? diffSeconds : null;
  }
  return null;
}

export class ApiError extends Error {
  readonly status: number | null;
  readonly fields?: Record<string, string>;
  readonly retryAfterSeconds: number | null;
  readonly isIncorrectCurrentPassword: boolean;

  constructor(
    status: number | null,
    message: string,
    fields?: Record<string, string>,
    retryAfterSeconds: number | null = null,
    isIncorrectCurrentPassword = false,
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fields = fields;
    this.retryAfterSeconds = retryAfterSeconds;
    this.isIncorrectCurrentPassword = isIncorrectCurrentPassword;
  }
}

export function mapApiError(status: number | null, serverMessage?: string): string {
  if (status === null) {
    return 'Unable to connect right now. Please check your connection and try again.';
  }
  if (status === 400) {
    const trimmed = serverMessage?.trim() ?? '';
    if (Object.hasOwn(SAFE_PUBLIC_400_MESSAGES, trimmed)) {
      const safe = SAFE_PUBLIC_400_MESSAGES[trimmed];
      if (safe) {
        return safe;
      }
    }
    return 'Please check your entered details and try again.';
  }
  if (status === 403) {
    return 'This request could not be verified. Please refresh the page and try again.';
  }
  if (status === 429) {
    return 'Too many attempts. Please wait a few minutes and try again.';
  }
  if (status === 503) {
    return 'Service is busy waking up. Please try again in a moment.';
  }
  if (status >= 500) {
    return 'Something went wrong on our side. Please try again shortly.';
  }
  return 'Request failed. Please try again.';
}

export function filterKnownFieldErrors<TField extends string>(
  fields: Record<string, string> | undefined,
  allowedFields: readonly TField[],
): Partial<Record<TField, string>> {
  if (!fields) {
    return {};
  }

  const allowedSet = new Set<string>(allowedFields);
  const result: Partial<Record<TField, string>> = {};

  for (const [key, value] of Object.entries(fields)) {
    if (!allowedSet.has(key) || typeof value !== 'string') {
      continue;
    }
    const clean = value.trim().slice(0, 200);
    if (clean.length > 0) {
      result[key as TField] = clean;
    }
  }

  return result;
}

export interface ApiFetchOptions<T> extends Omit<RequestInit, 'credentials'> {
  schema?: ZodType<T>;
  mapError?: (
    status: number | null,
    serverMessage: string | undefined,
    retryAfterSeconds: number | null,
  ) => string;
}

export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions<T> = {},
): Promise<T> {
  if (!path.startsWith('/api/')) {
    throw new Error('API requests must use relative /api/ paths');
  }

  const { schema, mapError, headers: rawHeaders, ...rest } = options;
  const resolveError = mapError ?? ((s: number | null, m?: string) => mapApiError(s, m));
  const headers = new Headers(rawHeaders);

  if (rest.body !== undefined && !(rest.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (path.startsWith('/api/admin')) {
    headers.set('X-Requested-With', 'cc-admin');
  }

  let response: Response;
  try {
    response = await fetch(path, {
      ...rest,
      headers,
      credentials: 'same-origin',
    });
  } catch {
    throw new ApiError(null, resolveError(null, undefined, null));
  }

  let parsedJson: unknown = null;
  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    try {
      parsedJson = await response.json();
    } catch {
      parsedJson = null;
    }
  }

  if (!response.ok) {
    const errParsed = apiErrorPayloadSchema.safeParse(parsedJson);
    const serverMessage = errParsed.success ? errParsed.data.error : undefined;
    const fields = errParsed.success ? errParsed.data.fields : undefined;
    const retryAfterSeconds = parseRetryAfterSeconds(response.headers.get('Retry-After'));
    const isIncorrectCurrentPassword =
      response.status === 401 && serverMessage?.trim() === 'Current password is incorrect';
    throw new ApiError(
      response.status,
      resolveError(response.status, serverMessage, retryAfterSeconds),
      fields,
      retryAfterSeconds,
      isIncorrectCurrentPassword,
    );
  }

  if (schema) {
    return schema.parse(parsedJson);
  }

  return parsedJson as T;
}

export function fetchPublicSettings(): Promise<PublicSiteSettings> {
  return apiFetch('/api/public/settings', { schema: publicSettingsSchema });
}

export async function fetchPublicHighlights(): Promise<PublicHighlight[]> {
  const data = await apiFetch('/api/public/highlights', {
    schema: publicHighlightsResponseSchema,
  });
  return data.items;
}

export async function fetchPublicAchievements(): Promise<PublicAchievement[]> {
  const data = await apiFetch('/api/public/achievements', {
    schema: publicAchievementsResponseSchema,
  });
  return data.items;
}

export async function fetchPublicTestimonials(): Promise<PublicTestimonial[]> {
  const data = await apiFetch('/api/public/testimonials', {
    schema: publicTestimonialsResponseSchema,
  });
  return data.items;
}

export async function fetchPublicClasses(): Promise<PublicClass[]> {
  const data = await apiFetch('/api/public/classes', {
    schema: publicClassesResponseSchema,
  });
  return data.items;
}

export async function fetchPublicTrainers(): Promise<PublicTrainer[]> {
  const data = await apiFetch('/api/public/trainers', {
    schema: publicTrainersResponseSchema,
  });
  return data.items;
}

export async function fetchPublicSchedule(): Promise<PublicScheduleDay[]> {
  const data = await apiFetch('/api/public/schedule', {
    schema: publicScheduleResponseSchema,
  });
  return data.days;
}

export async function fetchPublicPricing(): Promise<PublicPricingPlan[]> {
  const data = await apiFetch('/api/public/pricing', {
    schema: publicPricingResponseSchema,
  });
  return data.items;
}

export async function fetchPublicGallery(): Promise<PublicGalleryImage[]> {
  const data = await apiFetch('/api/public/gallery', {
    schema: publicGalleryResponseSchema,
  });
  return data.items;
}

export async function fetchPublicGear(): Promise<PublicGearItem[]> {
  const data = await apiFetch('/api/public/gear', {
    schema: publicGearResponseSchema,
  });
  return data.items;
}

export function submitTrialBooking(
  payload: TrialBookingPayload,
): Promise<PublicSubmissionResponse> {
  return apiFetch('/api/public/trial-bookings', {
    method: 'POST',
    body: JSON.stringify(payload),
    schema: publicSubmissionResponseSchema,
  });
}

export function submitEnquiry(payload: EnquiryPayload): Promise<PublicSubmissionResponse> {
  return apiFetch('/api/public/enquiries', {
    method: 'POST',
    body: JSON.stringify(payload),
    schema: publicSubmissionResponseSchema,
  });
}
