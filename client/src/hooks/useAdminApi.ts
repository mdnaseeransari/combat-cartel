import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import {
  adminChangePassword,
  adminLogin,
  adminLogout,
  createAdminAchievement,
  createAdminClass,
  createAdminGalleryImage,
  createAdminGearItem,
  createAdminHighlight,
  createAdminPricingPlan,
  createAdminScheduleSlot,
  createAdminTestimonial,
  createAdminTrainer,
  deleteAdminAchievement,
  deleteAdminClass,
  deleteAdminGalleryImage,
  deleteAdminGearItem,
  deleteAdminHighlight,
  deleteAdminPricingPlan,
  deleteAdminScheduleSlot,
  deleteAdminTestimonial,
  deleteAdminTrainer,
  deleteEnquiry,
  deleteTrialBooking,
  fetchAdminAchievement,
  fetchAdminAchievements,
  fetchAdminClass,
  fetchAdminClasses,
  fetchAdminEnquiries,
  fetchAdminGallery,
  fetchAdminGalleryImage,
  fetchAdminGear,
  fetchAdminGearItem,
  fetchAdminHighlight,
  fetchAdminHighlights,
  fetchAdminMe,
  fetchAdminPricing,
  fetchAdminPricingPlan,
  fetchAdminSchedule,
  fetchAdminScheduleSlot,
  fetchAdminSettings,
  fetchAdminTestimonial,
  fetchAdminTestimonials,
  fetchAdminTrainer,
  fetchAdminTrainers,
  fetchAdminTrialBookings,
  purgeAdminLeads,
  reorderAdminAchievements,
  reorderAdminClasses,
  reorderAdminGalleryImages,
  reorderAdminGearItems,
  reorderAdminHighlights,
  reorderAdminPricingPlans,
  reorderAdminTestimonials,
  reorderAdminTrainers,
  updateAdminAchievement,
  updateAdminClass,
  updateAdminGalleryImage,
  updateAdminGearItem,
  updateAdminHighlight,
  updateAdminPricingPlan,
  updateAdminScheduleSlot,
  updateAdminSettings,
  updateAdminTestimonial,
  updateAdminTrainer,
  updateEnquiryStatus,
  updateTrialBookingStatus,
  uploadAdminImage,
  type LeadListParams,
} from '../lib/adminApi';
import type { AdminSiteSettingRecord } from '../lib/adminContentSchemas';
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

// --- Uploads ---
export function useUploadAdminImage() {
  return useMutation({
    mutationFn: (file: File) => uploadAdminImage(file),
  });
}

// --- Site Settings ---
export function useAdminSettings() {
  return useQuery({
    queryKey: ['admin', 'settings'],
    queryFn: fetchAdminSettings,
    staleTime: 0,
    gcTime: LEAD_GC_TIME_MS,
    retry: shouldRetryAdminQuery,
  });
}

export function useUpdateAdminSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: Omit<AdminSiteSettingRecord, 'id'>) => updateAdminSettings(body),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'settings'] }),
        queryClient.invalidateQueries({ queryKey: ['public', 'settings'] }),
      ]);
    },
  });
}

// --- Classes ---
export function useAdminClasses() {
  return useQuery({
    queryKey: ['admin', 'classes'],
    queryFn: fetchAdminClasses,
    staleTime: 0,
    gcTime: LEAD_GC_TIME_MS,
    retry: shouldRetryAdminQuery,
  });
}

export function useAdminClass(id: string | undefined) {
  return useQuery({
    queryKey: ['admin', 'classes', id],
    queryFn: () => fetchAdminClass(id!),
    staleTime: 0,
    gcTime: LEAD_GC_TIME_MS,
    retry: shouldRetryAdminQuery,
    enabled: Boolean(id),
  });
}

export function useSaveAdminClass(id?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: {
      name: string;
      description: string;
      imageUrl: string;
      imagePublicId: string | null;
      isActive: boolean;
    }) => (id ? updateAdminClass(id, body) : createAdminClass(body)),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'classes'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'schedule'] }),
        queryClient.invalidateQueries({ queryKey: ['public', 'classes'] }),
        queryClient.invalidateQueries({ queryKey: ['public', 'schedule'] }),
      ]);
    },
  });
}

