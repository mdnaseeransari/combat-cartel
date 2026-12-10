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
import { useAdminTestimonial, useSaveAdminTestimonial } from '../../hooks/useAdminApi';
import { useToast } from '../../hooks/useToast';
import { useUnsavedChanges, useUnsavedChangesGuard } from '../../hooks/useUnsavedChanges';
import {
  testimonialFormSchema,
  type AdminTestimonialRecord,
  type TestimonialFormValues,
} from '../../lib/adminContentSchemas';
import { ApiError, filterKnownFieldErrors } from '../../lib/api';
import { clientEnv } from '../../lib/env';

const KNOWN_TESTIMONIAL_FIELDS = ['name', 'detail', 'quote', 'isActive'] as const;

function TestimonialFormBody({ existing }: { existing: AdminTestimonialRecord | null }) {
  const formId = useId();
  const adminBase = `/${clientEnv.adminPath}`;
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { setDirty, runIfSavedOrConfirm } = useUnsavedChanges();
  const saveMutation = useSaveAdminTestimonial(existing?.id);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    control,
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<TestimonialFormValues>({
    resolver: zodResolver(testimonialFormSchema),
    defaultValues: {
      name: existing?.name ?? '',
      detail: existing?.detail ?? '',
      quote: existing?.quote ?? '',
      isActive: existing?.isActive ?? true,
    },
  });

  useUnsavedChangesGuard(isDirty);

  const nameValue = useWatch({ control, name: 'name' }) ?? '';
  const detailValue = useWatch({ control, name: 'detail' }) ?? '';
  const quoteValue = useWatch({ control, name: 'quote' }) ?? '';

  const onSubmit = async (values: TestimonialFormValues) => {
    setFormError(null);
    const trimmedDetail = values.detail.trim();
    try {
      await saveMutation.mutateAsync({
        name: values.name.trim(),
        detail: trimmedDetail.length > 0 ? trimmedDetail : null,
        quote: values.quote.trim(),
        isActive: values.isActive,
      });
      setDirty(false);
      showToast('success', existing ? 'Testimonial updated.' : 'Testimonial created.');
      navigate(`${adminBase}/testimonials`);
    } catch (error) {
      if (error instanceof ApiError) {
        const mapped = filterKnownFieldErrors(error.fields, KNOWN_TESTIMONIAL_FIELDS);
        for (const [field, message] of Object.entries(mapped)) {
          if (message) {
            setError(field as (typeof KNOWN_TESTIMONIAL_FIELDS)[number], {
              type: 'server',
              message,
            });
          }
        }
        setFormError(error.message);
      } else {
        setFormError('Unable to save testimonial right now.');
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
            id={`${formId}-name`}
            label="Member Name"
            required
            counter={{ current: nameValue.trim().length, max: 80 }}
            error={errors.name?.message}
          >
            <input
              id={`${formId}-name`}
              type="text"
              maxLength={160}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? `${formId}-name-error` : undefined}
              className={ADMIN_INPUT_CLASSES}
              placeholder="e.g. Rohan Verma"
              {...register('name')}
            />
          </FormField>

          <FormField
            id={`${formId}-detail`}
            label="Detail (optional)"
            counter={{ current: detailValue.trim().length, max: 80 }}
            error={errors.detail?.message}
          >
            <input
              id={`${formId}-detail`}
              type="text"
              maxLength={160}
              aria-invalid={Boolean(errors.detail)}
              aria-describedby={errors.detail ? `${formId}-detail-error` : undefined}
              className={ADMIN_INPUT_CLASSES}
              placeholder="e.g. Member since 2024"
              {...register('detail')}
            />
          </FormField>
        </div>

        <FormField
          id={`${formId}-quote`}
          label="Quote"
          required
          counter={{ current: quoteValue.trim().length, max: 600 }}
          error={errors.quote?.message}
        >
          <textarea
            id={`${formId}-quote`}
            rows={4}
            maxLength={1200}
            aria-invalid={Boolean(errors.quote)}
            aria-describedby={errors.quote ? `${formId}-quote-error` : undefined}
            className={ADMIN_INPUT_CLASSES}
            placeholder="Member feedback shared on Home & About..."
            {...register('quote')}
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
            {busy ? 'Saving...' : existing ? 'Save Changes' : 'Create Testimonial'}
          </Button>
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => runIfSavedOrConfirm(() => navigate(`${adminBase}/testimonials`))}
            className="min-h-[44px]"
          >
            Cancel
          </Button>
        </div>
      </form>
    </Card>
  );
}

export function AdminTestimonialFormPage({ adminEmail }: { adminEmail: string }) {
  const { id } = useParams<{ id: string }>();
  const adminBase = `/${clientEnv.adminPath}`;
  const navigate = useNavigate();
  const { runIfSavedOrConfirm } = useUnsavedChanges();
  const isEdit = Boolean(id);
  const testimonialQuery = useAdminTestimonial(id);

  return (
    <AdminLayout
      adminEmail={adminEmail}
      pageTitle={isEdit ? 'Edit Testimonial — Admin' : 'New Testimonial — Admin'}
    >
      <div className="max-w-2xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-4xl tracking-wide uppercase text-text">
            {isEdit ? 'Edit Testimonial' : 'Add Testimonial'}
          </h1>
          <Button
            variant="secondary"
            onClick={() => runIfSavedOrConfirm(() => navigate(`${adminBase}/testimonials`))}
            className="min-h-[44px]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Testimonials
          </Button>
        </div>

        {isEdit && testimonialQuery.isLoading ? (
          <Skeleton className="h-72 w-full" label="Loading testimonial details" />
        ) : isEdit && testimonialQuery.isError ? (
          <ErrorState
            message="Could not load this testimonial right now."
            onRetry={() => void testimonialQuery.refetch()}
          />
        ) : (
          <TestimonialFormBody
            key={testimonialQuery.data?.id ?? 'new'}
            existing={isEdit ? (testimonialQuery.data ?? null) : null}
          />
        )}
      </div>
    </AdminLayout>
  );
}
