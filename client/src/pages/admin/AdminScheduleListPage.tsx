import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ActiveBadge } from '../../components/admin/ActiveBadge';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { PublicSyncNote } from '../../components/admin/FormControls';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ErrorState } from '../../components/ui/ErrorState';
import { Skeleton } from '../../components/ui/Skeleton';
import { useAdminSchedule, useDeleteAdminScheduleSlot } from '../../hooks/useAdminApi';
import { useToast } from '../../hooks/useToast';
import {
  DAY_NAMES_BY_NUMBER,
  type AdminScheduleRecord,
} from '../../lib/adminContentSchemas';
import { ApiError } from '../../lib/api';
import { clientEnv } from '../../lib/env';
import { formatTime12h } from '../../lib/schedule';

const MON_TO_SAT = [1, 2, 3, 4, 5, 6] as const;

export function AdminScheduleListPage({ adminEmail }: { adminEmail: string }) {
  const adminBase = `/${clientEnv.adminPath}`;
  const { showToast } = useToast();
  const listQuery = useAdminSchedule();
  const deleteMutation = useDeleteAdminScheduleSlot();
  const [deleteTarget, setDeleteTarget] = useState<AdminScheduleRecord | null>(null);

  const items = listQuery.data ?? [];
  const hasSunday = items.some((slot) => slot.dayOfWeek === 0);
  const displayDays = hasSunday ? [...MON_TO_SAT, 0] : [...MON_TO_SAT];

  const handleConfirmDelete = async () => {
    if (!deleteTarget) {
      return;
    }
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      setDeleteTarget(null);
      showToast('success', 'Schedule slot deleted.');
    } catch (error) {
      setDeleteTarget(null);
      showToast(
        'error',
        error instanceof ApiError ? error.message : 'Unable to delete schedule slot.',
      );
    }
  };

  return (
    <AdminLayout adminEmail={adminEmail} pageTitle="Schedule — Admin">
      <div className="space-y-6 min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-display text-4xl tracking-wide uppercase text-text">Schedule</h1>
            <PublicSyncNote />
          </div>
          <Button to={`${adminBase}/schedule/new`} className="min-h-[44px]">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Slot
          </Button>
        </div>

        {listQuery.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-28 w-full" label="Loading schedule" />
            <Skeleton className="h-28 w-full" label="Loading schedule" />
          </div>
        ) : listQuery.isError ? (
          <ErrorState
            message="Could not load schedule right now."
            onRetry={() => void listQuery.refetch()}
          />
        ) : (
          <div className="space-y-6">
            {displayDays.map((dayNum) => {
              const dayName = DAY_NAMES_BY_NUMBER[dayNum] ?? 'Day';
              const daySlots = items.filter((slot) => slot.dayOfWeek === dayNum);

              return (
                <section key={dayNum} className="space-y-3">
                  <h2 className="font-display text-2xl tracking-wide uppercase text-primary">
                    {dayName}
                  </h2>

                  {daySlots.length === 0 ? (
                    <Card className="p-4">
                      <p className="text-xs text-text-muted">No sessions scheduled on {dayName}.</p>
                    </Card>
                  ) : (
                    <div className="space-y-2.5">
                      {daySlots.map((slot) => (
                        <Card
                          key={slot.id}
                          className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-accent">
                                {formatTime12h(slot.startTime)} – {formatTime12h(slot.endTime)}
                              </span>
                              <ActiveBadge isActive={slot.isActive} />
                            </div>
                            <p className="text-base font-medium text-text">
                              {slot.classType?.name ?? 'Class'}
                            </p>
                            <p className="text-xs text-text-muted">
                              Coach: {slot.trainer?.name ?? 'Unassigned'}
                            </p>
                          </div>

                          <div className="flex flex-wrap gap-2 shrink-0">
                            <Button
                              to={`${adminBase}/schedule/${slot.id}`}
                              variant="secondary"
                              className="min-h-[44px]"
                            >
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                              Edit
                            </Button>
                            <Button
                              variant="secondary"
                              onClick={() => setDeleteTarget(slot)}
                              aria-label={`Delete ${slot.classType?.name ?? 'slot'} on ${dayName}`}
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
                </section>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete Schedule Slot"
        description={
          deleteTarget
            ? `Permanently delete ${deleteTarget.classType?.name ?? 'this slot'} (${formatTime12h(deleteTarget.startTime)} – ${formatTime12h(deleteTarget.endTime)})?`
            : ''
        }
        confirmLabel="Delete Slot"
        busy={deleteMutation.isPending}
        onConfirm={() => void handleConfirmDelete()}
        onClose={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
}