export function useDeleteAdminClass() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteAdminClass(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'classes'] }),
        queryClient.invalidateQueries({ queryKey: ['public', 'classes'] }),
      ]);
    },
  });
}

export function useReorderAdminClasses() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (ids: string[]) => reorderAdminClasses(ids),
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'classes'] }),
        queryClient.invalidateQueries({ queryKey: ['public', 'classes'] }),
      ]);
    },
  });
}

// --- Trainers ---
export function useAdminTrainers() {
  return useQuery({
    queryKey: ['admin', 'trainers'],
    queryFn: fetchAdminTrainers,
    staleTime: 0,
    gcTime: LEAD_GC_TIME_MS,
    retry: shouldRetryAdminQuery,
  });
}

export function useAdminTrainer(id: string | undefined) {
  return useQuery({
    queryKey: ['admin', 'trainers', id],
    queryFn: () => fetchAdminTrainer(id!),
    staleTime: 0,
    gcTime: LEAD_GC_TIME_MS,
    retry: shouldRetryAdminQuery,
    enabled: Boolean(id),
  });
}

export function useSaveAdminTrainer(id?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: {
      name: string;
      title: string;
      bio: string;
      specialties: string[];
      achievements: string[];
      photoUrl: string;
      photoPublicId: string | null;
      isActive: boolean;
    }) => (id ? updateAdminTrainer(id, body) : createAdminTrainer(body)),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'trainers'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'schedule'] }),
        queryClient.invalidateQueries({ queryKey: ['public', 'trainers'] }),
        queryClient.invalidateQueries({ queryKey: ['public', 'schedule'] }),
      ]);
    },
  });
}

export function useDeleteAdminTrainer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteAdminTrainer(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'trainers'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'schedule'] }),
        queryClient.invalidateQueries({ queryKey: ['public', 'trainers'] }),
        queryClient.invalidateQueries({ queryKey: ['public', 'schedule'] }),
      ]);
    },
  });
}

export function useReorderAdminTrainers() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (ids: string[]) => reorderAdminTrainers(ids),
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'trainers'] }),
        queryClient.invalidateQueries({ queryKey: ['public', 'trainers'] }),
      ]);
    },
  });
}

// --- Schedule ---
export function useAdminSchedule() {
  return useQuery({
    queryKey: ['admin', 'schedule'],
    queryFn: fetchAdminSchedule,
    staleTime: 0,
    gcTime: LEAD_GC_TIME_MS,
    retry: shouldRetryAdminQuery,
  });
}

export function useAdminScheduleSlot(id: string | undefined) {
  return useQuery({
    queryKey: ['admin', 'schedule', id],
    queryFn: () => fetchAdminScheduleSlot(id!),
    staleTime: 0,
    gcTime: LEAD_GC_TIME_MS,
    retry: shouldRetryAdminQuery,
    enabled: Boolean(id),
  });
}

export function useSaveAdminScheduleSlot(id?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: {
      classTypeId: string;
      trainerId: string | null;
      dayOfWeek: number;
      startTime: string;
      endTime: string;
      isActive: boolean;
    }) => (id ? updateAdminScheduleSlot(id, body) : createAdminScheduleSlot(body)),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'schedule'] }),
        queryClient.invalidateQueries({ queryKey: ['public', 'schedule'] }),
      ]);
    },
  });
}

export function useDeleteAdminScheduleSlot() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteAdminScheduleSlot(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'schedule'] }),
        queryClient.invalidateQueries({ queryKey: ['public', 'schedule'] }),
      ]);
    },
  });
}

// --- Pricing ---
export function useAdminPricing() {
  return useQuery({
    queryKey: ['admin', 'pricing'],
    queryFn: fetchAdminPricing,
    staleTime: 0,
    gcTime: LEAD_GC_TIME_MS,
    retry: shouldRetryAdminQuery,
  });
}

export function useAdminPricingPlan(id: string | undefined) {
  return useQuery({
    queryKey: ['admin', 'pricing', id],
    queryFn: () => fetchAdminPricingPlan(id!),
    staleTime: 0,
    gcTime: LEAD_GC_TIME_MS,
    retry: shouldRetryAdminQuery,
    enabled: Boolean(id),
  });
}

