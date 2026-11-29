import { ArrowRight, CalendarClock, MessageCircle, MessageSquare, PhoneCall } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ErrorState } from '../../components/ui/ErrorState';
import { Skeleton } from '../../components/ui/Skeleton';
import { useAdminEnquiries, useAdminTrialBookings } from '../../hooks/useAdminApi';
import {
  buildLeadWhatsAppLink,
  formatIstDateOnly,
  formatIstDateTime,
  truncateText,
} from '../../lib/adminSchemas';
import { clientEnv } from '../../lib/env';
import { telLink } from '../../lib/links';

interface AdminDashboardPageProps {
  adminEmail: string;
}

export function AdminDashboardPage({ adminEmail }: AdminDashboardPageProps) {
  const adminBase = `/${clientEnv.adminPath}`;
  const trialsQuery = useAdminTrialBookings({ page: 1, pageSize: 5, status: 'NEW' });
  const enquiriesQuery = useAdminEnquiries({ page: 1, pageSize: 5, status: 'NEW' });

  const newTrialsCount = trialsQuery.data?.total ?? 0;
  const newEnquiriesCount = enquiriesQuery.data?.total ?? 0;
  const latestTrials = trialsQuery.data?.items ?? [];
  const latestEnquiries = enquiriesQuery.data?.items ?? [];

  return (
    <AdminLayout adminEmail={adminEmail} pageTitle="Dashboard — Admin">
      <div className="space-y-8">
        <div>
          <h1 className="font-display text-4xl tracking-wide uppercase text-text">
            Academy Overview
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            New trial bookings and member enquiries waiting for follow-up.
          </p>
        </div>

        {/* Summary counts */}
        <div className="grid gap-4 sm:grid-cols-2">
          <Card className="flex items-center justify-between gap-4 border-primary/40">
            <div className="space-y-1">
              <p className="text-xs font-semibold tracking-wider uppercase text-text-muted">
                New Trial Bookings
              </p>
              {trialsQuery.isLoading ? (
                <Skeleton className="h-10 w-16" label="Loading new bookings count" />
              ) : (
                <p className="font-display text-5xl tracking-wide text-accent">{newTrialsCount}</p>
              )}
              <Link
                to={`${adminBase}/trial-bookings`}
                className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-primary underline hover:text-text"
              >
                <span>Open Trial Bookings</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <CalendarClock className="h-10 w-10 shrink-0 text-primary" aria-hidden="true" />
          </Card>

          <Card className="flex items-center justify-between gap-4 border-primary/40">
            <div className="space-y-1">
              <p className="text-xs font-semibold tracking-wider uppercase text-text-muted">
                New Enquiries
              </p>
              {enquiriesQuery.isLoading ? (
                <Skeleton className="h-10 w-16" label="Loading new enquiries count" />
              ) : (
                <p className="font-display text-5xl tracking-wide text-accent">
                  {newEnquiriesCount}
                </p>
              )}
              <Link
                to={`${adminBase}/enquiries`}
                className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-primary underline hover:text-text"
              >
                <span>Open Enquiries</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <MessageSquare className="h-10 w-10 shrink-0 text-primary" aria-hidden="true" />
          </Card>
        </div>

        {/* 5 latest NEW trial bookings */}
        <section aria-labelledby="latest-trials-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2
              id="latest-trials-heading"
              className="font-display text-3xl tracking-wide uppercase text-text"
            >
              Latest New Trial Bookings
            </h2>
            <Button to={`${adminBase}/trial-bookings`} variant="secondary" className="min-h-[44px]">
              View All Trials
            </Button>
          </div>

          {trialsQuery.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-24 w-full" label="Loading trial booking" />
              <Skeleton className="h-24 w-full" label="Loading trial booking" />
            </div>
          ) : trialsQuery.isError ? (
            <ErrorState
              message="Could not load new trial bookings right now."
              onRetry={() => void trialsQuery.refetch()}
            />
          ) : latestTrials.length === 0 ? (
            <Card>
              <p className="text-sm text-text-muted">No new trial bookings right now.</p>
            </Card>
          ) : (
            <div className="space-y-3">
              {latestTrials.map((item) => {
                const callHref = telLink(item.phone);
                const waHref = buildLeadWhatsAppLink(item.phone, item.name);
                return (
                  <Card
                    key={item.id}
                    className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <Link
                        to={`${adminBase}/trial-bookings`}
                        className="text-base font-semibold text-text underline decoration-primary/50 hover:text-primary"
                      >
                        {item.name}
                      </Link>
                      <p className="text-sm text-text-muted">
                        {item.phone}
                        {item.classType ? ` • ${item.classType.name}` : ''}
                        {item.preferredDate
                          ? ` • Preferred: ${formatIstDateOnly(item.preferredDate)}`
                          : ''}
                      </p>
                      <p className="text-xs text-text-muted">
                        Received {formatIstDateTime(item.createdAt)}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {callHref ? (
                        <Button href={callHref} variant="secondary" className="min-h-[44px]">
                          <PhoneCall className="h-4 w-4" aria-hidden="true" />
                          Call
                        </Button>
                      ) : null}
                      {waHref ? (
                        <Button href={waHref} external className="min-h-[44px]">
                          <MessageCircle className="h-4 w-4" aria-hidden="true" />
                          WhatsApp
                        </Button>
                      ) : null}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </section>

        {/* 5 latest NEW enquiries */}
        <section aria-labelledby="latest-enquiries-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2
              id="latest-enquiries-heading"
              className="font-display text-3xl tracking-wide uppercase text-text"
            >
              Latest New Enquiries
            </h2>
            <Button to={`${adminBase}/enquiries`} variant="secondary" className="min-h-[44px]">
              View All Enquiries
            </Button>
          </div>

          {enquiriesQuery.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-24 w-full" label="Loading enquiry" />
              <Skeleton className="h-24 w-full" label="Loading enquiry" />
            </div>
          ) : enquiriesQuery.isError ? (
            <ErrorState
              message="Could not load new enquiries right now."
              onRetry={() => void enquiriesQuery.refetch()}
            />
          ) : latestEnquiries.length === 0 ? (
            <Card>
              <p className="text-sm text-text-muted">No new enquiries right now.</p>
            </Card>
          ) : (
            <div className="space-y-3">
              {latestEnquiries.map((item) => {
                const callHref = telLink(item.phone);
                const waHref = buildLeadWhatsAppLink(item.phone, item.name);
                const preview = truncateText(item.message, 90);
                return (
                  <Card
                    key={item.id}
                    className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <Link
                        to={`${adminBase}/enquiries`}
                        className="text-base font-semibold text-text underline decoration-primary/50 hover:text-primary"
                      >
                        {item.name}
                      </Link>
                      <p className="text-sm text-text-muted">{item.phone}</p>
                      <p className="text-sm text-text-muted">{preview.text}</p>
                      <p className="text-xs text-text-muted">
                        Received {formatIstDateTime(item.createdAt)}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {callHref ? (
                        <Button href={callHref} variant="secondary" className="min-h-[44px]">
                          <PhoneCall className="h-4 w-4" aria-hidden="true" />
                          Call
                        </Button>
                      ) : null}
                      {waHref ? (
                        <Button href={waHref} external className="min-h-[44px]">
                          <MessageCircle className="h-4 w-4" aria-hidden="true" />
                          WhatsApp
                        </Button>
                      ) : null}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </AdminLayout>
  );
}
