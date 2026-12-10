import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft } from 'lucide-react';
import { useId, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { ADMIN_INPUT_CLASSES, FormField } from '../../components/admin/FormControls';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ErrorState } from '../../components/ui/ErrorState';
import { Skeleton } from '../../components/ui/Skeleton';
import { useAdminAchievement, useSaveAdminAchievement } from '../../hooks/useAdminApi';
import { useToast } from '../../hooks/useToast';
import { useUnsavedChanges, useUnsavedChangesGuard } from '../../hooks/useUnsavedChanges';
import {
  achievementFormSchema,
  CONTENT_LIMITS,
  type AchievementFormValues,
  type AdminAchievementRecord,
} from '../../lib/adminContentSchemas';
import { ApiError, filterKnownFieldErrors } from '../../lib/api';
import { clientEnv } from '../../lib/env';

const KNOWN_ACHIEVEMENT_FIELDS = ['title', 'description', 'year', 'isActive'] as const;

function AchievementFormBody({ existing }: { existing: AdminAchievementRecord | null }) {
  const formId = useId();
  const adminBase = `/${clientEnv.adminPath}`;
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { setDirty, runIfSavedOrConfirm } = useUnsavedChanges();
  const saveMutation = useSaveAdminAchievement(existing?.id);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    control,
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<AchievementFormValues>({
    resolver: zodResolver(achievementFormSchema),
    defaultValues: {
      title: existing?.title ?? '',
      description: existing?.description ?? '',
      year: existing?.year !== null && existing?.year !== undefined ? String(existing.year) : '',
      isActive: existing?.isActive ?? true,
    },
  });

  useUnsavedChangesGuard(isDirty);

  const titleValue = useWatch({ control, name: 'title' }) ?? '';
  const descValue = useWatch({ control, name: 'description' }) ?? '';

  const onSubmit = async (values: AchievementFormValues) => {
    setFormError(null);
    const trimmedDesc = values.description.trim();
    const trimmedYear = values.year.trim();
    try {
      await saveMutation.mutateAsync({
        title: values.title.trim(),
        description: trimmedDesc.length > 0 ? trimmedDesc : null,
        year: trimmedYear.length > 0 ? Number(trimmedYear) : null,
        isActive: values.isActive,
      });
      setDirty(false);
      showToast('success', existing ? 'Achievement updated.' : 'Achievement created.');
      navigate(`${adminBase}/achievements`);
    } catch (error) {
      if (error instanceof ApiError) {
        const mapped = filterKnownFieldErrors(error.fields, KNOWN_ACHIEVEMENT_FIELDS);
        for (const [field, message] of Object.entries(mapped)) {
          if (message) {
            setError(field as (typeof KNOWN_ACHIEVEMENT_FIELDS)[number], {
              type: 'server',
              message,
            });
          }
        }
        setFormError(error.message);
      } else {
        setFormError('Unable to save achievement right now.');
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

        <div className="grid gap-5 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <FormField
              id={`${formId}-title`}
              label="Title"
              required
              counter={{ current: titleValue.trim().length, max: 120 }}
              error={errors.title?.message}
            >
              <input
                id={`${formId}-title`}
                type="text"
                maxLength={240}
                aria-invalid={Boolean(errors.title)}
                aria-describedby={errors.title ? `${formId}-title-error` : undefined}
                className={ADMIN_INPUT_CLASSES}
                placeholder="e.g. National Amateur Gold"
                {...register('title')}
              />
            </FormField>
          </div>

          <FormField
            id={`${formId}-year`}
            label="Year (optional)"
            hint={`${CONTENT_LIMITS.ACHIEVEMENT_YEAR_MIN}–${CONTENT_LIMITS.ACHIEVEMENT_YEAR_MAX}`}
            error={errors.year?.message}
          >
            <input
              id={`${formId}-year`}
              type="number"
              min={CONTENT_LIMITS.ACHIEVEMENT_YEAR_MIN}
              max={CONTENT_LIMITS.ACHIEVEMENT_YEAR_MAX}
              step={1}
              inputMode="numeric"
              aria-invalid={Boolean(errors.year)}
              aria-describedby={errors.year ? `${formId}-year-error` : `${formId}-year-hint`}
              className={ADMIN_INPUT_CLASSES}
              placeholder="e.g. 2024"
              {...register('year')}
            />
          </FormField>
        </div>

        <FormField
          id={`${formId}-desc`}
          label="Description (optional)"
          counter={{ current: descValue.trim().length, max: 300 }}
          error={errors.description?.message}
        >
          <textarea
            id={`${formId}-desc`}
            rows={3}
            maxLength={600}
            aria-invalid={Boolean(errors.description)}
            aria-describedby={errors.description ? `${formId}-desc-error` : undefined}
            className={ADMIN_INPUT_CLASSES}
            placeholder="Short details displayed on the About page..."
            {...register('description')}
          />
        </FormField>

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
            {busy ? 'Saving...' : existing ? 'Save Changes' : 'Create Achievement'}
          </Button>
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => runIfSavedOrConfirm(() => navigate(`${adminBase}/achievements`))}
            className="min-h-[44px]"
          >
            Cancel
          </Button>
        </div>
      </form>
    </Card>
  );
}

export function AdminAchievementFormPage({ adminEmail }: { adminEmail: string }) {
  const { id } = useParams<{ id: string }>();
  const adminBase = `/${clientEnv.adminPath}`;
  const navigate = useNavigate();
  const { runIfSavedOrConfirm } = useUnsavedChanges();
  const isEdit = Boolean(id);
  const achievementQuery = useAdminAchievement(id);

  return (
    <AdminLayout
      adminEmail={adminEmail}
      pageTitle={isEdit ? 'Edit Achievement — Admin' : 'New Achievement — Admin'}
    >
      <div className="max-w-2xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-4xl tracking-wide uppercase text-text">
            {isEdit ? 'Edit Achievement' : 'Add Achievement'}
          </h1>
          <Button
            variant="secondary"
            onClick={() => runIfSavedOrConfirm(() => navigate(`${adminBase}/achievements`))}
            className="min-h-[44px]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Achievements
          </Button>
        </div>

        {isEdit && achievementQuery.isLoading ? (
          <Skeleton className="h-72 w-full" label="Loading achievement details" />
        ) : isEdit && achievementQuery.isError ? (
          <ErrorState
            message="Could not load this achievement right now."
            onRetry={() => void achievementQuery.refetch()}
          />
        ) : (
          <AchievementFormBody
            key={achievementQuery.data?.id ?? 'new'}
            existing={isEdit ? (achievementQuery.data ?? null) : null}
          />
        )}
      </div>
    </AdminLayout>
  );
}