export function useSaveAdminPricingPlan(id?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: {
      name: string;
      priceInr: number;
      periodLabel: string;
      description: string;
      features: string[];
      isHighlighted: boolean;
      isActive: boolean;
    }) => (id ? updateAdminPricingPlan(id, body) : createAdminPricingPlan(body)),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'pricing'] }),
        queryClient.invalidateQueries({ queryKey: ['public', 'pricing'] }),
      ]);
    },
  });
}

export function useDeleteAdminPricingPlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteAdminPricingPlan(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'pricing'] }),
        queryClient.invalidateQueries({ queryKey: ['public', 'pricing'] }),
      ]);
    },
  });
}

export function useReorderAdminPricingPlans() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (ids: string[]) => reorderAdminPricingPlans(ids),
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'pricing'] }),
        queryClient.invalidateQueries({ queryKey: ['public', 'pricing'] }),
      ]);
    },
  });
}

// --- Gallery ---
export function useAdminGallery() {
  return useQuery({
    queryKey: ['admin', 'gallery'],
    queryFn: fetchAdminGallery,
    staleTime: 0,
    gcTime: LEAD_GC_TIME_MS,
    retry: shouldRetryAdminQuery,
  });
}

export function useAdminGalleryImage(id: string | undefined) {
  return useQuery({
    queryKey: ['admin', 'gallery', id],
    queryFn: () => fetchAdminGalleryImage(id!),
    staleTime: 0,
    gcTime: LEAD_GC_TIME_MS,
    retry: shouldRetryAdminQuery,
    enabled: Boolean(id),
  });
}

export function useSaveAdminGalleryImage(id?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: {
      url: string;
      publicId: string | null;
      caption: string;
      isActive: boolean;
    }) => (id ? updateAdminGalleryImage(id, body) : createAdminGalleryImage(body)),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'gallery'] }),
        queryClient.invalidateQueries({ queryKey: ['public', 'gallery'] }),
      ]);
    },
  });
}

export function useDeleteAdminGalleryImage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteAdminGalleryImage(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'gallery'] }),
        queryClient.invalidateQueries({ queryKey: ['public', 'gallery'] }),
      ]);
    },
  });
}

export function useReorderAdminGalleryImages() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (ids: string[]) => reorderAdminGalleryImages(ids),
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'gallery'] }),
        queryClient.invalidateQueries({ queryKey: ['public', 'gallery'] }),
      ]);
    },
  });
}

// --- Gear ---
export function useAdminGear() {
  return useQuery({
    queryKey: ['admin', 'gear'],
    queryFn: fetchAdminGear,
    staleTime: 0,
    gcTime: LEAD_GC_TIME_MS,
    retry: shouldRetryAdminQuery,
  });
}

export function useAdminGearItem(id: string | undefined) {
  return useQuery({
    queryKey: ['admin', 'gear', id],
    queryFn: () => fetchAdminGearItem(id!),
    staleTime: 0,
    gcTime: LEAD_GC_TIME_MS,
    retry: shouldRetryAdminQuery,
    enabled: Boolean(id),
  });
}

export function useSaveAdminGearItem(id?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: {
      name: string;
      description: string;
      priceInr: number | null;
      imageUrl: string;
      imagePublicId: string | null;
      isAvailable: boolean;
      isActive: boolean;
    }) => (id ? updateAdminGearItem(id, body) : createAdminGearItem(body)),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'gear'] }),
        queryClient.invalidateQueries({ queryKey: ['public', 'gear'] }),
      ]);
    },
  });
}

export function useDeleteAdminGearItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteAdminGearItem(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'gear'] }),
        queryClient.invalidateQueries({ queryKey: ['public', 'gear'] }),
      ]);
    },
  });
}

export function useReorderAdminGearItems() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (ids: string[]) => reorderAdminGearItems(ids),
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'gear'] }),
        queryClient.invalidateQueries({ queryKey: ['public', 'gear'] }),
      ]);
    },
  });
}

// --- Highlights ---
export function useAdminHighlights() {
  return useQuery({
    queryKey: ['admin', 'highlights'],
    queryFn: fetchAdminHighlights,
    staleTime: 0,
    gcTime: LEAD_GC_TIME_MS,
    retry: shouldRetryAdminQuery,
  });
}

