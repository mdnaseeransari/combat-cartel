import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ActiveBadge, PlaceholderWarningBadge } from '../../components/admin/ActiveBadge';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { PublicSyncNote } from '../../components/admin/FormControls';
import { OrderButtons } from '../../components/admin/SortableList';
import { SafeImage } from '../../components/SafeImage';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ErrorState } from '../../components/ui/ErrorState';
import { Skeleton } from '../../components/ui/Skeleton';
import {
  useAdminGear,
  useDeleteAdminGearItem,
  useReorderAdminGearItems,
} from '../../hooks/useAdminApi';
import { useToast } from '../../hooks/useToast';
import {
  isPlaceholderImageUrl,
  moveReorderId,
  type AdminGearRecord,
} from '../../lib/adminContentSchemas';
import { ApiError } from '../../lib/api';
import { clientEnv } from '../../lib/env';
import { formatInr } from '../../lib/links';

export function AdminGearListPage({ adminEmail }: { adminEmail: string }) {
  const adminBase = `/${clientEnv.adminPath}`;
  const { showToast } = useToast();
  const listQuery = useAdminGear();
  const deleteMutation = useDeleteAdminGearItem();
  const reorderMutation = useReorderAdminGearItems();

  const [deleteTarget, setDeleteTarget] = useState<AdminGearRecord | null>(null);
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
      showToast('success', 'Gear order updated.');
    } catch (error) {
      showToast('error', error instanceof ApiError ? error.message : 'Could not update gear order.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) {
      return;
    }
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      setDeleteTarget(null);
      showToast('success', 'Gear item deleted.');
    } catch (error) {
      setDeleteTarget(null);
      showToast('error', error instanceof ApiError ? error.message : 'Unable to delete gear item.');
    }
  };

  return (
    <AdminLayout adminEmail={adminEmail} pageTitle="Gear — Admin">
      <div className="space-y-6 min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-display text-4xl tracking-wide uppercase text-text">Gear</h1>
            <PublicSyncNote />
          </div>
          <Button to={`${adminBase}/gear/new`} className="min-h-[44px]">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Gear Item
          </Button>
        </div>

        {listQuery.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-24 w-full" label="Loading gear items" />
            <Skeleton className="h-24 w-full" label="Loading gear items" />
          </div>
        ) : listQuery.isError ? (
          <ErrorState
            message="Could not load gear items right now."
            onRetry={() => void listQuery.refetch()}
          />
        ) : items.length === 0 ? (
          <Card>
            <p className="text-sm text-text-muted">No gear items added yet.</p>
          </Card>
        ) : (
          <div className="space-y-3">
            {items.map((item, index) => (
              <Card
                key={item.id}
                className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-start gap-4">
                  <div className="aspect-[4/3] w-24 shrink-0 overflow-hidden rounded-lg border border-border bg-bg">
                    <SafeImage
                      src={item.imageUrl}
                      alt={item.name}
                      width={320}
                      height={240}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-2xl tracking-wide uppercase text-text">
                        {item.name}
                      </h2>
                      <ActiveBadge isActive={item.isActive} />
                      <span className="rounded-full border border-border bg-bg px-2.5 py-0.5 text-xs font-medium text-text-muted">
                        {item.isAvailable ? 'Available' : 'Out of Stock'}
                      </span>
                      {isPlaceholderImageUrl(item.imageUrl) ? <PlaceholderWarningBadge /> : null}
                    </div>
                    <p className="text-sm font-semibold text-accent">
                      {item.priceInr !== null ? formatInr(item.priceInr) : 'Price on enquiry'}
                    </p>
                    <p className="line-clamp-2 text-xs text-text-muted">{item.description}</p>
                  </div>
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
                    to={`${adminBase}/gear/${item.id}`}
                    variant="secondary"
                    className="min-h-[44px]"
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                    Edit
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => setDeleteTarget(item)}
                    aria-label={`Delete gear item ${item.name}`}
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
        title="Delete Gear Item"
        description={
          deleteTarget
            ? `Permanently delete "${deleteTarget.name}"? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete Item"
        busy={deleteMutation.isPending}
        onConfirm={() => void handleConfirmDelete()}
        onClose={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
}
