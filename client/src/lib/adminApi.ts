import { z } from 'zod';
import { ApiError, apiFetch, type ApiFetchOptions } from './api';
import {
  adminAchievementRecordSchema,
  adminClassRecordSchema,
  adminGalleryRecordSchema,
  adminGearRecordSchema,
  adminHighlightRecordSchema,
  adminPricingRecordSchema,
  adminScheduleRecordSchema,
  adminSiteSettingRecordSchema,
  adminTestimonialRecordSchema,
  adminTrainerRecordSchema,
  adminUploadResponseSchema,
  type AdminAchievementRecord,
  type AdminClassRecord,
  type AdminGalleryRecord,
  type AdminGearRecord,
  type AdminHighlightRecord,
  type AdminPricingRecord,
  type AdminScheduleRecord,
  type AdminSiteSettingRecord,
  type AdminTestimonialRecord,
  type AdminTrainerRecord,
} from './adminContentSchemas';
import {
  ADMIN_LIMITS,
  adminEnquiriesResponseSchema,
  adminEnquiryPatchResponseSchema,
  adminMeSchema,
  adminOkSchema,
  adminPurgeResponseSchema,
  adminTrialBookingPatchResponseSchema,
  adminTrialBookingsResponseSchema,
  parseRetryAfterMinutes,
  type AdminEnquiriesResponse,
  type AdminEnquiryItem,
  type AdminTrialBookingItem,
  type AdminTrialBookingsResponse,
  type EnquiryStatus,
  type TrialBookingStatus,
} from './adminSchemas';

export type AdminErrorContext = 'login' | 'change-password' | 'session' | 'upload' | 'default';

const SAFE_PASSWORD_POLICY_MESSAGES: Record<string, string> = {
  'Password must be at least 12 characters long':
    'Password must be at least 12 characters long.',
  'Password must be 200 characters or fewer': 'Password must be 200 characters or fewer.',
  'Password must not match the email address': 'New password must not match your email address.',
  'Password must not contain your email username':
    'New password must not contain your email username.',
  'Password must not contain brand terms such as "combat" or "cartel"':
    'New password must not contain brand terms such as "combat" or "cartel".',
  'Password is too common; choose a stronger passphrase':
    'Password is too common. Choose a stronger passphrase.',
  'New password must be different from your current password':
    'New password must be different from your current password.',
};

const SAFE_CONFLICT_409_MESSAGES = new Set([
  'Cannot delete a class that still has schedule slots. Deactivate it instead.',
  'Trainer already has an overlapping schedule slot on this day',
]);

const SAFE_CONTENT_400_MESSAGES = new Set([
  'Image file is required',
  'Only valid JPEG, PNG, and WebP images are allowed',
  'Invalid file upload',
  'Reorder list must match all existing records',
  'Start time must be before end time',
  'Selected class does not exist',
  'Selected trainer does not exist',
  'Placeholder images cannot have a Cloudinary publicId',
  'Cloudinary is not configured for hosted images',
  'Hosted image requires a valid publicId inside the configured folder',
  'Image URL must belong to our configured Cloudinary cloud',
  'Image URL does not match our Cloudinary cloud path',
  'Image URL does not match the provided publicId',
  'Validation failed',
]);

let sessionExpiredHandler: (() => void) | null = null;

export function setAdminSessionExpiredHandler(handler: (() => void) | null): void {
  sessionExpiredHandler = handler;
}

