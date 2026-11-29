import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft } from 'lucide-react';
import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { ADMIN_INPUT_CLASSES, FormField } from '../../components/admin/FormControls';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ErrorState } from '../../components/ui/ErrorState';
import { Skeleton } from '../../components/ui/Skeleton';
import {
  useAdminClasses,
  useAdminScheduleSlot,
  useAdminTrainers,
  useSaveAdminScheduleSlot,
} from '../../hooks/useAdminApi';
import { useToast } from '../../hooks/useToast';
import { useUnsavedChanges, useUnsavedChangesGuard } from '../../hooks/useUnsavedChanges';
import {
  scheduleFormSchema,
  WEEKDAY_OPTIONS_MON_FIRST,
  type AdminScheduleRecord,
  type ScheduleFormValues,
} from '../../lib/adminContentSchemas';
import { ApiError, filterKnownFieldErrors } from '../../lib/api';
import { clientEnv } from '../../lib/env';

const KNOWN_SCHEDULE_FIELDS = [
  'classTypeId',
  'trainerId',
  'dayOfWeek',
  'startTime',
  'endTime',
  'isActive',
] as const;

function ScheduleFormBody({ existing }: { existing: AdminScheduleRecord | null }) {
  const formId = useId();
  const adminBase = `/${clientEnv.adminPath}`;
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { setDirty, runIfSavedOrConfirm } = useUnsavedChanges();

  const classesQuery = useAdminClasses();
  const trainersQuery = useAdminTrainers();
  const saveMutation = useSaveAdminScheduleSlot(existing?.id);
  const [formError, setFormError] = useState<string | null>(null);

  const classes = classesQuery.data ?? [];
  const trainers = trainersQuery.data ?? [];

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ScheduleFormValues>({
    resolver: zodResolver(scheduleFormSchema),
    defaultValues: {
      classTypeId: existing?.classTypeId ?? '',
      trainerId: existing?.trainerId ?? '',
      dayOfWeek: existing?.dayOfWeek ?? 1,
      startTime: existing?.startTime ?? '07:00',
      endTime: existing?.endTime ?? '08:00',
      isActive: existing?.isActive ?? true,
    },
  });

  useUnsavedChangesGuard(isDirty);

  const onSubmit = async (values: ScheduleFormValues) => {
    setFormError(null);
    try {
      await saveMutation.mutateAsync({
        classTypeId: values.classTypeId.trim(),
        trainerId: values.trainerId.trim() || null,
        dayOfWeek: values.dayOfWeek,
        startTime: values.startTime.trim(),
        endTime: values.endTime.trim(),
        isActive: values.isActive,
      });
      setDirty(false);
      showToast('success', existing ? 'Schedule slot updated.' : 'Schedule slot created.');
      navigate(`${adminBase}/schedule`);
    } catch (error) {
      if (error instanceof ApiError) {
        const mapped = filterKnownFieldErrors(error.fields, KNOWN_SCHEDULE_FIELDS);
        for (const [field, message] of Object.entries(mapped)) {
          if (message) {
            setError(field as (typeof KNOWN_SCHEDULE_FIELDS)[number], { type: 'server', message });
          }
        }
        setFormError(error.message);
      } else {
        setFormError('Unable to save schedule slot right now.');
      }
    }
  };

  const busy = isSubmitting || saveMutation.isPending;

  return (
    <Card>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
        {formError ? (
          <div
            role="alert"
            className="rounded-md border border-accent/60 bg-surface-elevated p-3.5 text-sm font-medium text-accent"
          >
            {formError}
          </div>
        ) : null}

        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            id={`${formId}-day`}
            label="Day of Week"
            required
            error={errors.dayOfWeek?.message}
          >
            <select
              id={`${formId}-day`}
              aria-invalid={Boolean(errors.dayOfWeek)}
              className={ADMIN_INPUT_CLASSES}
              {...register('dayOfWeek', { valueAsNumber: true })}
            >
              {WEEKDAY_OPTIONS_MON_FIRST.map((day) => (
                <option key={day.value} value={day.value}>
                  {day.label}
                </option>
              ))}
            </select>
          </FormField>

          <FormField
            id={`${formId}-class`}
            label="Class"
            required
            error={errors.classTypeId?.message}
          >
            <select
              id={`${formId}-class`}
              aria-invalid={Boolean(errors.classTypeId)}
              disabled={classesQuery.isLoading}
              className={ADMIN_INPUT_CLASSES}
              {...register('classTypeId')}
            >
              <option value="">
                {classesQuery.isLoading ? 'Loading classes...' : 'Select a class'}
              </option>
              {classes.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name}
                  {cls.isActive ? '' : ' (Hidden)'}
                </option>
              ))}
            </select>
          </FormField>
        </div>

        <FormField
          id={`${formId}-trainer`}
          label="Trainer (Optional)"
          error={errors.trainerId?.message}
        >
          <select
            id={`${formId}-trainer`}
            aria-invalid={Boolean(errors.trainerId)}
            disabled={trainersQuery.isLoading}
            className={ADMIN_INPUT_CLASSES}
            {...register('trainerId')}
          >
            <option value="">No trainer assigned</option>
            {trainers.map((tr) => (
              <option key={tr.id} value={tr.id}>
                {tr.name}
                {tr.isActive ? '' : ' (Hidden)'}
              </option>
            ))}
          </select>
        </FormField>

        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            id={`${formId}-start`}
            label="Start Time (24-hour)"
            required
            error={errors.startTime?.message}
          >
            <input
              id={`${formId}-start`}
              type="time"
              aria-invalid={Boolean(errors.startTime)}
              aria-describedby={errors.startTime ? `${formId}-start-error` : undefined}
              className={ADMIN_INPUT_CLASSES}
              {...register('startTime')}
            />
          </FormField>

          <FormField
            id={`${formId}-end`}
            label="End Time (24-hour)"
            required
            error={errors.endTime?.message}
          >
            <input
              id={`${formId}-end`}
              type="time"
              aria-invalid={Boolean(errors.endTime)}
              aria-describedby={errors.endTime ? `${formId}-end-error` : undefined}
              className={ADMIN_INPUT_CLASSES}
              {...register('endTime')}
            />
          </FormField>
        </div>

        <div className="flex items-center gap-3">
          <input
            id={`${formId}-active`}
            type="checkbox"
            className="h-5 w-5 rounded border-border bg-bg accent-accent"
            {...register('isActive')}
          />
          <label htmlFor={`${formId}-active`} className="text-sm font-medium text-text">
            Visible on site
          </label>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <Button type="submit" disabled={busy} className="min-h-[44px]">
            {busy ? 'Saving...' : existing ? 'Save Changes' : 'Create Slot'}
          </Button>
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => runIfSavedOrConfirm(() => navigate(`${adminBase}/schedule`))}
            className="min-h-[44px]"
          >
            Cancel
          </Button>
        </div>
      </form>
    </Card>
  );
}

