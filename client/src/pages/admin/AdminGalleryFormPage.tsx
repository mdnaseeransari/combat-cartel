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
import { useAdminGalleryImage, useSaveAdminGalleryImage } from '../../hooks/useAdminApi';
import { useToast } from '../../hooks/useToast';
import { useUnsavedChanges, useUnsavedChangesGuard } from '../../hooks/useUnsavedChanges';
import {
  galleryFormSchema,
  type AdminGalleryRecord,
  type GalleryFormValues,
} from '../../lib/adminContentSchemas';
import { ApiError, filterKnownFieldErrors } from '../../lib/api';
import { clientEnv } from '../../lib/env';

const KNOWN_GALLERY_FIELDS = ['url', 'caption', 'isActive'] as const;

function GalleryFormBody({ existing }: { existing: AdminGalleryRecord | null }) {
  const formId = useId();
  const adminBase = `/${clientEnv.adminPath}`;
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { setDirty, runIfSavedOrConfirm } = useUnsavedChanges();
  const saveMutation = useSaveAdminGalleryImage(existing?.id);

  const [uploadingImage, setUploadingImage] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    control,
    register,
    handleSubmit,
    setValue,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<GalleryFormValues>({
    resolver: zodResolver(galleryFormSchema),
    defaultValues: {
      url: existing?.url ?? '',
      publicId: existing?.publicId ?? null,
      caption: existing?.caption ?? '',
      isActive: existing?.isActive ?? true,
    },
  });

  useUnsavedChangesGuard(isDirty);

  const urlValue = useWatch({ control, name: 'url' }) ?? '';
  const publicIdValue = useWatch({ control, name: 'publicId' }) ?? null;
  const captionValue = useWatch({ control, name: 'caption' }) ?? '';

  const onSubmit = async (values: GalleryFormValues) => {
    setFormError(null);
    try {
      await saveMutation.mutateAsync({
        url: values.url.trim(),
        publicId: values.publicId,
        caption: values.caption.trim(),
        isActive: values.isActive,
      });
      setDirty(false);
      showToast('success', existing ? 'Gallery photo updated.' : 'Gallery photo added.');
      navigate(`${adminBase}/gallery`);
    } catch (error) {
      if (error instanceof ApiError) {
        const mapped = filterKnownFieldErrors(error.fields, KNOWN_GALLERY_FIELDS);
        for (const [field, message] of Object.entries(mapped)) {
          if (message) {
            setError(field as (typeof KNOWN_GALLERY_FIELDS)[number], { type: 'server', message });
          }
        }
        setFormError(error.message);
      } else {
        setFormError('Unable to save gallery photo right now.');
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

        <ImageUploadField
          label="Photo"
          required
          url={urlValue}
          publicId={publicIdValue}
          placeholderDefaultUrl={null}
          hint="Required — upload a JPEG, PNG, or WebP photo up to 5 MB."
          error={errors.url?.message}
          onUploadingChange={setUploadingImage}
          onChange={({ url, publicId }) => {
            setValue('url', url, { shouldDirty: true, shouldValidate: true });
            setValue('publicId', publicId, { shouldDirty: true });
          }}
        />

        <FormField
          id={`${formId}-caption`}
          label="Caption & Image Description (Alt Text)"
          required
          hint="Used as the photo caption and accessible alt description on the public gallery."
          counter={{ current: captionValue.trim().length, max: 200 }}
          error={errors.caption?.message}
        >
          <input
            id={`${formId}-caption`}
            type="text"
            maxLength={400}
            aria-invalid={Boolean(errors.caption)}
            aria-describedby={
              errors.caption ? `${formId}-caption-error` : `${formId}-caption-hint`
            }
            className={ADMIN_INPUT_CLASSES}
            placeholder="e.g. Evening Muay Thai pad work session"
            {...register('caption')}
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
            {busy ? 'Saving...' : existing ? 'Save Changes' : 'Add Photo'}
          </Button>
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => runIfSavedOrConfirm(() => navigate(`${adminBase}/gallery`))}
            className="min-h-[44px]"
          >
            Cancel
          </Button>
        </div>
      </form>
    </Card>
  );
}

export function AdminGalleryFormPage({ adminEmail }: { adminEmail: string }) {
  const { id } = useParams<{ id: string }>();
  const adminBase = `/${clientEnv.adminPath}`;
  const navigate = useNavigate();
  const { runIfSavedOrConfirm } = useUnsavedChanges();
  const isEdit = Boolean(id);
  const galleryQuery = useAdminGalleryImage(id);

  return (
    <AdminLayout
      adminEmail={adminEmail}
      pageTitle={isEdit ? 'Edit Photo — Admin' : 'Add Photo — Admin'}
    >
      <div className="max-w-2xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-4xl tracking-wide uppercase text-text">
            {isEdit ? 'Edit Gallery Photo' : 'Add Gallery Photo'}
          </h1>
          <Button
            variant="secondary"
            onClick={() => runIfSavedOrConfirm(() => navigate(`${adminBase}/gallery`))}
            className="min-h-[44px]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Gallery
          </Button>
        </div>

        {isEdit && galleryQuery.isLoading ? (
          <Skeleton className="h-72 w-full" label="Loading photo details" />
        ) : isEdit && galleryQuery.isError ? (
          <ErrorState
            message="Could not load this gallery photo right now."
            onRetry={() => void galleryQuery.refetch()}
          />
        ) : (
          <GalleryFormBody
            key={galleryQuery.data?.id ?? 'new'}
            existing={isEdit ? (galleryQuery.data ?? null) : null}
          />
        )}
      </div>
    </AdminLayout>
  );
}
