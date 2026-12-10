import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft } from 'lucide-react';
import { useId, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { AdminLayout } from '../../components/admin/AdminLayout';
import {
  ADMIN_INPUT_CLASSES,
  FormField,
  StringListEditor,
} from '../../components/admin/FormControls';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ErrorState } from '../../components/ui/ErrorState';
import { Skeleton } from '../../components/ui/Skeleton';
import { useAdminPricingPlan, useSaveAdminPricingPlan } from '../../hooks/useAdminApi';
import { useToast } from '../../hooks/useToast';
import { useUnsavedChanges, useUnsavedChangesGuard } from '../../hooks/useUnsavedChanges';
import {
  CONTENT_LIMITS,
  pricingFormSchema,
  type AdminPricingRecord,
  type PricingFormValues,
} from '../../lib/adminContentSchemas';
import { ApiError, filterKnownFieldErrors } from '../../lib/api';
import { clientEnv } from '../../lib/env';

const KNOWN_PRICING_FIELDS = [
  'name',
  'priceInr',
  'periodLabel',
  'description',
  'features',
  'isHighlighted',
  'isActive',
] as const;

function PricingFormBody({ existing }: { existing: AdminPricingRecord | null }) {
  const formId = useId();
  const adminBase = `/${clientEnv.adminPath}`;
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { setDirty, runIfSavedOrConfirm } = useUnsavedChanges();
  const saveMutation = useSaveAdminPricingPlan(existing?.id);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    control,
    register,
    handleSubmit,
    setValue,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<PricingFormValues>({
    resolver: zodResolver(pricingFormSchema),
    defaultValues: {
      name: existing?.name ?? '',
      priceInr: existing ? String(existing.priceInr) : '',
      periodLabel: existing?.periodLabel ?? '',
      description: existing?.description ?? '',
      features: existing?.features ?? [],
      isHighlighted: existing?.isHighlighted ?? false,
      isActive: existing?.isActive ?? true,
    },
  });

  useUnsavedChangesGuard(isDirty);

  const nameValue = useWatch({ control, name: 'name' }) ?? '';
  const periodValue = useWatch({ control, name: 'periodLabel' }) ?? '';
  const descValue = useWatch({ control, name: 'description' }) ?? '';
  const featuresValue = useWatch({ control, name: 'features' }) ?? [];

  const onSubmit = async (values: PricingFormValues) => {
    setFormError(null);
    try {
      await saveMutation.mutateAsync({
        name: values.name.trim(),
        priceInr: Number(values.priceInr.trim()),
        periodLabel: values.periodLabel.trim(),
        description: values.description.trim(),
        features: values.features,
        isHighlighted: values.isHighlighted,
        isActive: values.isActive,
      });
      setDirty(false);
      showToast('success', existing ? 'Pricing plan updated.' : 'Pricing plan created.');
      navigate(`${adminBase}/pricing`);
    } catch (error) {
      if (error instanceof ApiError) {
        const mapped = filterKnownFieldErrors(error.fields, KNOWN_PRICING_FIELDS);
        for (const [field, message] of Object.entries(mapped)) {
          if (message) {
            setError(field as (typeof KNOWN_PRICING_FIELDS)[number], { type: 'server', message });
          }
        }
        setFormError(error.message);
      } else {
        setFormError('Unable to save pricing plan right now.');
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
          id={`${formId}-name`}
          label="Plan Name"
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
            placeholder="e.g. Unlimited All Access"
            {...register('name')}
          />
        </FormField>

        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            id={`${formId}-price`}
            label="Internal fee (not shown on the website)"
            required
            hint="Enter whole INR rupees for internal reference only; never displayed publicly."
            error={errors.priceInr?.message}
          >
            <input
              id={`${formId}-price`}
              type="number"
              min={1}
              max={CONTENT_LIMITS.PRICE_MAX_INR}
              step={1}
              inputMode="numeric"
              aria-invalid={Boolean(errors.priceInr)}
              aria-describedby={errors.priceInr ? `${formId}-price-error` : `${formId}-price-hint`}
              className={ADMIN_INPUT_CLASSES}
              {...register('priceInr')}
            />
          </FormField>

          <FormField
            id={`${formId}-period`}
            label="Period Label"
            required
            counter={{ current: periodValue.trim().length, max: 40 }}
            error={errors.periodLabel?.message}
          >
            <input
              id={`${formId}-period`}
              type="text"
              maxLength={80}
              aria-invalid={Boolean(errors.periodLabel)}
              aria-describedby={errors.periodLabel ? `${formId}-period-error` : undefined}
              className={ADMIN_INPUT_CLASSES}
              placeholder="e.g. per month"
              {...register('periodLabel')}
            />
          </FormField>
        </div>

        <FormField
          id={`${formId}-desc`}
          label="Description"
          required
          counter={{ current: descValue.trim().length, max: 400 }}
          error={errors.description?.message}
        >
          <textarea
            id={`${formId}-desc`}
            rows={3}
            maxLength={800}
            aria-invalid={Boolean(errors.description)}
            aria-describedby={errors.description ? `${formId}-desc-error` : undefined}
            className={ADMIN_INPUT_CLASSES}
            placeholder="Who this membership plan is best for..."
            {...register('description')}
          />
        </FormField>

        <StringListEditor
          label="Included Features"
          itemLabel="feature"
          items={featuresValue}
          maxItems={CONTENT_LIMITS.FEATURES_MAX_COUNT}
          maxLength={CONTENT_LIMITS.FEATURE_MAX_LENGTH}
          placeholder="e.g. Access to all striking and grappling classes"
          error={errors.features?.message}
          onChange={(next) =>
            setValue('features', next, { shouldDirty: true, shouldValidate: true })
          }
        />

        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <input
              id={`${formId}-highlight`}
              type="checkbox"
              className="h-5 w-5 rounded border-border bg-bg accent-accent"
              {...register('isHighlighted')}
            />
            <label htmlFor={`${formId}-highlight`} className="text-sm font-medium text-text">
              Highlight this plan
            </label>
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
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <Button type="submit" disabled={busy} className="min-h-[44px]">
            {busy ? 'Saving...' : existing ? 'Save Changes' : 'Create Plan'}
          </Button>
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => runIfSavedOrConfirm(() => navigate(`${adminBase}/pricing`))}
            className="min-h-[44px]"
          >
            Cancel
          </Button>
        </div>
      </form>
    </Card>
  );
}

export function AdminPricingFormPage({ adminEmail }: { adminEmail: string }) {
  const { id } = useParams<{ id: string }>();
  const adminBase = `/${clientEnv.adminPath}`;
  const navigate = useNavigate();
  const { runIfSavedOrConfirm } = useUnsavedChanges();
  const isEdit = Boolean(id);
  const planQuery = useAdminPricingPlan(id);

  return (
    <AdminLayout
      adminEmail={adminEmail}
      pageTitle={isEdit ? 'Edit Plan — Admin' : 'New Plan — Admin'}
    >
      <div className="max-w-2xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-4xl tracking-wide uppercase text-text">
            {isEdit ? 'Edit Plan' : 'Add Plan'}
          </h1>
          <Button
            variant="secondary"
            onClick={() => runIfSavedOrConfirm(() => navigate(`${adminBase}/pricing`))}
            className="min-h-[44px]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Pricing
          </Button>
        </div>

        {isEdit && planQuery.isLoading ? (
          <Skeleton className="h-72 w-full" label="Loading pricing plan" />
        ) : isEdit && planQuery.isError ? (
          <ErrorState
            message="Could not load this pricing plan right now."
            onRetry={() => void planQuery.refetch()}
          />
        ) : (
          <PricingFormBody
            key={planQuery.data?.id ?? 'new'}
            existing={isEdit ? (planQuery.data ?? null) : null}
          />
        )}
      </div>
    </AdminLayout>
  );
}
