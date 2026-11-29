import { MessageCircle, PhoneCall, Search, Trash2 } from 'lucide-react';
import { useId, useState } from 'react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { LeadPurgeSection } from '../../components/admin/LeadPurgeSection';
import { MessageDetailDialog } from '../../components/admin/MessageDetailDialog';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ErrorState } from '../../components/ui/ErrorState';
import { Skeleton } from '../../components/ui/Skeleton';
import {
  useAdminEnquiries,
  useDeleteEnquiry,
  useUpdateEnquiryStatus,
} from '../../hooks/useAdminApi';
import { useToast } from '../../hooks/useToast';
import {
  ADMIN_LIMITS,
  buildLeadWhatsAppLink,
  ENQUIRY_STATUSES,
  formatIstDateTime,
  truncateText,
  type AdminEnquiryItem,
  type EnquiryStatus,
} from '../../lib/adminSchemas';
import { ApiError } from '../../lib/api';
import { mailtoLink, telLink } from '../../lib/links';

interface AdminEnquiriesPageProps {
  adminEmail: string;
}

const PAGE_SIZE = 20;

export function AdminEnquiriesPage({ adminEmail }: AdminEnquiriesPageProps) {
  const filterId = useId();
  const { showToast } = useToast();

  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');

  const [pendingUpdateId, setPendingUpdateId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminEnquiryItem | null>(null);
  const [messageModalItem, setMessageModalItem] = useState<AdminEnquiryItem | null>(null);

  const listQuery = useAdminEnquiries({
    page,
    pageSize: PAGE_SIZE,
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(appliedSearch ? { search: appliedSearch } : {}),
  });

  const updateStatusMutation = useUpdateEnquiryStatus();
  const deleteMutation = useDeleteEnquiry();

  const items = listQuery.data?.items ?? [];
  const total = listQuery.data?.total ?? 0;
  const totalPages = listQuery.data?.totalPages ?? 1;

  const handleSearchSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setPage(1);
    setAppliedSearch(searchInput.trim().slice(0, ADMIN_LIMITS.SEARCH_MAX_LENGTH));
  };

  const handleClearFilters = () => {
    setSearchInput('');
    setAppliedSearch('');
    setStatusFilter('');
    setPage(1);
  };

  const handleStatusChange = async (id: string, nextStatus: EnquiryStatus) => {
    setPendingUpdateId(id);
    try {
      await updateStatusMutation.mutateAsync({ id, status: nextStatus });
      showToast('success', `Enquiry status updated to ${nextStatus}.`);
    } catch (error) {
      const msg = error instanceof ApiError ? error.message : 'Unable to update enquiry status.';
      showToast('error', msg);
    } finally {
      setPendingUpdateId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) {
      return;
    }
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      setDeleteTarget(null);
      showToast('success', 'Enquiry deleted.');
    } catch (error) {
      setDeleteTarget(null);
      const msg = error instanceof ApiError ? error.message : 'Unable to delete enquiry.';
      showToast('error', msg);
    }
  };

  return (
    <AdminLayout adminEmail={adminEmail} pageTitle="Enquiries — Admin">
      <div className="space-y-8">
        <div>
          <h1 className="font-display text-4xl tracking-wide uppercase text-text">Enquiries</h1>
          <p className="mt-1 text-sm text-text-muted">
            Read contact enquiries, update handling status, and follow up directly.
          </p>
        </div>

        {/* Search & status filter bar */}
        <Card className="p-4 sm:p-5">
          <form
            onSubmit={handleSearchSubmit}
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
          >
            <div className="flex-1 space-y-1.5">
              <label htmlFor={`${filterId}-search`} className="block text-xs font-medium text-text">
                Search by name, phone, or email
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-muted"
                  aria-hidden="true"
                />
                <input
                  id={`${filterId}-search`}
                  type="search"
                  maxLength={ADMIN_LIMITS.SEARCH_MAX_LENGTH}
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Search enquiries..."
                  className="min-h-[44px] w-full rounded-md border border-border bg-bg py-2 pr-3 pl-9 text-sm text-text placeholder:text-text-muted/70 focus:border-primary focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5 sm:w-48">
              <label htmlFor={`${filterId}-status`} className="block text-xs font-medium text-text">
                Status
              </label>
              <select
                id={`${filterId}-status`}
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value);
                  setPage(1);
                }}
                className="min-h-[44px] w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-text focus:border-primary focus:outline-none"
              >
                <option value="">All statuses</option>
                {ENQUIRY_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-2">
              <Button type="submit" className="min-h-[44px]">
                Search
              </Button>
              {appliedSearch || statusFilter ? (
                <Button variant="secondary" onClick={handleClearFilters} className="min-h-[44px]">
                  Clear
                </Button>
              ) : null}
            </div>
          </form>
        </Card>

        {listQuery.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-24 w-full" label="Loading enquiries" />
            <Skeleton className="h-24 w-full" label="Loading enquiries" />
            <Skeleton className="h-24 w-full" label="Loading enquiries" />
          </div>
        ) : listQuery.isError ? (
          <ErrorState
            message="Could not load enquiries right now."
            onRetry={() => void listQuery.refetch()}
          />
        ) : items.length === 0 ? (
          <Card>
            <p className="text-sm text-text-muted">No enquiries match the current filter.</p>
          </Card>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto rounded-xl border border-border bg-surface shadow-lg lg:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b border-border bg-surface-elevated text-xs uppercase tracking-wider text-text-muted">
                  <tr>
                    <th scope="col" className="px-4 py-3">
                      Lead
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Contact
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Message
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Received
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Status
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {items.map((item) => {
                    const callHref = telLink(item.phone);
                    const waHref = buildLeadWhatsAppLink(item.phone, item.name);
                    const emailHref = mailtoLink(item.email);
                    const preview = truncateText(item.message, 60);

                    return (
                      <tr key={item.id} className="align-top hover:bg-surface-elevated/40">
                        <td className="px-4 py-3 font-medium text-text">{item.name}</td>
                        <td className="px-4 py-3 space-y-1 text-xs">
                          <p className="text-text">{item.phone}</p>
                          {emailHref && item.email ? (
                            <a
                              href={emailHref}
                              className="block text-primary underline hover:text-text"
                            >
                              {item.email}
                            </a>
                          ) : (
                            <p className="text-text-muted">—</p>
                          )}
                        </td>
                        <td className="px-4 py-3 max-w-sm text-xs text-text-muted">
                          <div className="space-y-1">
                            <p>{preview.text}</p>
                            {preview.isTruncated ? (
                              <button
                                type="button"
                                onClick={() => setMessageModalItem(item)}
                                className="font-medium text-primary underline hover:text-text cursor-pointer"
                              >
                                Read full
                              </button>
                            ) : null}
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-xs text-text-muted">
                          {formatIstDateTime(item.createdAt)}
                        </td>
                        <td className="px-4 py-3">
                          <select
                            aria-label={`Status for ${item.name}`}
                            value={item.status}
                            disabled={pendingUpdateId === item.id}
                            onChange={(event) =>
                              void handleStatusChange(item.id, event.target.value as EnquiryStatus)
                            }
                            className="min-h-[44px] rounded-md border border-border bg-bg px-2.5 py-1.5 text-xs font-medium text-text focus:border-primary focus:outline-none disabled:opacity-50"
                          >
                            {ENQUIRY_STATUSES.map((status) => (
                              <option key={status} value={status}>
                                {status}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-2">
                            {callHref ? (
                              <Button
                                href={callHref}
                                variant="secondary"
                                className="min-h-[44px] px-3 py-1.5 text-xs"
                              >
                                <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                                Call
                              </Button>
                            ) : null}
                            {waHref ? (
                              <Button
                                href={waHref}
                                external
                                className="min-h-[44px] px-3 py-1.5 text-xs"
                              >
                                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                WhatsApp
                              </Button>
                            ) : null}
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(item)}
                              aria-label={`Delete enquiry from ${item.name}`}
                              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-border bg-bg px-2.5 text-xs text-text-muted hover:border-accent hover:text-accent cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile stacked cards */}
            <div className="space-y-4 lg:hidden">
              {items.map((item) => {
                const callHref = telLink(item.phone);
                const waHref = buildLeadWhatsAppLink(item.phone, item.name);
                const emailHref = mailtoLink(item.email);
                const preview = truncateText(item.message, 80);

                return (
                  <Card key={item.id} className="space-y-4 p-5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h2 className="text-base font-semibold text-text">{item.name}</h2>
                        <p className="text-sm text-text-muted">{item.phone}</p>
                        {emailHref && item.email ? (
                          <a
                            href={emailHref}
                            className="text-xs text-primary underline hover:text-text"
                          >
                            {item.email}
                          </a>
                        ) : null}
                      </div>
                      <span className="rounded-full border border-border bg-bg px-2.5 py-1 text-xs font-semibold text-accent">
                        {item.status}
                      </span>
                    </div>

                    <p className="text-xs text-text-muted">
                      Received: {formatIstDateTime(item.createdAt)}
                    </p>

                    <div className="rounded-md border border-border bg-bg p-3 text-xs text-text-muted">
                      <p>{preview.text}</p>
                      {preview.isTruncated ? (
                        <button
                          type="button"
                          onClick={() => setMessageModalItem(item)}
                          className="mt-1.5 font-medium text-primary underline hover:text-text cursor-pointer"
                        >
                          Read full message
                        </button>
                      ) : null}
                    </div>

                    <div className="space-y-2">
                      <label
                        htmlFor={`mobile-enquiry-status-${item.id}`}
                        className="block text-xs font-medium text-text"
                      >
                        Update Status
                      </label>
                      <select
                        id={`mobile-enquiry-status-${item.id}`}
                        value={item.status}
                        disabled={pendingUpdateId === item.id}
                        onChange={(event) =>
                          void handleStatusChange(item.id, event.target.value as EnquiryStatus)
                        }
                        className="min-h-[44px] w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-text focus:border-primary focus:outline-none disabled:opacity-50"
                      >
                        {ENQUIRY_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {callHref ? (
                        <Button href={callHref} variant="secondary" className="min-h-[44px] flex-1">
                          <PhoneCall className="h-4 w-4" aria-hidden="true" />
                          Call
                        </Button>
                      ) : null}
                      {waHref ? (
                        <Button href={waHref} external className="min-h-[44px] flex-1">
                          <MessageCircle className="h-4 w-4" aria-hidden="true" />
                          WhatsApp
                        </Button>
                      ) : null}
                      <Button
                        variant="secondary"
                        onClick={() => setDeleteTarget(item)}
                        aria-label={`Delete enquiry from ${item.name}`}
                        className="min-h-[44px]"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                        Delete
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>

            {/* Pagination */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-xs text-text-muted">
                Page {page} of {totalPages} ({total} total record{total === 1 ? '' : 's'})
              </p>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  disabled={page <= 1}
                  onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                  className="min-h-[44px]"
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  disabled={page >= totalPages}
                  onClick={() => setPage((prev) => prev + 1)}
                  className="min-h-[44px]"
                >
                  Next
                </Button>
              </div>
            </div>
          </>
        )}

        <LeadPurgeSection leadType="enquiries" itemLabelPlural="enquiries" />
      </div>

      <MessageDetailDialog
        open={messageModalItem !== null}
        title="Enquiry Message"
        subtitle={
          messageModalItem ? `Received ${formatIstDateTime(messageModalItem.createdAt)}` : undefined
        }
        message={messageModalItem?.message ?? ''}
        onClose={() => setMessageModalItem(null)}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete Enquiry"
        description="Are you sure you want to permanently delete this enquiry? This action cannot be undone."
        confirmLabel="Delete Enquiry"
        busy={deleteMutation.isPending}
        onConfirm={() => void handleConfirmDelete()}
        onClose={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
}
