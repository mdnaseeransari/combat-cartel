import { Trash2 } from 'lucide-react';
import { useId, useState } from 'react';
import { usePurgeAdminLeads } from '../../hooks/useAdminApi';
import { useToast } from '../../hooks/useToast';
import { ADMIN_LIMITS, purgeLeadsSchema } from '../../lib/adminSchemas';
import { ApiError } from '../../lib/api';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { ConfirmDialog } from './ConfirmDialog';

interface LeadPurgeSectionProps {
  leadType: 'trial-bookings' | 'enquiries';
  itemLabelPlural: string;
}

export function LeadPurgeSection({ leadType, itemLabelPlural }: LeadPurgeSectionProps) {
  const inputId = useId();
  const purgeMutation = usePurgeAdminLeads();
  const { showToast } = useToast();

  const [daysInput, setDaysInput] = useState('90');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [confirmDays, setConfirmDays] = useState<number | null>(null);
  const [lastDeletedCount, setLastDeletedCount] = useState<number | null>(null);

  const handleOpenConfirm = () => {
    setValidationError(null);
    const parsedNum = Number(daysInput.trim());
    const result = purgeLeadsSchema.safeParse({ olderThanDays: parsedNum });
    if (!result.success) {
      setValidationError(result.error.issues[0]?.message ?? 'Enter between 30 and 3650 days.');
      return;
    }
    setConfirmDays(result.data.olderThanDays);
  };

  const handleConfirmPurge = async () => {
    if (confirmDays === null) {
      return;
    }
    try {
      const result = await purgeMutation.mutateAsync({
        type: leadType,
        olderThanDays: confirmDays,
        confirm: true,
      });
      setLastDeletedCount(result.deletedCount);
      setConfirmDays(null);
      showToast(
        'success',
        result.deletedCount === 0
          ? `No ${itemLabelPlural} older than ${confirmDays} days were found.`
          : `Deleted ${result.deletedCount} old ${itemLabelPlural}.`,
      );
    } catch (error) {
      setConfirmDays(null);
      const message =
        error instanceof ApiError ? error.message : 'Unable to purge old records right now.';
      showToast('error', message);
    }
  };

  return (
    <Card className="space-y-4 border-accent/40 bg-surface-elevated">
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-accent">
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          <h2 className="font-display text-2xl tracking-wide uppercase text-text">
            Delete Old Records
          </h2>
        </div>
        <p className="text-sm text-text-muted">
          Permanently remove {itemLabelPlural} created more than a chosen number of days ago (
          {ADMIN_LIMITS.LEAD_PURGE_MIN_DAYS} to {ADMIN_LIMITS.LEAD_PURGE_MAX_DAYS} days).
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="space-y-1.5 sm:w-56">
          <label htmlFor={inputId} className="block text-sm font-medium text-text">
            Older than (days)
          </label>
          <input
            id={inputId}
            type="number"
            min={ADMIN_LIMITS.LEAD_PURGE_MIN_DAYS}
            max={ADMIN_LIMITS.LEAD_PURGE_MAX_DAYS}
            step={1}
            value={daysInput}
            onChange={(event) => {
              setDaysInput(event.target.value);
              setValidationError(null);
            }}
            aria-invalid={Boolean(validationError)}
            aria-describedby={validationError ? `${inputId}-error` : undefined}
            className="min-h-[44px] w-full rounded-md border border-border bg-bg px-3.5 py-2 text-sm text-text focus:border-primary focus:outline-none"
          />
        </div>

        <Button
          variant="secondary"
          onClick={handleOpenConfirm}
          disabled={purgeMutation.isPending}
          className="min-h-[44px]"
        >
          Delete Old {itemLabelPlural}
        </Button>
      </div>

      {validationError ? (
        <p id={`${inputId}-error`} role="alert" className="text-xs font-medium text-accent">
          {validationError}
        </p>
      ) : null}

      {lastDeletedCount !== null ? (
        <p role="status" className="text-xs text-text-muted">
          Last cleanup deleted <strong className="text-text">{lastDeletedCount}</strong> record(s).
        </p>
      ) : null}

      <ConfirmDialog
        open={confirmDays !== null}
        title="Delete Old Records"
        description={
          confirmDays !== null
            ? `Permanently delete all ${itemLabelPlural} older than ${confirmDays} days? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Permanently"
        busy={purgeMutation.isPending}
        onConfirm={() => void handleConfirmPurge()}
        onClose={() => setConfirmDays(null)}
      />
    </Card>
  );
}
