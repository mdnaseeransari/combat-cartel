import { ApiError, apiFetch, type ApiFetchOptions } from './api';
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

export type AdminErrorContext = 'login' | 'change-password' | 'session' | 'default';

const SAFE_PASSWORD_POLICY_MESSAGES: Record<string, string> = {
  'Password must be at least 12 characters long':
    'Password must be at least 12 characters long.',
  'Password must be 200 characters or fewer': 'Password must be 200 characters or fewer.',
  'Password must not match the email address': 'New password must not match your email address.',
  'Password is too common; choose a stronger passphrase':
    'Password is too common. Choose a stronger passphrase.',
  'New password must be different from your current password':
    'New password must be different from your current password.',
};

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
    return 'Please check your input and try again.';
  }
  if (status === 403) {
    return 'Security check failed. Please refresh the page and try again.';
  }
  if (status === 404) {
    return 'Record not found. It may have already been removed.';
  }
  if (status === 429) {
    return 'Too many attempts. Please try again later.';
  }
  if (status === 503) {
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