export function mapAdminApiError(
  status: number | null,
  serverMessage: string | undefined,
  retryAfterSeconds: number | null,
  context: AdminErrorContext = 'default',
): string {
  if (status === null) {
    return 'Unable to connect right now. Please check your connection and try again.';
  }

  if (context === 'login') {
    if (status === 400 || status === 401) {
      return 'Invalid email or password';
    }
    if (status === 429) {
      const waitMinutes = parseRetryAfterMinutes(retryAfterSeconds);
      if (waitMinutes !== null) {
        const unit = waitMinutes === 1 ? 'minute' : 'minutes';
        return `Too many attempts. Please try again later. Wait about ${waitMinutes} ${unit}.`;
      }
      return 'Too many attempts. Please try again later.';
    }
  }

  if (context === 'change-password') {
    if (status === 401 && serverMessage?.trim() === 'Current password is incorrect') {
      return 'Current password is incorrect.';
    }
    if (status === 400) {
      const trimmed = serverMessage?.trim() ?? '';
      if (Object.hasOwn(SAFE_PASSWORD_POLICY_MESSAGES, trimmed)) {
        const safe = SAFE_PASSWORD_POLICY_MESSAGES[trimmed];
        if (safe) {
          return safe;
        }
      }
      return 'Please check your password details and try again.';
    }
  }

  if (status === 401) {
    return 'Your session has expired. Please log in again.';
  }
  if (status === 400) {
    const trimmed = serverMessage?.trim() ?? '';
    if (trimmed === 'Validation failed') {
      return 'Please check the highlighted fields and try again.';
    }
    if (SAFE_CONTENT_400_MESSAGES.has(trimmed)) {
      return trimmed;
    }
    return 'Please check your input and try again.';
  }
  if (status === 403) {
    return 'Security check failed. Please refresh the page and try again.';
  }
  if (status === 404) {
    return 'Record not found. It may have already been removed.';
  }
  if (status === 409) {
    const trimmed = serverMessage?.trim() ?? '';
    if (SAFE_CONFLICT_409_MESSAGES.has(trimmed)) {
      return trimmed;
    }
    return 'This change conflicts with an existing record.';
  }
  if (status === 413) {
    return 'File is too large. Please choose an image that is 5 MB or smaller.';
  }
  if (status === 429) {
    return context === 'upload'
      ? 'Too many image uploads in a short time. Please try again later.'
      : 'Too many attempts. Please try again later.';
  }
  if (status === 503) {
    const trimmed = serverMessage?.trim() ?? '';
    if (trimmed === 'Image uploads are not configured') {
      return 'Image uploads are not configured.';
    }
    return 'Service is busy waking up. Please try again in a moment.';
  }
  if (status >= 500) {
    return 'Something went wrong on our side. Please try again shortly.';
  }

  return 'Request failed. Please try again.';
}

async function adminFetch<T>(
  path: string,
  options: Omit<ApiFetchOptions<T>, 'mapError'> = {},
  context: AdminErrorContext = 'default',
): Promise<T> {
  try {
    return await apiFetch<T>(path, {
      ...options,
      mapError: (status, serverMessage, retryAfterSeconds) =>
        mapAdminApiError(status, serverMessage, retryAfterSeconds, context),
    });
  } catch (error) {
    if (
      error instanceof ApiError &&
      error.status === 401 &&
      context !== 'login' &&
      !(context === 'change-password' && error.isIncorrectCurrentPassword)
    ) {
      if (context !== 'session') {
        sessionExpiredHandler?.();
      }
    }
    throw error;
  }
}

export function fetchAdminMe(): Promise<{ email: string }> {
  return adminFetch('/api/admin/me', { schema: adminMeSchema }, 'session');
}

export function adminLogin(body: { email: string; password: string }): Promise<{ ok: true }> {
  return adminFetch(
    '/api/admin/login',
    {
      method: 'POST',
      body: JSON.stringify(body),
      schema: adminOkSchema,
    },
    'login',
  );
}

export function adminLogout(): Promise<{ ok: true }> {
  return adminFetch(
    '/api/admin/logout',
    {
      method: 'POST',
      schema: adminOkSchema,
    },
    'session',
  );
}

export function adminChangePassword(body: {
  currentPassword: string;
  newPassword: string;
}): Promise<{ ok: true }> {
  return adminFetch(
    '/api/admin/change-password',
    {
      method: 'POST',
      body: JSON.stringify(body),
      schema: adminOkSchema,
    },
    'change-password',
  );
}

export interface LeadListParams {
  page: number;
  pageSize: number;
  status?: string;
  search?: string;
}

