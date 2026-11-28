import type { ZodType } from 'zod';
import {
  apiErrorPayloadSchema,
  publicClassesResponseSchema,
  publicGalleryResponseSchema,
  publicGearResponseSchema,
  publicHighlightsResponseSchema,
  publicPricingResponseSchema,
  publicScheduleResponseSchema,
  publicSettingsSchema,
  publicTrainersResponseSchema,
  type PublicClass,
  type PublicGalleryImage,
  type PublicGearItem,
  type PublicHighlight,
  type PublicPricingPlan,
  type PublicScheduleDay,
  type PublicSiteSettings,
  type PublicTrainer,
} from './schemas';

export class ApiError extends Error {
  readonly status: number | null;
  readonly fields?: Record<string, string>;

  constructor(status: number | null, message: string, fields?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fields = fields;
  }
}

export function mapApiError(status: number | null, serverMessage?: string): string {
  if (status === null) {
    return 'Unable to connect right now. Please check your connection and try again.';
  }
  if (status === 400) {
    return serverMessage && serverMessage.trim().length > 0
      ? serverMessage
      : 'Please check your entered details and try again.';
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
  return serverMessage && serverMessage.trim().length > 0
    ? serverMessage
    : 'Request failed. Please try again.';
}

export interface ApiFetchOptions<T> extends Omit<RequestInit, 'credentials'> {
  schema?: ZodType<T>;
}

export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions<T> = {},
): Promise<T> {
  if (!path.startsWith('/api/')) {
    throw new Error('API requests must use relative /api/ paths');
  }

  const { schema, headers: rawHeaders, ...rest } = options;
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
    throw new ApiError(null, mapApiError(null));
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
    throw new ApiError(response.status, mapApiError(response.status, serverMessage), fields);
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
