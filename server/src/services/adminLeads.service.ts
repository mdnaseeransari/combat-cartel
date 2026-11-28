import { AppHttpError } from '../middleware/errorHandler';
import type { DbRetryFn } from './health.service';

export type TrialBookingStatusValue = 'NEW' | 'CONTACTED' | 'ATTENDED' | 'CANCELLED';
export type EnquiryStatusValue = 'NEW' | 'HANDLED';

export interface AdminTrialBookingRow {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  classTypeId: string | null;
  preferredDate: Date | null;
  message: string | null;
  consent: boolean;
  status: TrialBookingStatusValue;
  createdAt: Date;
  updatedAt: Date;
  classType: { id: string; name: string } | null;
}

export interface AdminEnquiryRow {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  message: string;
  consent: boolean;
  status: EnquiryStatusValue;
  createdAt: Date;
  updatedAt: Date;
}

export interface AdminLeadsDb {
  trialBooking: {
    count: (args: { where: Record<string, unknown> }) => Promise<number>;
    findMany: (args: {
      where: Record<string, unknown>;
      orderBy: { createdAt: 'desc' };
      skip: number;
      take: number;
      select: {
        id: true;
        name: true;
        phone: true;
        email: true;
        classTypeId: true;
        preferredDate: true;
        message: true;
        consent: true;
        status: true;
        createdAt: true;
        updatedAt: true;
        classType: { select: { id: true; name: true } };
      };
    }) => Promise<AdminTrialBookingRow[]>;
    findUnique: (args: {
      where: { id: string };
      select: { id: true };
    }) => Promise<{ id: string } | null>;
    update: (args: {
      where: { id: string };
      data: { status: TrialBookingStatusValue };
      select: {
        id: true;
        name: true;
        phone: true;
        email: true;
        classTypeId: true;
        preferredDate: true;
        message: true;
        consent: true;
        status: true;
        createdAt: true;
        updatedAt: true;
        classType: { select: { id: true; name: true } };
      };
    }) => Promise<AdminTrialBookingRow>;
    delete: (args: { where: { id: string } }) => Promise<{ id: string }>;
    deleteMany: (args: { where: { createdAt: { lt: Date } } }) => Promise<{ count: number }>;
  };
  enquiry: {
    count: (args: { where: Record<string, unknown> }) => Promise<number>;
    findMany: (args: {
      where: Record<string, unknown>;
      orderBy: { createdAt: 'desc' };
      skip: number;
      take: number;
      select: {
        id: true;
        name: true;
        phone: true;
        email: true;
        message: true;
        consent: true;
        status: true;
        createdAt: true;
        updatedAt: true;
      };
    }) => Promise<AdminEnquiryRow[]>;
    findUnique: (args: {
      where: { id: string };
      select: { id: true };
    }) => Promise<{ id: string } | null>;
    update: (args: {
      where: { id: string };
      data: { status: EnquiryStatusValue };
      select: {
        id: true;
        name: true;
        phone: true;
        email: true;
        message: true;
        consent: true;
        status: true;
        createdAt: true;
        updatedAt: true;
      };
    }) => Promise<AdminEnquiryRow>;
    delete: (args: { where: { id: string } }) => Promise<{ id: string }>;
    deleteMany: (args: { where: { createdAt: { lt: Date } } }) => Promise<{ count: number }>;
  };
}

export interface AdminLeadsServiceDeps {
  db: AdminLeadsDb;
  withDbRetry: DbRetryFn;
}

function buildLeadSearchWhere(
  status: string | undefined,
  search: string | undefined,
): Record<string, unknown> {
  const where: Record<string, unknown> = {};
  if (status) {
    where['status'] = status;
  }
  if (search && search.length > 0) {
    where['OR'] = [
      { name: { contains: search, mode: 'insensitive' } },
      { phone: { contains: search } },
      { email: { contains: search, mode: 'insensitive' } },
    ];
  }
  return where;
}