function buildLeadQueryString(params: LeadListParams): string {
  const qs = new URLSearchParams();
  const safePage = Math.max(1, Math.min(10_000, Math.floor(params.page)));
  const safePageSize = Math.max(
    1,
    Math.min(ADMIN_LIMITS.PAGE_SIZE_MAX, Math.floor(params.pageSize)),
  );
  qs.set('page', String(safePage));
  qs.set('pageSize', String(safePageSize));

  if (params.status && params.status.trim().length > 0) {
    qs.set('status', params.status.trim());
  }

  const cleanSearch = (params.search ?? '').trim().replace(/\s+/g, ' ');
  if (cleanSearch.length > 0) {
    qs.set('search', cleanSearch.slice(0, ADMIN_LIMITS.SEARCH_MAX_LENGTH));
  }

  return qs.toString();
}

export function fetchAdminTrialBookings(
  params: LeadListParams,
): Promise<AdminTrialBookingsResponse> {
  const query = buildLeadQueryString(params);
  return adminFetch(`/api/admin/trial-bookings?${query}`, {
    schema: adminTrialBookingsResponseSchema,
  });
}

export async function updateTrialBookingStatus(
  id: string,
  status: TrialBookingStatus,
): Promise<AdminTrialBookingItem> {
  const data = await adminFetch(`/api/admin/trial-bookings/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
    schema: adminTrialBookingPatchResponseSchema,
  });
  return data.item;
}

export function deleteTrialBooking(id: string): Promise<{ ok: true }> {
  return adminFetch(`/api/admin/trial-bookings/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    schema: adminOkSchema,
  });
}

export function fetchAdminEnquiries(params: LeadListParams): Promise<AdminEnquiriesResponse> {
  const query = buildLeadQueryString(params);
  return adminFetch(`/api/admin/enquiries?${query}`, {
    schema: adminEnquiriesResponseSchema,
  });
}

export async function updateEnquiryStatus(
  id: string,
  status: EnquiryStatus,
): Promise<AdminEnquiryItem> {
  const data = await adminFetch(`/api/admin/enquiries/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
    schema: adminEnquiryPatchResponseSchema,
  });
  return data.item;
}

export function deleteEnquiry(id: string): Promise<{ ok: true }> {
  return adminFetch(`/api/admin/enquiries/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    schema: adminOkSchema,
  });
}

export function purgeAdminLeads(body: {
  type: 'trial-bookings' | 'enquiries';
  olderThanDays: number;
  confirm: true;
}): Promise<{ deletedCount: number }> {
  return adminFetch('/api/admin/leads/purge', {
    method: 'POST',
    body: JSON.stringify(body),
    schema: adminPurgeResponseSchema,
  });
}

// --- Image Upload (multipart FormData; Content-Type left unset so browser sets boundary) ---
export function uploadAdminImage(file: File): Promise<{ url: string; publicId: string }> {
  const formData = new FormData();
  formData.append('file', file);
  return adminFetch(
    '/api/admin/uploads',
    {
      method: 'POST',
      body: formData,
      schema: adminUploadResponseSchema,
    },
    'upload',
  );
}

// --- Site Settings ---
const siteSettingItemResponseSchema = z.object({ item: adminSiteSettingRecordSchema });

export async function fetchAdminSettings(): Promise<AdminSiteSettingRecord> {
  const data = await adminFetch('/api/admin/settings', { schema: siteSettingItemResponseSchema });
  return data.item;
}

export async function updateAdminSettings(
  body: Omit<AdminSiteSettingRecord, 'id'>,
): Promise<AdminSiteSettingRecord> {
  const data = await adminFetch('/api/admin/settings', {
    method: 'PUT',
    body: JSON.stringify(body),
    schema: siteSettingItemResponseSchema,
  });
  return data.item;
}

// --- Classes ---
const classListSchema = z.object({ items: z.array(adminClassRecordSchema) });
const classItemSchema = z.object({ item: adminClassRecordSchema });

