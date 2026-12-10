import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft } from 'lucide-react';
import { useId, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { ADMIN_INPUT_CLASSES, FormField } from '../../components/admin/FormControls';
import { ImageUploadField } from '../../components/admin/ImageUploadField';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ErrorState } from '../../components/ui/ErrorState';
import { Skeleton } from '../../components/ui/Skeleton';
import { useAdminGearItem, useSaveAdminGearItem } from '../../hooks/useAdminApi';
import { useToast } from '../../hooks/useToast';
import { useUnsavedChanges, useUnsavedChangesGuard } from '../../hooks/useUnsavedChanges';
import {
  CONTENT_LIMITS,
  gearFormSchema,
  PLACEHOLDER_IMAGE_PATHS,
  type AdminGearRecord,
  type GearFormValues,
} from '../../lib/adminContentSchemas';
import { ApiError, filterKnownFieldErrors } from '../../lib/api';
import { clientEnv } from '../../lib/env';

const KNOWN_GEAR_FIELDS = [
  'name',
  'description',
  'priceInr',
  'imageUrl',
  'isAvailable',
  'isActive',
] as const;

function GearFormBody({ existing }: { existing: AdminGearRecord | null }) {
  const formId = useId();
  const adminBase = `/${clientEnv.adminPath}`;
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { setDirty, runIfSavedOrConfirm } = useUnsavedChanges();
  const saveMutation = useSaveAdminGearItem(existing?.id);

  const [uploadingImage, setUploadingImage] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    control,
    register,
    handleSubmit,
    setValue,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<GearFormValues>({
    resolver: zodResolver(gearFormSchema),
    defaultValues: {
      name: existing?.name ?? '',
      description: existing?.description ?? '',
      priceInr: existing?.priceInr !== null && existing?.priceInr !== undefined ? String(existing.priceInr) : '',
      imageUrl: existing?.imageUrl ?? PLACEHOLDER_IMAGE_PATHS.gear,
      imagePublicId: existing?.imagePublicId ?? null,
      isAvailable: existing?.isAvailable ?? true,
      isActive: existing?.isActive ?? true,
    },
  });

  useUnsavedChangesGuard(isDirty);

  const nameValue = useWatch({ control, name: 'name' }) ?? '';
  const descValue = useWatch({ control, name: 'description' }) ?? '';
  const imageUrlValue = useWatch({ control, name: 'imageUrl' }) ?? PLACEHOLDER_IMAGE_PATHS.gear;
  const imagePublicIdValue = useWatch({ control, name: 'imagePublicId' }) ?? null;

  const onSubmit = async (values: GearFormValues) => {
    setFormError(null);
    const trimmedPrice = values.priceInr.trim();
    try {
      await saveMutation.mutateAsync({
        name: values.name.trim(),
        description: values.description.trim(),
        priceInr: trimmedPrice ? Number(trimmedPrice) : null,
        imageUrl: values.imageUrl.trim(),
        imagePublicId: values.imagePublicId,
        isAvailable: values.isAvailable,
        isActive: values.isActive,
      });
      setDirty(false);
      showToast('success', existing ? 'Gear item updated.' : 'Gear item created.');
      navigate(`${adminBase}/gear`);
    } catch (error) {
      if (error instanceof ApiError) {
        const mapped = filterKnownFieldErrors(error.fields, KNOWN_GEAR_FIELDS);
        for (const [field, message] of Object.entries(mapped)) {
          if (message) {
            setError(field as (typeof KNOWN_GEAR_FIELDS)[number], { type: 'server', message });
          }
        }
        setFormError(error.message);
      } else {
        setFormError('Unable to save gear item right now.');
      }
    }
  };

  const busy = isSubmitting || saveMutation.isPending || uploadingImage;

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
          label="Item Name"
          required
          counter={{ current: nameValue.trim().length, max: 100 }}
          error={errors.name?.message}
        >
          <input
            id={`${formId}-name`}
            type="text"
            maxLength={200}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? `${formId}-name-error` : undefined}
            className={ADMIN_INPUT_CLASSES}
            placeholder="e.g. Leather Sparring Gloves"
            {...register('name')}
          />
        </FormField>

        <FormField
          id={`${formId}-price`}
          label="Internal fee (not shown on the website)"
          hint="Optional internal reference in whole INR rupees; never displayed on the public website."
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
            placeholder="Optional"
            {...register('priceInr')}
          />
        </FormField>

        <FormField
          id={`${formId}-desc`}
          label="Description"
          required
          counter={{ current: descValue.trim().length, max: 600 }}
          error={errors.description?.message}
        >
          <textarea
            id={`${formId}-desc`}
            rows={4}
            maxLength={1200}
            aria-invalid={Boolean(errors.description)}
            aria-describedby={errors.description ? `${formId}-desc-error` : undefined}
            className={ADMIN_INPUT_CLASSES}
            placeholder="Sizing, material, and usage details..."
            {...register('description')}
          />
        </FormField>

        <ImageUploadField
          label="Product Image"
          required
          url={imageUrlValue}
          publicId={imagePublicIdValue}
          placeholderDefaultUrl={PLACEHOLDER_IMAGE_PATHS.gear}
          error={errors.imageUrl?.message}
          onUploadingChange={setUploadingImage}
          onChange={({ url, publicId }) => {
            setValue('imageUrl', url, { shouldDirty: true, shouldValidate: true });
            setValue('imagePublicId', publicId, { shouldDirty: true });
          }}
        />

        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <input
              id={`${formId}-available`}
              type="checkbox"
              className="h-5 w-5 rounded border-border bg-bg accent-accent"
              {...register('isAvailable')}
            />
            <label htmlFor={`${formId}-available`} className="text-sm font-medium text-text">
              Available in stock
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
            {busy ? 'Saving...' : existing ? 'Save Changes' : 'Create Gear Item'}
          </Button>
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => runIfSavedOrConfirm(() => navigate(`${adminBase}/gear`))}
            className="min-h-[44px]"
          >
            Cancel
          </Button>
        </div>
      </form>
    </Card>
  );
}

export function AdminGearFormPage({ adminEmail }: { adminEmail: string }) {
  const { id } = useParams<{ id: string }>();
  const adminBase = `/${clientEnv.adminPath}`;
  const navigate = useNavigate();
  const { runIfSavedOrConfirm } = useUnsavedChanges();
  const isEdit = Boolean(id);
  const gearQuery = useAdminGearItem(id);

  return (
    <AdminLayout
      adminEmail={adminEmail}
      pageTitle={isEdit ? 'Edit Gear Item — Admin' : 'Add Gear Item — Admin'}
    >
      <div className="max-w-2xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-4xl tracking-wide uppercase text-text">
            {isEdit ? 'Edit Gear Item' : 'Add Gear Item'}
          </h1>
          <Button
            variant="secondary"
            onClick={() => runIfSavedOrConfirm(() => navigate(`${adminBase}/gear`))}
            className="min-h-[44px]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Gear
          </Button>
        </div>

        {isEdit && gearQuery.isLoading ? (
          <Skeleton className="h-72 w-full" label="Loading gear item" />
        ) : isEdit && gearQuery.isError ? (
          <ErrorState
            message="Could not load this gear item right now."
            onRetry={() => void gearQuery.refetch()}
          />
        ) : (
          <GearFormBody
            key={gearQuery.data?.id ?? 'new'}
            existing={isEdit ? (gearQuery.data ?? null) : null}
          />
        )}
      </div>
    </AdminLayout>
  );
}