export function createAdminLeadsService({ db, withDbRetry }: AdminLeadsServiceDeps) {
  return {
    async listTrialBookings(params: {
      page: number;
      pageSize: number;
      status?: TrialBookingStatusValue;
      search?: string;
    }) {
      const where = buildLeadSearchWhere(params.status, params.search);
      const skip = (params.page - 1) * params.pageSize;

      const [total, items] = await withDbRetry(() =>
        Promise.all([
          db.trialBooking.count({ where }),
          db.trialBooking.findMany({
            where,
            orderBy: { createdAt: 'desc' },
            skip,
            take: params.pageSize,
            select: {
              id: true,
              name: true,
              phone: true,
              email: true,
              classTypeId: true,
              preferredDate: true,
              message: true,
              consent: true,
              status: true,
              createdAt: true,
              updatedAt: true,
              classType: { select: { id: true, name: true } },
            },
          }),
        ]),
      );

      return {
        items,
        page: params.page,
        pageSize: params.pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / params.pageSize)),
      };
    },

    async updateTrialBookingStatus(id: string, status: TrialBookingStatusValue) {
      return withDbRetry(async () => {
        const existing = await db.trialBooking.findUnique({ where: { id }, select: { id: true } });
        if (!existing) throw new AppHttpError(404, 'Record not found');
        return db.trialBooking.update({
          where: { id },
          data: { status },
          select: {
            id: true,
            name: true,
            phone: true,
            email: true,
            classTypeId: true,
            preferredDate: true,
            message: true,
            consent: true,
            status: true,
            createdAt: true,
            updatedAt: true,
            classType: { select: { id: true, name: true } },
          },
        });
      });
    },

    async deleteTrialBooking(id: string) {
      await withDbRetry(async () => {
        const existing = await db.trialBooking.findUnique({ where: { id }, select: { id: true } });
        if (!existing) throw new AppHttpError(404, 'Record not found');
        await db.trialBooking.delete({ where: { id } });
      });
    },

    async listEnquiries(params: {
      page: number;
      pageSize: number;
      status?: EnquiryStatusValue;
      search?: string;
    }) {
      const where = buildLeadSearchWhere(params.status, params.search);
      const skip = (params.page - 1) * params.pageSize;

      const [total, items] = await withDbRetry(() =>
        Promise.all([
          db.enquiry.count({ where }),
          db.enquiry.findMany({
            where,
            orderBy: { createdAt: 'desc' },
            skip,
            take: params.pageSize,
            select: {
              id: true,
              name: true,
              phone: true,
              email: true,
              message: true,
              consent: true,
              status: true,
              createdAt: true,
              updatedAt: true,
            },
          }),
        ]),
      );

      return {
        items,
        page: params.page,
        pageSize: params.pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / params.pageSize)),
      };
    },

    async updateEnquiryStatus(id: string, status: EnquiryStatusValue) {
      return withDbRetry(async () => {
        const existing = await db.enquiry.findUnique({ where: { id }, select: { id: true } });
        if (!existing) throw new AppHttpError(404, 'Record not found');
        return db.enquiry.update({
          where: { id },
          data: { status },
          select: {
            id: true,
            name: true,
            phone: true,
            email: true,
            message: true,
            consent: true,
            status: true,
            createdAt: true,
            updatedAt: true,
          },
        });
      });
    },

    async deleteEnquiry(id: string) {
      await withDbRetry(async () => {
        const existing = await db.enquiry.findUnique({ where: { id }, select: { id: true } });
        if (!existing) throw new AppHttpError(404, 'Record not found');
        await db.enquiry.delete({ where: { id } });
      });
    },

    async purgeOldLeads(params: {
      type: 'trial-bookings' | 'enquiries';
      olderThanDays: number;
    }): Promise<{ deletedCount: number }> {
      const cutoff = new Date(Date.now() - params.olderThanDays * 86_400_000);
      const result = await withDbRetry(() => {
        if (params.type === 'trial-bookings') {
          return db.trialBooking.deleteMany({ where: { createdAt: { lt: cutoff } } });
        }
        return db.enquiry.deleteMany({ where: { createdAt: { lt: cutoff } } });
      });
      return { deletedCount: result.count };
    },
  };
}
