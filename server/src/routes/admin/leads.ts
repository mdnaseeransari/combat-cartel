import { Router } from 'express';
import { z } from 'zod';
import { cleanSingleLineText, idParamSchema, logAdminWrite } from '../../lib/adminSchemas';
import {
  ADMIN_PAGE_DEFAULT,
  ADMIN_PAGE_SIZE_DEFAULT,
  ADMIN_PAGE_SIZE_MAX,
  ADMIN_SEARCH_MAX_LENGTH,
  LEAD_PURGE_MAX_DAYS,
  LEAD_PURGE_MIN_DAYS,
} from '../../lib/limits';
import type { AppLogger } from '../../lib/logger';
import { createAdminWriteRateLimiter } from '../../middleware/rateLimiter';
import { validateBody, validateParams, validateQuery } from '../../middleware/validate';
import {
  createAdminLeadsService,
  type AdminLeadsDb,
  type EnquiryStatusValue,
  type TrialBookingStatusValue,
} from '../../services/adminLeads.service';
import type { DbRetryFn } from '../../services/health.service';

export interface AdminLeadsRouterDeps {
  db: AdminLeadsDb;
  withDbRetry: DbRetryFn;
  logger: AppLogger;
}

const searchQuerySchema = z
  .string()
  .max(ADMIN_SEARCH_MAX_LENGTH * 2, 'Search text is too long')
  .transform((value) => cleanSingleLineText(value))
  .refine(
    (value) => value.length <= ADMIN_SEARCH_MAX_LENGTH,
    `Search text must be at most ${ADMIN_SEARCH_MAX_LENGTH} characters`,
  )
  .optional();

const baseLeadQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).max(10_000).default(ADMIN_PAGE_DEFAULT),
    pageSize: z.coerce
      .number()
      .int()
      .min(1)
      .max(ADMIN_PAGE_SIZE_MAX)
      .default(ADMIN_PAGE_SIZE_DEFAULT),
    search: searchQuerySchema,
  })
  .strict();

const trialBookingQuerySchema = baseLeadQuerySchema
  .extend({
    status: z.enum(['NEW', 'CONTACTED', 'ATTENDED', 'CANCELLED']).optional(),
  })
  .strict();

const enquiryQuerySchema = baseLeadQuerySchema
  .extend({
    status: z.enum(['NEW', 'HANDLED']).optional(),
  })
  .strict();

const trialStatusBodySchema = z
  .object({
    status: z.enum(['NEW', 'CONTACTED', 'ATTENDED', 'CANCELLED']),
  })
  .strict();

const enquiryStatusBodySchema = z
  .object({
    status: z.enum(['NEW', 'HANDLED']),
  })
  .strict();

const purgeBodySchema = z
  .object({
    type: z.enum(['trial-bookings', 'enquiries']),
    olderThanDays: z.number().int().min(LEAD_PURGE_MIN_DAYS).max(LEAD_PURGE_MAX_DAYS),
    confirm: z.literal(true, { message: 'Confirmation is required' }),
  })
  .strict();

export function createAdminLeadsRouter(deps: AdminLeadsRouterDeps): Router {
  const router = Router();
  const writeLimiter = createAdminWriteRateLimiter();
  const service = createAdminLeadsService({
    db: deps.db,
    withDbRetry: deps.withDbRetry,
  });

  router.get('/trial-bookings', validateQuery(trialBookingQuerySchema), async (_req, res) => {
    const query = res.locals['validatedQuery'] as {
      page: number;
      pageSize: number;
      status?: TrialBookingStatusValue;
      search?: string;
    };
    const result = await service.listTrialBookings(query);
    res.status(200).json(result);
  });

  router.patch(
    '/trial-bookings/:id',
    writeLimiter,
    validateParams(idParamSchema),
    validateBody(trialStatusBodySchema),
    async (req, res) => {
      const { id } = req.params as z.infer<typeof idParamSchema>;
      const body = req.body as z.infer<typeof trialStatusBodySchema>;
      const item = await service.updateTrialBookingStatus(id, body.status);
      logAdminWrite(deps.logger, {
        resource: 'trialBooking',
        action: 'update',
        recordId: id,
        reqId: req.id,
      });
      res.status(200).json({ item });
    },
  );

  router.delete(
    '/trial-bookings/:id',
    writeLimiter,
    validateParams(idParamSchema),
    async (req, res) => {
      const { id } = req.params as z.infer<typeof idParamSchema>;
      await service.deleteTrialBooking(id);
      logAdminWrite(deps.logger, {
        resource: 'trialBooking',
        action: 'delete',
        recordId: id,
        reqId: req.id,
      });
      res.status(200).json({ ok: true });
    },
  );

  router.get('/enquiries', validateQuery(enquiryQuerySchema), async (_req, res) => {
    const query = res.locals['validatedQuery'] as {
      page: number;
      pageSize: number;
      status?: EnquiryStatusValue;
      search?: string;
    };
    const result = await service.listEnquiries(query);
    res.status(200).json(result);
  });

  router.patch(
    '/enquiries/:id',
    writeLimiter,
    validateParams(idParamSchema),
    validateBody(enquiryStatusBodySchema),
    async (req, res) => {
      const { id } = req.params as z.infer<typeof idParamSchema>;
      const body = req.body as z.infer<typeof enquiryStatusBodySchema>;
      const item = await service.updateEnquiryStatus(id, body.status);
      logAdminWrite(deps.logger, {
        resource: 'enquiry',
        action: 'update',
        recordId: id,
        reqId: req.id,
      });
      res.status(200).json({ item });
    },
  );

  router.delete(
    '/enquiries/:id',
    writeLimiter,
    validateParams(idParamSchema),
    async (req, res) => {
      const { id } = req.params as z.infer<typeof idParamSchema>;
      await service.deleteEnquiry(id);
      logAdminWrite(deps.logger, {
        resource: 'enquiry',
        action: 'delete',
        recordId: id,
        reqId: req.id,
      });
      res.status(200).json({ ok: true });
    },
  );

  router.post(
    '/leads/purge',
    writeLimiter,
    validateBody(purgeBodySchema),
    async (req, res) => {
      const body = req.body as z.infer<typeof purgeBodySchema>;
      const result = await service.purgeOldLeads({
        type: body.type,
        olderThanDays: body.olderThanDays,
      });
      logAdminWrite(deps.logger, {
        resource: body.type,
        action: 'purge',
        reqId: req.id,
      });
      res.status(200).json(result);
    },
  );

  return router;
}
