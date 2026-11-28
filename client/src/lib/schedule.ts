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