export function AdminScheduleFormPage({ adminEmail }: { adminEmail: string }) {
  const { id } = useParams<{ id: string }>();
  const adminBase = `/${clientEnv.adminPath}`;
  const navigate = useNavigate();
  const { runIfSavedOrConfirm } = useUnsavedChanges();
  const isEdit = Boolean(id);
  const slotQuery = useAdminScheduleSlot(id);

  return (
    <AdminLayout
      adminEmail={adminEmail}
      pageTitle={isEdit ? 'Edit Schedule Slot — Admin' : 'New Schedule Slot — Admin'}
    >
      <div className="max-w-2xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-4xl tracking-wide uppercase text-text">
            {isEdit ? 'Edit Slot' : 'Add Slot'}
          </h1>
          <Button
            variant="secondary"
            onClick={() => runIfSavedOrConfirm(() => navigate(`${adminBase}/schedule`))}
            className="min-h-[44px]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Schedule
          </Button>
        </div>

        {isEdit && slotQuery.isLoading ? (
          <Skeleton className="h-72 w-full" label="Loading schedule slot" />
        ) : isEdit && slotQuery.isError ? (
          <ErrorState
            message="Could not load this schedule slot right now."
            onRetry={() => void slotQuery.refetch()}
          />
        ) : (
          <ScheduleFormBody
            key={slotQuery.data?.id ?? 'new'}
            existing={isEdit ? (slotQuery.data ?? null) : null}
          />
        )}
      </div>
    </AdminLayout>
  );
}
