import { z } from 'zod';

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

export const openingHourEntrySchema = z
  .object({
    day: z.enum(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']),
    open: z.string().trim().regex(timeRegex, 'Use HH:mm 24-hour format'),
    close: z.string().trim().regex(timeRegex, 'Use HH:mm 24-hour format'),
    isClosed: z.boolean(),
  })
  .strict();

export const openingHoursSchema = z.array(openingHourEntrySchema).min(1).max(7);

export const statEntrySchema = z
  .object({
    label: z.string().trim().min(1).max(60),
    value: z.union([z.string().trim().min(1).max(20), z.number().finite()]),
    suffix: z.string().trim().max(16).optional(),
  })
  .strict();

export const statsSchema = z.array(statEntrySchema).max(6);

export type OpeningHourEntry = z.infer<typeof openingHourEntrySchema>;
export type OpeningHours = z.infer<typeof openingHoursSchema>;
export type StatEntry = z.infer<typeof statEntrySchema>;
export type StatsList = z.infer<typeof statsSchema>;
