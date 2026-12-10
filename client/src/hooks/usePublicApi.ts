import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  fetchPublicAchievements,
  fetchPublicClasses,
  fetchPublicGallery,
  fetchPublicGear,
  fetchPublicHighlights,
  fetchPublicPricing,
  fetchPublicSchedule,
  fetchPublicSettings,
  fetchPublicTestimonials,
  fetchPublicTrainers,
} from '../lib/api';

const PUBLIC_QUERY_OPTIONS = {
  staleTime: 60 * 1000,
  retry: 2,
  retryDelay: (attemptIndex: number) => Math.min(1000 * 2 ** attemptIndex, 5000),
} as const;

export function useDelayedLoading(isLoading: boolean, delayMs = 4000): boolean {
  const [isDelayed, setIsDelayed] = useState(false);

  useEffect(() => {
    if (!isLoading) {
      return undefined;
    }

    const timer = window.setTimeout(() => {
      setIsDelayed(true);
    }, delayMs);

    return () => {
      window.clearTimeout(timer);
      setIsDelayed(false);
    };
  }, [isLoading, delayMs]);

  return isLoading && isDelayed;
}

export function useSiteSettings() {
  return useQuery({
    queryKey: ['public', 'settings'],
    queryFn: fetchPublicSettings,
    ...PUBLIC_QUERY_OPTIONS,
  });
}

export function useHighlights() {
  return useQuery({
    queryKey: ['public', 'highlights'],
    queryFn: fetchPublicHighlights,
    ...PUBLIC_QUERY_OPTIONS,
  });
}

export function useAchievements() {
  return useQuery({
    queryKey: ['public', 'achievements'],
    queryFn: fetchPublicAchievements,
    ...PUBLIC_QUERY_OPTIONS,
  });
}

export function useTestimonials() {
  return useQuery({
    queryKey: ['public', 'testimonials'],
    queryFn: fetchPublicTestimonials,
    ...PUBLIC_QUERY_OPTIONS,
  });
}

export function useClasses() {
  return useQuery({
    queryKey: ['public', 'classes'],
    queryFn: fetchPublicClasses,
    ...PUBLIC_QUERY_OPTIONS,
  });
}

export function useTrainers() {
  return useQuery({
    queryKey: ['public', 'trainers'],
    queryFn: fetchPublicTrainers,
    ...PUBLIC_QUERY_OPTIONS,
  });
}

export function useSchedule() {
  return useQuery({
    queryKey: ['public', 'schedule'],
    queryFn: fetchPublicSchedule,
    ...PUBLIC_QUERY_OPTIONS,
  });
}

export function usePricing() {
  return useQuery({
    queryKey: ['public', 'pricing'],
    queryFn: fetchPublicPricing,
    ...PUBLIC_QUERY_OPTIONS,
  });
}

export function useGallery() {
  return useQuery({
    queryKey: ['public', 'gallery'],
    queryFn: fetchPublicGallery,
    ...PUBLIC_QUERY_OPTIONS,
  });
}

export function useGear() {
  return useQuery({
    queryKey: ['public', 'gear'],
    queryFn: fetchPublicGear,
    ...PUBLIC_QUERY_OPTIONS,
  });
}
