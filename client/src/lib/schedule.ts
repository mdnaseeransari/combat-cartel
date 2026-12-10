import type { PublicScheduleDay } from './schemas';

const TIME_24H_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function formatTime12h(hhmm: string): string {
  const match = TIME_24H_REGEX.exec(hhmm.trim());
  if (!match) {
    return hhmm;
  }

  const hours = Number(match[1]);
  const minutes = match[2] ?? '00';
  const period = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;

  return `${hour12}:${minutes} ${period}`;
}

const WEEKDAY_MAP: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

export function getKolkataDayOfWeek(now: Date = new Date()): number {
  const shortDay = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
  }).format(now);

  return WEEKDAY_MAP[shortDay] ?? 0;
}

export function isTodayInKolkata(dayOfWeek: number, now: Date = new Date()): boolean {
  return dayOfWeek === getKolkataDayOfWeek(now);
}

export type ScheduleShift = 'Morning' | 'Afternoon' | 'Evening';

export const SCHEDULE_SHIFT_ORDER: readonly ScheduleShift[] = [
  'Morning',
  'Afternoon',
  'Evening',
] as const;

export function parseHhmmMinutes(hhmm: string): number | null {
  const match = TIME_24H_REGEX.exec(hhmm.trim());
  if (!match) {
    return null;
  }
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours * 60 + minutes;
}

export function formatDuration(startTime: string, endTime: string): string | null {
  const startMinutes = parseHhmmMinutes(startTime);
  const endMinutes = parseHhmmMinutes(endTime);
  if (startMinutes === null || endMinutes === null || endMinutes <= startMinutes) {
    return null;
  }

  const diff = endMinutes - startMinutes;
  if (diff < 60) {
    return `${diff} min`;
  }
  if (diff === 60) {
    return '1 hr';
  }
  if (diff % 60 === 0) {
    return `${diff / 60} hrs`;
  }
  if (diff < 120) {
    return `${diff} min`;
  }
  const hrs = Math.floor(diff / 60);
  const mins = diff % 60;
  return `${hrs} hr ${mins} min`;
}

export function getShiftForStartTime(startTime: string): ScheduleShift | null {
  const startMinutes = parseHhmmMinutes(startTime);
  if (startMinutes === null) {
    return null;
  }
  if (startMinutes < 12 * 60) {
    return 'Morning';
  }
  if (startMinutes < 17 * 60) {
    return 'Afternoon';
  }
  return 'Evening';
}

export function groupSlotsByShift<T extends { startTime: string }>(
  slots: readonly T[],
): Array<{ shift: ScheduleShift; slots: T[] }> {
  const buckets: Record<ScheduleShift, T[]> = {
    Morning: [],
    Afternoon: [],
    Evening: [],
  };

  for (const slot of slots) {
    const shift = getShiftForStartTime(slot.startTime);
    if (shift) {
      buckets[shift].push(slot);
    }
  }

  return SCHEDULE_SHIFT_ORDER.filter((shift) => buckets[shift].length > 0).map((shift) => ({
    shift,
    slots: buckets[shift],
  }));
}

export function filterScheduleByClass(
  days: readonly PublicScheduleDay[],
  selectedClassId: string | null,
): PublicScheduleDay[] {
  if (!selectedClassId) {
    return days.filter((day) => day.slots.length > 0);
  }

  return days
    .map((day) => ({
      ...day,
      slots: day.slots.filter((slot) => slot.classType.id === selectedClassId),
    }))
    .filter((day) => day.slots.length > 0);
}
