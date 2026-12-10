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
  useAdminTrainers,
  useDeleteAdminTrainer,
  useReorderAdminTrainers,
} from '../../hooks/useAdminApi';
import { useToast } from '../../hooks/useToast';
import {
  isPlaceholderImageUrl,
  moveReorderId,
  type AdminTrainerRecord,
} from '../../lib/adminContentSchemas';
import { ApiError } from '../../lib/api';
import { clientEnv } from '../../lib/env';

export function AdminTrainersListPage({ adminEmail }: { adminEmail: string }) {
  const adminBase = `/${clientEnv.adminPath}`;
  const { showToast } = useToast();
  const listQuery = useAdminTrainers();
  const deleteMutation = useDeleteAdminTrainer();
  const reorderMutation = useReorderAdminTrainers();

  const [deleteTarget, setDeleteTarget] = useState<AdminTrainerRecord | null>(null);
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
      showToast('success', 'Trainer order updated.');
    } catch (error) {
      showToast(
        'error',
        error instanceof ApiError ? error.message : 'Could not update trainer order.',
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
      showToast('success', 'Trainer deleted.');
    } catch (error) {
      setDeleteTarget(null);
      showToast('error', error instanceof ApiError ? error.message : 'Unable to delete trainer.');
    }
  };

  return (
    <AdminLayout adminEmail={adminEmail} pageTitle="Trainers — Admin">
      <div className="space-y-6 min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-display text-4xl tracking-wide uppercase text-text">Trainers</h1>
            <PublicSyncNote />
          </div>
          <Button to={`${adminBase}/trainers/new`} className="min-h-[44px]">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Trainer
          </Button>
        </div>

        {listQuery.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-24 w-full" label="Loading trainers" />
            <Skeleton className="h-24 w-full" label="Loading trainers" />
          </div>
        ) : listQuery.isError ? (
          <ErrorState
            message="Could not load trainers right now."
            onRetry={() => void listQuery.refetch()}
          />
        ) : items.length === 0 ? (
          <Card>
            <p className="text-sm text-text-muted">No trainers added yet.</p>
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
                      src={item.photoUrl}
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
                      {isPlaceholderImageUrl(item.photoUrl) ? <PlaceholderWarningBadge /> : null}
                    </div>
                    <p className="text-xs font-medium text-accent">{item.title}</p>
                    {item.specialties.length > 0 ? (
                      <p className="text-xs text-text-muted">{item.specialties.join(' • ')}</p>
                    ) : null}
                    {item.achievements.length > 0 ? (
                      <p className="text-xs text-primary">{item.achievements.join(' • ')}</p>
                    ) : null}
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
                    to={`${adminBase}/trainers/${item.id}`}
                    variant="secondary"
                    className="min-h-[44px]"
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                    Edit
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => setDeleteTarget(item)}
                    aria-label={`Delete trainer ${item.name}`}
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
        title="Delete Trainer"
        description={
          deleteTarget
            ? `Permanently delete "${deleteTarget.name}"? Any schedule slots assigned to this trainer will remain without a trainer assigned.`
            : ''
        }
        confirmLabel="Delete Trainer"
        busy={deleteMutation.isPending}
        onConfirm={() => void handleConfirmDelete()}
        onClose={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
}
