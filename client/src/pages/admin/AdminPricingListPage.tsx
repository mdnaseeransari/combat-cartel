import { Pencil, Plus, Star, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ActiveBadge } from '../../components/admin/ActiveBadge';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { PublicSyncNote } from '../../components/admin/FormControls';
import { OrderButtons } from '../../components/admin/SortableList';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ErrorState } from '../../components/ui/ErrorState';
import { Skeleton } from '../../components/ui/Skeleton';
import {
  useAdminPricing,
  useDeleteAdminPricingPlan,
  useReorderAdminPricingPlans,
} from '../../hooks/useAdminApi';
import { useToast } from '../../hooks/useToast';
import { moveReorderId, type AdminPricingRecord } from '../../lib/adminContentSchemas';
import { ApiError } from '../../lib/api';
import { clientEnv } from '../../lib/env';
import { formatInr } from '../../lib/links';

export function AdminPricingListPage({ adminEmail }: { adminEmail: string }) {
  const adminBase = `/${clientEnv.adminPath}`;
  const { showToast } = useToast();
  const listQuery = useAdminPricing();
  const deleteMutation = useDeleteAdminPricingPlan();
  const reorderMutation = useReorderAdminPricingPlans();

  const [deleteTarget, setDeleteTarget] = useState<AdminPricingRecord | null>(null);
  const items = listQuery.data ?? [];

  const handleMove = async (index: number, direction: 'up' | 'down') => {
    const nextIds = moveReorderId(
      items.map((item) => item.id),
      index,
      direction,
    );
    if (!nextIds) {
      return;
    }
    try {
      await reorderMutation.mutateAsync(nextIds);
      showToast('success', 'Pricing order updated.');
    } catch (error) {
      showToast(
        'error',
        error instanceof ApiError ? error.message : 'Could not update pricing order.',
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) {
      return;
    }
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      setDeleteTarget(null);
      showToast('success', 'Pricing plan deleted.');
    } catch (error) {
      setDeleteTarget(null);
      showToast('error', error instanceof ApiError ? error.message : 'Unable to delete plan.');
    }
  };

  return (
    <AdminLayout adminEmail={adminEmail} pageTitle="Pricing — Admin">
      <div className="space-y-6 min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-display text-4xl tracking-wide uppercase text-text">Pricing</h1>
            <PublicSyncNote />
          </div>
          <Button to={`${adminBase}/pricing/new`} className="min-h-[44px]">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Plan
          </Button>
        </div>

        {listQuery.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-24 w-full" label="Loading pricing plans" />
            <Skeleton className="h-24 w-full" label="Loading pricing plans" />
          </div>
        ) : listQuery.isError ? (
          <ErrorState
            message="Could not load pricing plans right now."
            onRetry={() => void listQuery.refetch()}
          />
        ) : items.length === 0 ? (
          <Card>
            <p className="text-sm text-text-muted">No pricing plans added yet.</p>
          </Card>
        ) : (
          <div className="space-y-3">
            {items.map((item, index) => (
              <Card
                key={item.id}
                className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-2xl tracking-wide uppercase text-text">
                      {item.name}
                    </h2>
                    <ActiveBadge isActive={item.isActive} />
                    {item.isHighlighted ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-text-on-accent">
                        <Star className="h-3 w-3" aria-hidden="true" />
                        Highlighted
                      </span>
                    ) : null}
                  </div>
                  <p className="text-sm font-semibold text-accent">
                    {formatInr(item.priceInr)}{' '}
                    <span className="font-normal text-text-muted">{item.periodLabel}</span>
                  </p>
                  <p className="text-xs text-text-muted">{item.description}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <OrderButtons
                    index={index}
                    total={items.length}
                    itemLabel={item.name}
                    disabled={reorderMutation.isPending}
                    onMove={(idx, dir) => void handleMove(idx, dir)}
                  />
                  <Button
                    to={`${adminBase}/pricing/${item.id}`}
                    variant="secondary"
                    className="min-h-[44px]"
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                    Edit
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => setDeleteTarget(item)}
                    aria-label={`Delete plan ${item.name}`}
                    className="min-h-[44px]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    Delete
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete Pricing Plan"
        description={
          deleteTarget
            ? `Permanently delete "${deleteTarget.name}"? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete Plan"
        busy={deleteMutation.isPending}
        onConfirm={() => void handleConfirmDelete()}
        onClose={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
}