export async function fetchAdminClasses(): Promise<AdminClassRecord[]> {
  const data = await adminFetch('/api/admin/classes', { schema: classListSchema });
  return data.items;
}

export async function fetchAdminClass(id: string): Promise<AdminClassRecord> {
  const data = await adminFetch(`/api/admin/classes/${encodeURIComponent(id)}`, {
    schema: classItemSchema,
  });
  return data.item;
}

export async function createAdminClass(body: {
  name: string;
  description: string;
  imageUrl: string;
  imagePublicId: string | null;
  isActive: boolean;
}): Promise<AdminClassRecord> {
  const data = await adminFetch('/api/admin/classes', {
    method: 'POST',
    body: JSON.stringify(body),
    schema: classItemSchema,
  });
  return data.item;
}

export async function updateAdminClass(
  id: string,
  body: {
    name?: string;
    description?: string;
    imageUrl?: string;
    imagePublicId?: string | null;
    isActive?: boolean;
  },
): Promise<AdminClassRecord> {
  const data = await adminFetch(`/api/admin/classes/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(body),
    schema: classItemSchema,
  });
  return data.item;
}

export function deleteAdminClass(id: string): Promise<{ ok: true }> {
  return adminFetch(`/api/admin/classes/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    schema: adminOkSchema,
  });
}

export function reorderAdminClasses(ids: string[]): Promise<{ ok: true }> {
  return adminFetch('/api/admin/classes/reorder', {
    method: 'PUT',
    body: JSON.stringify({ ids }),
    schema: adminOkSchema,
  });
}

// --- Trainers ---
const trainerListSchema = z.object({ items: z.array(adminTrainerRecordSchema) });
const trainerItemSchema = z.object({ item: adminTrainerRecordSchema });

export async function fetchAdminTrainers(): Promise<AdminTrainerRecord[]> {
  const data = await adminFetch('/api/admin/trainers', { schema: trainerListSchema });
  return data.items;
}

export async function fetchAdminTrainer(id: string): Promise<AdminTrainerRecord> {
  const data = await adminFetch(`/api/admin/trainers/${encodeURIComponent(id)}`, {
    schema: trainerItemSchema,
  });
  return data.item;
}

export async function createAdminTrainer(body: {
  name: string;
  title: string;
  bio: string;
  specialties: string[];
  achievements: string[];
  photoUrl: string;
  photoPublicId: string | null;
  isActive: boolean;
}): Promise<AdminTrainerRecord> {
  const data = await adminFetch('/api/admin/trainers', {
    method: 'POST',
    body: JSON.stringify(body),
    schema: trainerItemSchema,
  });
  return data.item;
}

export async function updateAdminTrainer(
  id: string,
  body: {
    name?: string;
    title?: string;
    bio?: string;
    specialties?: string[];
    achievements?: string[];
    photoUrl?: string;
    photoPublicId?: string | null;
    isActive?: boolean;
  },
): Promise<AdminTrainerRecord> {
  const data = await adminFetch(`/api/admin/trainers/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(body),
    schema: trainerItemSchema,
  });
  return data.item;
}

export function deleteAdminTrainer(id: string): Promise<{ ok: true }> {
  return adminFetch(`/api/admin/trainers/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    schema: adminOkSchema,
  });
}

export function reorderAdminTrainers(ids: string[]): Promise<{ ok: true }> {
  return adminFetch('/api/admin/trainers/reorder', {
    method: 'PUT',
    body: JSON.stringify({ ids }),
    schema: adminOkSchema,
  });
}

// --- Schedule ---
const scheduleListSchema = z.object({ items: z.array(adminScheduleRecordSchema) });
const scheduleItemSchema = z.object({ item: adminScheduleRecordSchema });

export async function fetchAdminSchedule(): Promise<AdminScheduleRecord[]> {
  const data = await adminFetch('/api/admin/schedule', { schema: scheduleListSchema });
  return data.items;
}

