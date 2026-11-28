import {
  DAILY_PHONE_SUBMISSION_LIMIT,
  ROLLING_CAP_WINDOW_MS,
} from '../lib/limits';
import { logger } from '../lib/logger';
import type { TurnstileVerifier } from '../lib/turnstile';
import { AppHttpError } from '../middleware/errorHandler';
import type { DbRetryFn } from './health.service';

export interface TrialBookingInput {
  name: string;
  phone: string;
  email?: string;
  classTypeId?: string;
  preferredDate?: Date;
  message?: string;
  consent: true;
  turnstileToken: string;
  website: string;
}

export interface EnquiryInput {
  name: string;
  phone: string;
  email?: string;
  message: string;
  consent: true;
  turnstileToken: string;
  website: string;
}

export interface PublicSubmissionTx {
  classType: {
    findFirst: (args: {
      where: { id: string; isActive: true };
      select: { id: true };
    }) => Promise<{ id: string } | null>;
  };
  trialBooking: {
    count: (args: { where: { phone: string; createdAt: { gte: Date } } }) => Promise<number>;
    create: (args: {
      data: {
        name: string;
        phone: string;
        email: string | null;
        classTypeId: string | null;
        preferredDate: Date | null;
        message: string | null;
        consent: true;
      };
      select: { id: true };
    }) => Promise<{ id: string }>;
  };
  enquiry: {
    count: (args: { where: { phone: string; createdAt: { gte: Date } } }) => Promise<number>;
    create: (args: {
      data: {
        name: string;
        phone: string;
        email: string | null;
        message: string;
        consent: true;
      };
      select: { id: true };
    }) => Promise<{ id: string }>;
  };
}

export interface PublicSubmissionsDb {
  $transaction: <T>(fn: (tx: PublicSubmissionTx) => Promise<T>) => Promise<T>;
}

export interface PublicSubmissionsServiceDeps {
  db: PublicSubmissionsDb;
  withDbRetry: DbRetryFn;
  turnstileVerifier: TurnstileVerifier;
}

export interface SubmissionResult {
  ok: true;
  message: string;
}

const TRIAL_SUCCESS_MESSAGE =
  'Thank you. Your trial booking request has been received and our team will contact you shortly.';
const ENQUIRY_SUCCESS_MESSAGE =
  'Thank you. Your enquiry has been received and our team will get back to you shortly.';

export function createPublicSubmissionsService({
  db,
  withDbRetry,
  turnstileVerifier,
}: PublicSubmissionsServiceDeps) {
  return {
    async submitTrialBooking(
      input: TrialBookingInput,
      meta: { remoteIp?: string; reqId?: unknown },
    ): Promise<SubmissionResult> {
      if (input.website.trim().length > 0) {
        logger.info({ reqId: meta.reqId, form: 'trial-booking' }, 'honeypot triggered');
        return { ok: true, message: TRIAL_SUCCESS_MESSAGE };
      }

      const turnstileOk = await turnstileVerifier({
        token: input.turnstileToken,
        remoteIp: meta.remoteIp,
      });
      if (!turnstileOk) {
        throw new AppHttpError(400, 'Verification failed. Please try again.');
      }

      const windowStart = new Date(Date.now() - ROLLING_CAP_WINDOW_MS);

      await withDbRetry(() =>
        db.$transaction(async (tx) => {
          if (input.classTypeId) {
            const activeClass = await tx.classType.findFirst({
              where: { id: input.classTypeId, isActive: true },
              select: { id: true },
            });
            if (!activeClass) {
              throw new AppHttpError(400, 'Selected class is not available.');
            }
          }

          const recentCount = await tx.trialBooking.count({
            where: {
              phone: input.phone,
              createdAt: { gte: windowStart },
            },
          });
          if (recentCount >= DAILY_PHONE_SUBMISSION_LIMIT) {
            throw new AppHttpError(
              429,
              'Daily booking request limit reached for this phone number. Please try again tomorrow.',
            );
          }

          await tx.trialBooking.create({
            data: {
              name: input.name,
              phone: input.phone,
              email: input.email ?? null,
              classTypeId: input.classTypeId ?? null,
              preferredDate: input.preferredDate ?? null,
              message: input.message ?? null,
              consent: true,
            },
            select: { id: true },
          });
        }),
      );

      return { ok: true, message: TRIAL_SUCCESS_MESSAGE };
    },

    async submitEnquiry(
      input: EnquiryInput,
      meta: { remoteIp?: string; reqId?: unknown },
    ): Promise<SubmissionResult> {
      if (input.website.trim().length > 0) {
        logger.info({ reqId: meta.reqId, form: 'enquiry' }, 'honeypot triggered');
        return { ok: true, message: ENQUIRY_SUCCESS_MESSAGE };
      }

      const turnstileOk = await turnstileVerifier({
        token: input.turnstileToken,
        remoteIp: meta.remoteIp,
      });
      if (!turnstileOk) {
        throw new AppHttpError(400, 'Verification failed. Please try again.');
      }

      const windowStart = new Date(Date.now() - ROLLING_CAP_WINDOW_MS);

      await withDbRetry(() =>
        db.$transaction(async (tx) => {
          const recentCount = await tx.enquiry.count({
            where: {
              phone: input.phone,
              createdAt: { gte: windowStart },
            },
          });
          if (recentCount >= DAILY_PHONE_SUBMISSION_LIMIT) {
            throw new AppHttpError(
              429,
              'Daily enquiry limit reached for this phone number. Please try again tomorrow.',
            );
          }

          await tx.enquiry.create({
            data: {
              name: input.name,
              phone: input.phone,
              email: input.email ?? null,
              message: input.message,
              consent: true,
            },
            select: { id: true },
          });
        }),
      );

      return { ok: true, message: ENQUIRY_SUCCESS_MESSAGE };
    },
  };
}
