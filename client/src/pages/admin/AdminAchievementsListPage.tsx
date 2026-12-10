import { Pencil, Plus, Trash2 } from 'lucide-react';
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
  useAdminAchievements,
  useDeleteAdminAchievement,
  useReorderAdminAchievements,
} from '../../hooks/useAdminApi';
import { useToast } from '../../hooks/useToast';
import { moveReorderId, type AdminAchievementRecord } from '../../lib/adminContentSchemas';
import { ApiError } from '../../lib/api';
import { clientEnv } from '../../lib/env';

export function AdminAchievementsListPage({ adminEmail }: { adminEmail: string }) {
  const adminBase = `/${clientEnv.adminPath}`;
  const { showToast } = useToast();
  const listQuery = useAdminAchievements();
  const deleteMutation = useDeleteAdminAchievement();
  const reorderMutation = useReorderAdminAchievements();

  const [deleteTarget, setDeleteTarget] = useState<AdminAchievementRecord | null>(null);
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
      showToast('success', 'Achievement order updated.');
    } catch (error) {
      showToast(
        'error',
        error instanceof ApiError ? error.message : 'Could not update achievement order.',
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
      showToast('success', 'Achievement deleted.');
    } catch (error) {
      setDeleteTarget(null);
      showToast(
        'error',
        error instanceof ApiError ? error.message : 'Unable to delete achievement.',
      );
    }
  };

  return (
    <AdminLayout adminEmail={adminEmail} pageTitle="Achievements — Admin">
      <div className="space-y-6 min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-display text-4xl tracking-wide uppercase text-text">
              Titles &amp; Achievements
            </h1>
            <PublicSyncNote />
          </div>
          <Button to={`${adminBase}/achievements/new`} className="min-h-[44px]">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Achievement
          </Button>
        </div>

        {listQuery.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-24 w-full" label="Loading achievements" />
            <Skeleton className="h-24 w-full" label="Loading achievements" />
          </div>
        ) : listQuery.isError ? (
          <ErrorState
            message="Could not load achievements right now."
            onRetry={() => void listQuery.refetch()}
          />
        ) : items.length === 0 ? (
          <Card>
            <p className="text-sm text-text-muted">No achievements added yet.</p>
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
                      {item.title}
                    </h2>
                    {item.year !== null ? (
                      <span className="rounded-full border border-border bg-bg px-2.5 py-0.5 text-xs font-semibold text-accent">
                        {item.year}
                      </span>
                    ) : null}
                    <ActiveBadge isActive={item.isActive} />
                  </div>
                  {item.description ? (
                    <p className="text-xs text-text-muted">{item.description}</p>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <OrderButtons
                    index={index}
                    total={items.length}
                    itemLabel={item.title}
                    disabled={reorderMutation.isPending}
                    onMove={(idx, dir) => void handleMove(idx, dir)}
                  />
                  <Button
                    to={`${adminBase}/achievements/${item.id}`}
                    variant="secondary"
                    className="min-h-[44px]"
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                    Edit
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => setDeleteTarget(item)}
                    aria-label={`Delete achievement ${item.title}`}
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
        title="Delete Achievement"
        description={
          deleteTarget
            ? `Permanently delete "${deleteTarget.title}"? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete Achievement"
        busy={deleteMutation.isPending}
        onConfirm={() => void handleConfirmDelete()}
        onClose={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
}