export async function fetchAdminScheduleSlot(id: string): Promise<AdminScheduleRecord> {
  const data = await adminFetch(`/api/admin/schedule/${encodeURIComponent(id)}`, {
    schema: scheduleItemSchema,
  });
  return data.item;
}

export async function createAdminScheduleSlot(body: {
  classTypeId: string;
  trainerId: string | null;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isActive: boolean;
}): Promise<AdminScheduleRecord> {
  const data = await adminFetch('/api/admin/schedule', {
    method: 'POST',
    body: JSON.stringify(body),
    schema: scheduleItemSchema,
  });
  return data.item;
}

export async function updateAdminScheduleSlot(
  id: string,
  body: {
    classTypeId?: string;
    trainerId?: string | null;
    dayOfWeek?: number;
    startTime?: string;
    endTime?: string;
    isActive?: boolean;
  },
): Promise<AdminScheduleRecord> {
  const data = await adminFetch(`/api/admin/schedule/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(body),
    schema: scheduleItemSchema,
  });
  return data.item;
}

export function deleteAdminScheduleSlot(id: string): Promise<{ ok: true }> {
  return adminFetch(`/api/admin/schedule/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    schema: adminOkSchema,
  });
}

// --- Pricing ---
const pricingListSchema = z.object({ items: z.array(adminPricingRecordSchema) });
const pricingItemSchema = z.object({ item: adminPricingRecordSchema });

export async function fetchAdminPricing(): Promise<AdminPricingRecord[]> {
  const data = await adminFetch('/api/admin/pricing', { schema: pricingListSchema });
  return data.items;
}

export async function fetchAdminPricingPlan(id: string): Promise<AdminPricingRecord> {
  const data = await adminFetch(`/api/admin/pricing/${encodeURIComponent(id)}`, {
    schema: pricingItemSchema,
  });
  return data.item;
}

export async function createAdminPricingPlan(body: {
  name: string;
  priceInr: number;
  periodLabel: string;
  description: string;
  features: string[];
  isHighlighted: boolean;
  isActive: boolean;
}): Promise<AdminPricingRecord> {
  const data = await adminFetch('/api/admin/pricing', {
    method: 'POST',
    body: JSON.stringify(body),
    schema: pricingItemSchema,
  });
  return data.item;
}

export async function updateAdminPricingPlan(
  id: string,
  body: {
    name?: string;
    priceInr?: number;
    periodLabel?: string;
    description?: string;
    features?: string[];
    isHighlighted?: boolean;
    isActive?: boolean;
  },
): Promise<AdminPricingRecord> {
  const data = await adminFetch(`/api/admin/pricing/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(body),
    schema: pricingItemSchema,
  });
  return data.item;
}

export function deleteAdminPricingPlan(id: string): Promise<{ ok: true }> {
  return adminFetch(`/api/admin/pricing/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    schema: adminOkSchema,
  });
}

export function reorderAdminPricingPlans(ids: string[]): Promise<{ ok: true }> {
  return adminFetch('/api/admin/pricing/reorder', {
    method: 'PUT',
    body: JSON.stringify({ ids }),
    schema: adminOkSchema,
  });
}

// --- Gallery ---
const galleryListSchema = z.object({ items: z.array(adminGalleryRecordSchema) });
const galleryItemSchema = z.object({ item: adminGalleryRecordSchema });

export async function fetchAdminGallery(): Promise<AdminGalleryRecord[]> {
  const data = await adminFetch('/api/admin/gallery', { schema: galleryListSchema });
  return data.items;
}

export async function fetchAdminGalleryImage(id: string): Promise<AdminGalleryRecord> {
  const data = await adminFetch(`/api/admin/gallery/${encodeURIComponent(id)}`, {
    schema: galleryItemSchema,
  });
  return data.item;
}

export async function createAdminGalleryImage(body: {
  url: string;
  publicId: string | null;
  caption: string;
  isActive: boolean;
}): Promise<AdminGalleryRecord> {
  const data = await adminFetch('/api/admin/gallery', {
    method: 'POST',
    body: JSON.stringify(body),
    schema: galleryItemSchema,
  });
  return data.item;
}

