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
import { useAdminClass, useSaveAdminClass } from '../../hooks/useAdminApi';
import { useToast } from '../../hooks/useToast';
import { useUnsavedChanges, useUnsavedChangesGuard } from '../../hooks/useUnsavedChanges';
import {
  classFormSchema,
  PLACEHOLDER_IMAGE_PATHS,
  type AdminClassRecord,
  type ClassFormValues,
} from '../../lib/adminContentSchemas';
import { ApiError, filterKnownFieldErrors } from '../../lib/api';
import { clientEnv } from '../../lib/env';

const KNOWN_CLASS_FIELDS = ['name', 'description', 'imageUrl', 'isActive'] as const;

function ClassFormBody({ existing }: { existing: AdminClassRecord | null }) {
  const formId = useId();
  const adminBase = `/${clientEnv.adminPath}`;
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { setDirty, runIfSavedOrConfirm } = useUnsavedChanges();
  const saveMutation = useSaveAdminClass(existing?.id);

  const [uploadingImage, setUploadingImage] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    control,
    register,
    handleSubmit,
    setValue,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ClassFormValues>({
    resolver: zodResolver(classFormSchema),
    defaultValues: {
      name: existing?.name ?? '',
      description: existing?.description ?? '',
      imageUrl: existing?.imageUrl ?? PLACEHOLDER_IMAGE_PATHS.class,
      imagePublicId: existing?.imagePublicId ?? null,
      isActive: existing?.isActive ?? true,
    },
  });

  useUnsavedChangesGuard(isDirty);

  const nameValue = useWatch({ control, name: 'name' }) ?? '';
  const descValue = useWatch({ control, name: 'description' }) ?? '';
  const imageUrlValue = useWatch({ control, name: 'imageUrl' }) ?? PLACEHOLDER_IMAGE_PATHS.class;
  const imagePublicIdValue = useWatch({ control, name: 'imagePublicId' }) ?? null;

  const onSubmit = async (values: ClassFormValues) => {
    setFormError(null);
    try {
      await saveMutation.mutateAsync({
        name: values.name.trim(),
        description: values.description.trim(),
        imageUrl: values.imageUrl.trim(),
        imagePublicId: values.imagePublicId,
        isActive: values.isActive,
      });
      setDirty(false);
      showToast('success', existing ? 'Class updated.' : 'Class created.');
      navigate(`${adminBase}/classes`);
    } catch (error) {
      if (error instanceof ApiError) {
        const mapped = filterKnownFieldErrors(error.fields, KNOWN_CLASS_FIELDS);
        for (const [field, message] of Object.entries(mapped)) {
          if (message) {
            setError(field as (typeof KNOWN_CLASS_FIELDS)[number], { type: 'server', message });
          }
        }
        setFormError(error.message);
      } else {
        setFormError('Unable to save class right now.');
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

        {existing ? (
          <div className="rounded-lg border border-border bg-bg px-3.5 py-2.5 text-xs text-text-muted">
            Public URL slug (auto-generated):{' '}
            <code className="text-text">{existing.slug}</code>
          </div>
        ) : null}

        <FormField
          id={`${formId}-name`}
          label="Class Name"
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
            placeholder="e.g. MMA Fundamentals"
            {...register('name')}
          />
        </FormField>

        <FormField
          id={`${formId}-desc`}
          label="Description"
          required
          counter={{ current: descValue.trim().length, max: 1000 }}
          error={errors.description?.message}
        >
          <textarea
            id={`${formId}-desc`}
            rows={4}
            maxLength={2000}
            aria-invalid={Boolean(errors.description)}
            aria-describedby={errors.description ? `${formId}-desc-error` : undefined}
            className={ADMIN_INPUT_CLASSES}
            placeholder="What members learn in this class..."
            {...register('description')}
          />
        </FormField>

        <ImageUploadField
          label="Class Image"
          required
          url={imageUrlValue}
          publicId={imagePublicIdValue}
          placeholderDefaultUrl={PLACEHOLDER_IMAGE_PATHS.class}
          error={errors.imageUrl?.message}
          onUploadingChange={setUploadingImage}
          onChange={({ url, publicId }) => {
            setValue('imageUrl', url, { shouldDirty: true, shouldValidate: true });
            setValue('imagePublicId', publicId, { shouldDirty: true });
          }}
        />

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
            {busy ? 'Saving...' : existing ? 'Save Changes' : 'Create Class'}
          </Button>
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => runIfSavedOrConfirm(() => navigate(`${adminBase}/classes`))}
            className="min-h-[44px]"
          >
            Cancel
          </Button>
        </div>
      </form>
    </Card>
  );
}

export function AdminClassFormPage({ adminEmail }: { adminEmail: string }) {
  const { id } = useParams<{ id: string }>();
  const adminBase = `/${clientEnv.adminPath}`;
  const navigate = useNavigate();
  const { runIfSavedOrConfirm } = useUnsavedChanges();
  const isEdit = Boolean(id);
  const classQuery = useAdminClass(id);

  return (
    <AdminLayout
      adminEmail={adminEmail}
      pageTitle={isEdit ? 'Edit Class — Admin' : 'New Class — Admin'}
    >
      <div className="max-w-2xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-4xl tracking-wide uppercase text-text">
            {isEdit ? 'Edit Class' : 'Add Class'}
          </h1>
          <Button
            variant="secondary"
            onClick={() => runIfSavedOrConfirm(() => navigate(`${adminBase}/classes`))}
            className="min-h-[44px]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Classes
          </Button>
        </div>

        {isEdit && classQuery.isLoading ? (
          <Skeleton className="h-72 w-full" label="Loading class details" />
        ) : isEdit && classQuery.isError ? (
          <ErrorState
            message="Could not load this class right now."
            onRetry={() => void classQuery.refetch()}
          />
        ) : (
          <ClassFormBody
            key={classQuery.data?.id ?? 'new'}
            existing={isEdit ? (classQuery.data ?? null) : null}
          />
        )}
      </div>
    </AdminLayout>
  );
}