export function useAdminHighlight(id: string | undefined) {
  return useQuery({
    queryKey: ['admin', 'highlights', id],
    queryFn: () => fetchAdminHighlight(id!),
    staleTime: 0,
    gcTime: LEAD_GC_TIME_MS,
    retry: shouldRetryAdminQuery,
    enabled: Boolean(id),
  });
}

export function useSaveAdminHighlight(id?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: { title: string; text: string; isActive: boolean }) =>
      id ? updateAdminHighlight(id, body) : createAdminHighlight(body),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'highlights'] }),
        queryClient.invalidateQueries({ queryKey: ['public', 'highlights'] }),
      ]);
    },
  });
}

export function useDeleteAdminHighlight() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteAdminHighlight(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'highlights'] }),
        queryClient.invalidateQueries({ queryKey: ['public', 'highlights'] }),
      ]);
    },
  });
}

export function useReorderAdminHighlights() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (ids: string[]) => reorderAdminHighlights(ids),
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'highlights'] }),
        queryClient.invalidateQueries({ queryKey: ['public', 'highlights'] }),
      ]);
    },
  });
}

// --- Achievements ---
export function useAdminAchievements() {
  return useQuery({
    queryKey: ['admin', 'achievements'],
    queryFn: fetchAdminAchievements,
    staleTime: 0,
    gcTime: LEAD_GC_TIME_MS,
    retry: shouldRetryAdminQuery,
  });
}

export function useAdminAchievement(id: string | undefined) {
  return useQuery({
    queryKey: ['admin', 'achievements', id],
    queryFn: () => fetchAdminAchievement(id!),
    staleTime: 0,
    gcTime: LEAD_GC_TIME_MS,
    retry: shouldRetryAdminQuery,
    enabled: Boolean(id),
  });
}

export function useSaveAdminAchievement(id?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: {
      title: string;
      description: string | null;
      year: number | null;
      isActive: boolean;
    }) => (id ? updateAdminAchievement(id, body) : createAdminAchievement(body)),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'achievements'] }),
        queryClient.invalidateQueries({ queryKey: ['public', 'achievements'] }),
      ]);
    },
  });
}

export function useDeleteAdminAchievement() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteAdminAchievement(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'achievements'] }),
        queryClient.invalidateQueries({ queryKey: ['public', 'achievements'] }),
      ]);
    },
  });
}

export function useReorderAdminAchievements() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (ids: string[]) => reorderAdminAchievements(ids),
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'achievements'] }),
        queryClient.invalidateQueries({ queryKey: ['public', 'achievements'] }),
      ]);
    },
  });
}

// --- Testimonials ---
export function useAdminTestimonials() {
  return useQuery({
    queryKey: ['admin', 'testimonials'],
    queryFn: fetchAdminTestimonials,
    staleTime: 0,
    gcTime: LEAD_GC_TIME_MS,
    retry: shouldRetryAdminQuery,
  });
}

export function useAdminTestimonial(id: string | undefined) {
  return useQuery({
    queryKey: ['admin', 'testimonials', id],
    queryFn: () => fetchAdminTestimonial(id!),
    staleTime: 0,
    gcTime: LEAD_GC_TIME_MS,
    retry: shouldRetryAdminQuery,
    enabled: Boolean(id),
  });
}

export function useSaveAdminTestimonial(id?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: {
      name: string;
      detail: string | null;
      quote: string;
      isActive: boolean;
    }) => (id ? updateAdminTestimonial(id, body) : createAdminTestimonial(body)),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'testimonials'] }),
        queryClient.invalidateQueries({ queryKey: ['public', 'testimonials'] }),
      ]);
    },
  });
}

export function useDeleteAdminTestimonial() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteAdminTestimonial(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'testimonials'] }),
        queryClient.invalidateQueries({ queryKey: ['public', 'testimonials'] }),
      ]);
    },
  });
}

export function useReorderAdminTestimonials() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (ids: string[]) => reorderAdminTestimonials(ids),
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'testimonials'] }),
        queryClient.invalidateQueries({ queryKey: ['public', 'testimonials'] }),
      ]);
    },
  });
}