export async function updateAdminGalleryImage(
  id: string,
  body: {
    url?: string;
    publicId?: string | null;
    caption?: string;
    isActive?: boolean;
  },
): Promise<AdminGalleryRecord> {
  const data = await adminFetch(`/api/admin/gallery/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(body),
    schema: galleryItemSchema,
  });
  return data.item;
}

export function deleteAdminGalleryImage(id: string): Promise<{ ok: true }> {
  return adminFetch(`/api/admin/gallery/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    schema: adminOkSchema,
  });
}

export function reorderAdminGalleryImages(ids: string[]): Promise<{ ok: true }> {
  return adminFetch('/api/admin/gallery/reorder', {
    method: 'PUT',
    body: JSON.stringify({ ids }),
    schema: adminOkSchema,
  });
}

// --- Gear ---
const gearListSchema = z.object({ items: z.array(adminGearRecordSchema) });
const gearItemSchema = z.object({ item: adminGearRecordSchema });

export async function fetchAdminGear(): Promise<AdminGearRecord[]> {
  const data = await adminFetch('/api/admin/gear', { schema: gearListSchema });
  return data.items;
}

export async function fetchAdminGearItem(id: string): Promise<AdminGearRecord> {
  const data = await adminFetch(`/api/admin/gear/${encodeURIComponent(id)}`, {
    schema: gearItemSchema,
  });
  return data.item;
}

export async function createAdminGearItem(body: {
  name: string;
  description: string;
  priceInr: number | null;
  imageUrl: string;
  imagePublicId: string | null;
  isAvailable: boolean;
  isActive: boolean;
}): Promise<AdminGearRecord> {
  const data = await adminFetch('/api/admin/gear', {
    method: 'POST',
    body: JSON.stringify(body),
    schema: gearItemSchema,
  });
  return data.item;
}

export async function updateAdminGearItem(
  id: string,
  body: {
    name?: string;
    description?: string;
    priceInr?: number | null;
    imageUrl?: string;
    imagePublicId?: string | null;
    isAvailable?: boolean;
    isActive?: boolean;
  },
): Promise<AdminGearRecord> {
  const data = await adminFetch(`/api/admin/gear/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(body),
    schema: gearItemSchema,
  });
  return data.item;
}

export function deleteAdminGearItem(id: string): Promise<{ ok: true }> {
  return adminFetch(`/api/admin/gear/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    schema: adminOkSchema,
  });
}

export function reorderAdminGearItems(ids: string[]): Promise<{ ok: true }> {
  return adminFetch('/api/admin/gear/reorder', {
    method: 'PUT',
    body: JSON.stringify({ ids }),
    schema: adminOkSchema,
  });
}

// --- Highlights ---
const highlightListSchema = z.object({ items: z.array(adminHighlightRecordSchema) });
const highlightItemSchema = z.object({ item: adminHighlightRecordSchema });

export async function fetchAdminHighlights(): Promise<AdminHighlightRecord[]> {
  const data = await adminFetch('/api/admin/highlights', { schema: highlightListSchema });
  return data.items;
}

export async function fetchAdminHighlight(id: string): Promise<AdminHighlightRecord> {
  const data = await adminFetch(`/api/admin/highlights/${encodeURIComponent(id)}`, {
    schema: highlightItemSchema,
  });
  return data.item;
}

export async function createAdminHighlight(body: {
  title: string;
  text: string;
  isActive: boolean;
}): Promise<AdminHighlightRecord> {
  const data = await adminFetch('/api/admin/highlights', {
    method: 'POST',
    body: JSON.stringify(body),
    schema: highlightItemSchema,
  });
  return data.item;
}

export async function updateAdminHighlight(
  id: string,
  body: {
    title?: string;
    text?: string;
    isActive?: boolean;
  },
): Promise<AdminHighlightRecord> {
  const data = await adminFetch(`/api/admin/highlights/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(body),
    schema: highlightItemSchema,
  });
  return data.item;
}

export function deleteAdminHighlight(id: string): Promise<{ ok: true }> {
  return adminFetch(`/api/admin/highlights/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    schema: adminOkSchema,
  });
}

