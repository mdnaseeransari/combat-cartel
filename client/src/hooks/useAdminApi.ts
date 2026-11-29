import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import {
  adminChangePassword,
  adminLogin,
  adminLogout,
  deleteEnquiry,
  deleteTrialBooking,
  fetchAdminEnquiries,
  fetchAdminMe,
  fetchAdminTrialBookings,
  purgeAdminLeads,
  updateEnquiryStatus,
  updateTrialBookingStatus,
  type LeadListParams,
} from '../lib/adminApi';
import type { EnquiryStatus, TrialBookingStatus } from '../lib/adminSchemas';
import { ApiError } from '../lib/api';

const LEAD_GC_TIME_MS = 60 * 1000;

export function clearAdminQueryCache(queryClient: QueryClient): void {
  queryClient.removeQueries({ queryKey: ['admin'] });
}

function shouldRetryAdminQuery(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
    return false;
  }
  return failureCount < 1;
}

export function useAdminMe() {
  return useQuery({
    queryKey: ['admin', 'me'],
    queryFn: fetchAdminMe,
    staleTime: 0,
    gcTime: LEAD_GC_TIME_MS,
    retry: false,
  });
}

export function useAdminTrialBookings(params: LeadListParams, enabled = true) {
  return useQuery({
    queryKey: ['admin', 'trial-bookings', params],
    queryFn: () => fetchAdminTrialBookings(params),
    staleTime: 0,
    gcTime: LEAD_GC_TIME_MS,
    retry: shouldRetryAdminQuery,
    enabled,
  });
}

export function useAdminEnquiries(params: LeadListParams, enabled = true) {
  return useQuery({
    queryKey: ['admin', 'enquiries', params],
    queryFn: () => fetchAdminEnquiries(params),
    staleTime: 0,
    gcTime: LEAD_GC_TIME_MS,
    retry: shouldRetryAdminQuery,
    enabled,
  });
}

export function useAdminLogin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: adminLogin,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin', 'me'] });
    },
  });
}

export function useAdminLogout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: adminLogout,
    onSettled: () => {
      clearAdminQueryCache(queryClient);
    },
  });
}

export function useAdminChangePassword() {
  return useMutation({
    mutationFn: adminChangePassword,
  });
}

export function useUpdateTrialBookingStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: TrialBookingStatus }) =>
      updateTrialBookingStatus(id, status),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin', 'trial-bookings'] });
    },
  });
}

export function useDeleteTrialBooking() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteTrialBooking(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin', 'trial-bookings'] });
    },
  });
}

export function useUpdateEnquiryStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: EnquiryStatus }) =>
      updateEnquiryStatus(id, status),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin', 'enquiries'] });
    },
  });
}

export function useDeleteEnquiry() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteEnquiry(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin', 'enquiries'] });
    },
  });
}

export function usePurgeAdminLeads() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: purgeAdminLeads,
    onSuccess: async (_data, variables) => {
      await queryClient.invalidateQueries({ queryKey: ['admin', variables.type] });
    },
  });
}
