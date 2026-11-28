import { z } from 'zod';
import type { AppLogger } from './logger';

// eslint-disable-next-line no-control-regex
const CONTROL_CHARS_REGEX = /[\u0000-\u0009\u000B\u000C\u000E-\u001F\u007F]/g;

export function cleanPlainText(value: string): string {
  return value.replace(/\r\n?/g, '\n').replace(CONTROL_CHARS_REGEX, '').trim();
}

export function cleanSingleLineText(value: string): string {
  return cleanPlainText(value).replace(/\s+/g, ' ');
}

export function plainTextSchema(options: {
  min?: number;
  max: number;
  singleLine?: boolean;
  label?: string;
}) {
  const label = options.label ?? 'Field';
  return z
    .string({ message: `${label} is required` })
    .max(options.max * 2, `${label} is too long`)
    .transform((value) => (options.singleLine ? cleanSingleLineText(value) : cleanPlainText(value)))
    .refine(
      (value) => (options.min === undefined ? true : value.length >= options.min),
      `${label} must be at least ${options.min ?? 1} characters`,
    )
    .refine(
      (value) => value.length <= options.max,
      `${label} must be at most ${options.max} characters`,
    );
}

export function optionalPlainTextSchema(options: {
  max: number;
  singleLine?: boolean;
  label?: string;
}) {
  const label = options.label ?? 'Field';
  return z
    .union([z.string(), z.null()])
    .optional()
    .transform((value, ctx) => {
      if (value === undefined || value === null) {
        return null;
      }
      if (value.length > options.max * 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${label} is too long`,
        });
        return z.NEVER;
      }
      const cleaned = options.singleLine ? cleanSingleLineText(value) : cleanPlainText(value);
      if (cleaned.length === 0) {
        return null;
      }
      if (cleaned.length > options.max) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${label} must be at most ${options.max} characters`,
        });
        return z.NEVER;
      }
      return cleaned;
    });
}

const CUID_REGEX = /^c[a-z0-9]{20,32}$/;

export const cuidSchema = z
  .string({ message: 'Valid ID is required' })
  .trim()
  .regex(CUID_REGEX, 'Invalid ID format');

export const idParamSchema = z
  .object({
    id: cuidSchema,
  })
  .strict();

export const reorderBodySchema = z
  .object({
    ids: z
      .array(cuidSchema)
      .min(1, 'At least one ID is required')
      .max(200, 'Too many IDs')
      .refine((ids) => new Set(ids).size === ids.length, 'Duplicate IDs are not allowed'),
  })
  .strict();

export const hhmmTimeSchema = z
  .string({ message: 'Time is required' })
  .trim()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Time must be in HH:mm 24-hour format');

export function logAdminWrite(
  logger: AppLogger,
  params: {
    resource: string;
    action: 'create' | 'update' | 'delete' | 'reorder' | 'purge' | 'upload';
    recordId?: string;
    reqId: unknown;
  },
): void {
  logger.info(
    {
      event: 'admin_write',
      resource: params.resource,
      action: params.action,
      recordId: params.recordId,
      reqId: params.reqId,
    },
    'admin_write',
  );
}