export function reorderAdminHighlights(ids: string[]): Promise<{ ok: true }> {
  return adminFetch('/api/admin/highlights/reorder', {
    method: 'PUT',
    body: JSON.stringify({ ids }),
    schema: adminOkSchema,
  });
}

// --- Achievements ---
const achievementListSchema = z.object({ items: z.array(adminAchievementRecordSchema) });
const achievementItemSchema = z.object({ item: adminAchievementRecordSchema });

export async function fetchAdminAchievements(): Promise<AdminAchievementRecord[]> {
  const data = await adminFetch('/api/admin/achievements', { schema: achievementListSchema });
  return data.items;
}

export async function fetchAdminAchievement(id: string): Promise<AdminAchievementRecord> {
  const data = await adminFetch(`/api/admin/achievements/${encodeURIComponent(id)}`, {
    schema: achievementItemSchema,
  });
  return data.item;
}

export async function createAdminAchievement(body: {
  title: string;
  description: string | null;
  year: number | null;
  isActive: boolean;
}): Promise<AdminAchievementRecord> {
  const data = await adminFetch('/api/admin/achievements', {
    method: 'POST',
    body: JSON.stringify(body),
    schema: achievementItemSchema,
  });
  return data.item;
}

export async function updateAdminAchievement(
  id: string,
  body: {
    title?: string;
    description?: string | null;
    year?: number | null;
    isActive?: boolean;
  },
): Promise<AdminAchievementRecord> {
  const data = await adminFetch(`/api/admin/achievements/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(body),
    schema: achievementItemSchema,
  });
  return data.item;
}

export function deleteAdminAchievement(id: string): Promise<{ ok: true }> {
  return adminFetch(`/api/admin/achievements/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    schema: adminOkSchema,
  });
}

export function reorderAdminAchievements(ids: string[]): Promise<{ ok: true }> {
  return adminFetch('/api/admin/achievements/reorder', {
    method: 'PUT',
    body: JSON.stringify({ ids }),
    schema: adminOkSchema,
  });
}

// --- Testimonials ---
const testimonialListSchema = z.object({ items: z.array(adminTestimonialRecordSchema) });
const testimonialItemSchema = z.object({ item: adminTestimonialRecordSchema });

export async function fetchAdminTestimonials(): Promise<AdminTestimonialRecord[]> {
  const data = await adminFetch('/api/admin/testimonials', { schema: testimonialListSchema });
  return data.items;
}

export async function fetchAdminTestimonial(id: string): Promise<AdminTestimonialRecord> {
  const data = await adminFetch(`/api/admin/testimonials/${encodeURIComponent(id)}`, {
    schema: testimonialItemSchema,
  });
  return data.item;
}

export async function createAdminTestimonial(body: {
  name: string;
  detail: string | null;
  quote: string;
  isActive: boolean;
}): Promise<AdminTestimonialRecord> {
  const data = await adminFetch('/api/admin/testimonials', {
    method: 'POST',
    body: JSON.stringify(body),
    schema: testimonialItemSchema,
  });
  return data.item;
}

export async function updateAdminTestimonial(
  id: string,
  body: {
    name?: string;
    detail?: string | null;
    quote?: string;
    isActive?: boolean;
  },
): Promise<AdminTestimonialRecord> {
  const data = await adminFetch(`/api/admin/testimonials/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(body),
    schema: testimonialItemSchema,
  });
  return data.item;
}

export function deleteAdminTestimonial(id: string): Promise<{ ok: true }> {
  return adminFetch(`/api/admin/testimonials/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    schema: adminOkSchema,
  });
}

export function reorderAdminTestimonials(ids: string[]): Promise<{ ok: true }> {
  return adminFetch('/api/admin/testimonials/reorder', {
    method: 'PUT',
    body: JSON.stringify({ ids }),
    schema: adminOkSchema,
  });
}
