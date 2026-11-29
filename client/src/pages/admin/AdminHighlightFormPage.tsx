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
import { useAdminHighlight, useSaveAdminHighlight } from '../../hooks/useAdminApi';
import { useToast } from '../../hooks/useToast';
import { useUnsavedChanges, useUnsavedChangesGuard } from '../../hooks/useUnsavedChanges';
import {
  highlightFormSchema,
  type AdminHighlightRecord,
  type HighlightFormValues,
} from '../../lib/adminContentSchemas';
import { ApiError, filterKnownFieldErrors } from '../../lib/api';
import { clientEnv } from '../../lib/env';

const KNOWN_HIGHLIGHT_FIELDS = ['title', 'text', 'isActive'] as const;

function HighlightFormBody({ existing }: { existing: AdminHighlightRecord | null }) {
  const formId = useId();
  const adminBase = `/${clientEnv.adminPath}`;
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { setDirty, runIfSavedOrConfirm } = useUnsavedChanges();
  const saveMutation = useSaveAdminHighlight(existing?.id);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    control,
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<HighlightFormValues>({
    resolver: zodResolver(highlightFormSchema),
    defaultValues: {
      title: existing?.title ?? '',
      text: existing?.text ?? '',
      isActive: existing?.isActive ?? true,
    },
  });

  useUnsavedChangesGuard(isDirty);

  const titleValue = useWatch({ control, name: 'title' }) ?? '';
  const textValue = useWatch({ control, name: 'text' }) ?? '';

  const onSubmit = async (values: HighlightFormValues) => {
    setFormError(null);
    try {
      await saveMutation.mutateAsync({
        title: values.title.trim(),
        text: values.text.trim(),
        isActive: values.isActive,
      });
      setDirty(false);
      showToast('success', existing ? 'Highlight updated.' : 'Highlight created.');
      navigate(`${adminBase}/highlights`);
    } catch (error) {
      if (error instanceof ApiError) {
        const mapped = filterKnownFieldErrors(error.fields, KNOWN_HIGHLIGHT_FIELDS);
        for (const [field, message] of Object.entries(mapped)) {
          if (message) {
            setError(field as (typeof KNOWN_HIGHLIGHT_FIELDS)[number], { type: 'server', message });
          }
        }
        setFormError(error.message);
      } else {
        setFormError('Unable to save highlight right now.');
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

        <FormField
          id={`${formId}-title`}
          label="Title"
          required
          counter={{ current: titleValue.trim().length, max: 80 }}
          error={errors.title?.message}
        >
          <input
            id={`${formId}-title`}
            type="text"
            maxLength={160}
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? `${formId}-title-error` : undefined}
            className={ADMIN_INPUT_CLASSES}
            placeholder="e.g. Competition-Grade Mats"
            {...register('title')}
          />
        </FormField>

        <FormField
          id={`${formId}-text`}
          label="Text"
          required
          counter={{ current: textValue.trim().length, max: 500 }}
          error={errors.text?.message}
        >
          <textarea
            id={`${formId}-text`}
            rows={4}
            maxLength={1000}
            aria-invalid={Boolean(errors.text)}
            aria-describedby={errors.text ? `${formId}-text-error` : undefined}
            className={ADMIN_INPUT_CLASSES}
            placeholder="Short explanation displayed on the home page..."
            {...register('text')}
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
            {busy ? 'Saving...' : existing ? 'Save Changes' : 'Create Highlight'}
          </Button>
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => runIfSavedOrConfirm(() => navigate(`${adminBase}/highlights`))}
            className="min-h-[44px]"
          >
            Cancel
          </Button>
        </div>
      </form>
    </Card>
  );
}

export function AdminHighlightFormPage({ adminEmail }: { adminEmail: string }) {
  const { id } = useParams<{ id: string }>();
  const adminBase = `/${clientEnv.adminPath}`;
  const navigate = useNavigate();
  const { runIfSavedOrConfirm } = useUnsavedChanges();
  const isEdit = Boolean(id);
  const highlightQuery = useAdminHighlight(id);

  return (
    <AdminLayout
      adminEmail={adminEmail}
      pageTitle={isEdit ? 'Edit Highlight — Admin' : 'New Highlight — Admin'}
    >
      <div className="max-w-2xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-4xl tracking-wide uppercase text-text">
            {isEdit ? 'Edit Highlight' : 'Add Highlight'}
          </h1>
          <Button
            variant="secondary"
            onClick={() => runIfSavedOrConfirm(() => navigate(`${adminBase}/highlights`))}
            className="min-h-[44px]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Highlights
          </Button>
        </div>

        {isEdit && highlightQuery.isLoading ? (
          <Skeleton className="h-72 w-full" label="Loading highlight details" />
        ) : isEdit && highlightQuery.isError ? (
          <ErrorState
            message="Could not load this highlight right now."
            onRetry={() => void highlightQuery.refetch()}
          />
        ) : (
          <HighlightFormBody
            key={highlightQuery.data?.id ?? 'new'}
            existing={isEdit ? (highlightQuery.data ?? null) : null}
          />
        )}
      </div>
    </AdminLayout>
  );
}
