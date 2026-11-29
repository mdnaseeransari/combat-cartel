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
  useAdminClasses,
  useDeleteAdminClass,
  useReorderAdminClasses,
} from '../../hooks/useAdminApi';
import { useToast } from '../../hooks/useToast';
import {
  isPlaceholderImageUrl,
  moveReorderId,
  type AdminClassRecord,
} from '../../lib/adminContentSchemas';
import { ApiError } from '../../lib/api';
import { clientEnv } from '../../lib/env';

export function AdminClassesListPage({ adminEmail }: { adminEmail: string }) {
  const adminBase = `/${clientEnv.adminPath}`;
  const { showToast } = useToast();
  const listQuery = useAdminClasses();
  const deleteMutation = useDeleteAdminClass();
  const reorderMutation = useReorderAdminClasses();

  const [deleteTarget, setDeleteTarget] = useState<AdminClassRecord | null>(null);
  const [conflictError, setConflictError] = useState<string | null>(null);

  const items = listQuery.data ?? [];

  const handleMove = async (index: number, direction: 'up' | 'down') => {
    setConflictError(null);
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
      showToast('success', 'Class order updated.');
    } catch (error) {
      const msg = error instanceof ApiError ? error.message : 'Could not update class order.';
      showToast('error', msg);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) {
      return;
    }
    setConflictError(null);
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      setDeleteTarget(null);
      showToast('success', 'Class deleted.');
    } catch (error) {
      setDeleteTarget(null);
      const msg = error instanceof ApiError ? error.message : 'Unable to delete class.';
      if (error instanceof ApiError && error.status === 409) {
        setConflictError(msg);
      }
      showToast('error', msg);
    }
  };

  return (
    <AdminLayout adminEmail={adminEmail} pageTitle="Classes — Admin">
      <div className="space-y-6 min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-display text-4xl tracking-wide uppercase text-text">Classes</h1>
            <PublicSyncNote />
          </div>
          <Button to={`${adminBase}/classes/new`} className="min-h-[44px]">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Class
          </Button>
        </div>

        {conflictError ? (
          <div
            role="alert"
            className="rounded-lg border border-accent/60 bg-surface-elevated p-4 text-sm text-text"
          >
            <p className="font-semibold text-accent">{conflictError}</p>
            <p className="mt-1 text-xs text-text-muted">
              Edit the class and turn off &ldquo;Visible on site&rdquo; to hide it from the public
              website without breaking schedule slots.
            </p>
          </div>
        ) : null}

        {listQuery.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-24 w-full" label="Loading classes" />
            <Skeleton className="h-24 w-full" label="Loading classes" />
          </div>
        ) : listQuery.isError ? (
          <ErrorState
            message="Could not load classes right now."
            onRetry={() => void listQuery.refetch()}
          />
        ) : items.length === 0 ? (
          <Card>
            <p className="text-sm text-text-muted">No classes created yet.</p>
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
                      {isPlaceholderImageUrl(item.imageUrl) ? <PlaceholderWarningBadge /> : null}
                    </div>
                    <p className="text-xs text-text-muted">Slug: {item.slug}</p>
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
                    to={`${adminBase}/classes/${item.id}`}
                    variant="secondary"
                    className="min-h-[44px]"
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                    Edit
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setConflictError(null);
                      setDeleteTarget(item);
                    }}
                    aria-label={`Delete class ${item.name}`}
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
        title="Delete Class"
        description={
          deleteTarget
            ? `Permanently delete "${deleteTarget.name}"? Classes linked to schedule slots cannot be deleted.`
            : ''
        }
        confirmLabel="Delete Class"
        busy={deleteMutation.isPending}
        onConfirm={() => void handleConfirmDelete()}
        onClose={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
}
