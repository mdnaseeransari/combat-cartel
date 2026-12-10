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
import { ImageUploadField } from '../../components/admin/ImageUploadField';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ErrorState } from '../../components/ui/ErrorState';
import { Skeleton } from '../../components/ui/Skeleton';
import { useAdminTrainer, useSaveAdminTrainer } from '../../hooks/useAdminApi';
import { useToast } from '../../hooks/useToast';
import { useUnsavedChanges, useUnsavedChangesGuard } from '../../hooks/useUnsavedChanges';
import {
  CONTENT_LIMITS,
  PLACEHOLDER_IMAGE_PATHS,
  trainerFormSchema,
  type AdminTrainerRecord,
  type TrainerFormValues,
} from '../../lib/adminContentSchemas';
import { ApiError, filterKnownFieldErrors } from '../../lib/api';
import { clientEnv } from '../../lib/env';

const KNOWN_TRAINER_FIELDS = [
  'name',
  'title',
  'bio',
  'specialties',
  'achievements',
  'photoUrl',
  'isActive',
] as const;

function TrainerFormBody({ existing }: { existing: AdminTrainerRecord | null }) {
  const formId = useId();
  const adminBase = `/${clientEnv.adminPath}`;
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { setDirty, runIfSavedOrConfirm } = useUnsavedChanges();
  const saveMutation = useSaveAdminTrainer(existing?.id);

  const [uploadingImage, setUploadingImage] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    control,
    register,
    handleSubmit,
    setValue,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<TrainerFormValues>({
    resolver: zodResolver(trainerFormSchema),
    defaultValues: {
      name: existing?.name ?? '',
      title: existing?.title ?? '',
      bio: existing?.bio ?? '',
      specialties: existing?.specialties ?? [],
      achievements: existing?.achievements ?? [],
      photoUrl: existing?.photoUrl ?? PLACEHOLDER_IMAGE_PATHS.trainer,
      photoPublicId: existing?.photoPublicId ?? null,
      isActive: existing?.isActive ?? true,
    },
  });

  useUnsavedChangesGuard(isDirty);

  const nameValue = useWatch({ control, name: 'name' }) ?? '';
  const titleValue = useWatch({ control, name: 'title' }) ?? '';
  const bioValue = useWatch({ control, name: 'bio' }) ?? '';
  const specialtiesValue = useWatch({ control, name: 'specialties' }) ?? [];
  const achievementsValue = useWatch({ control, name: 'achievements' }) ?? [];
  const photoUrlValue = useWatch({ control, name: 'photoUrl' }) ?? PLACEHOLDER_IMAGE_PATHS.trainer;
  const photoPublicIdValue = useWatch({ control, name: 'photoPublicId' }) ?? null;

  const onSubmit = async (values: TrainerFormValues) => {
    setFormError(null);
    try {
      await saveMutation.mutateAsync({
        name: values.name.trim(),
        title: values.title.trim(),
        bio: values.bio.trim(),
        specialties: values.specialties,
        achievements: values.achievements,
        photoUrl: values.photoUrl.trim(),
        photoPublicId: values.photoPublicId,
        isActive: values.isActive,
      });
      setDirty(false);
      showToast('success', existing ? 'Trainer updated.' : 'Trainer created.');
      navigate(`${adminBase}/trainers`);
    } catch (error) {
      if (error instanceof ApiError) {
        const mapped = filterKnownFieldErrors(error.fields, KNOWN_TRAINER_FIELDS);
        for (const [field, message] of Object.entries(mapped)) {
          if (message) {
            setError(field as (typeof KNOWN_TRAINER_FIELDS)[number], { type: 'server', message });
          }
        }
        setFormError(error.message);
      } else {
        setFormError('Unable to save trainer right now.');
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

        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            id={`${formId}-name`}
            label="Full Name"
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
              placeholder="Coach name"
              {...register('name')}
            />
          </FormField>

          <FormField
            id={`${formId}-title`}
            label="Role / Title"
            required
            counter={{ current: titleValue.trim().length, max: 100 }}
            error={errors.title?.message}
          >
            <input
              id={`${formId}-title`}
              type="text"
              maxLength={200}
              aria-invalid={Boolean(errors.title)}
              aria-describedby={errors.title ? `${formId}-title-error` : undefined}
              className={ADMIN_INPUT_CLASSES}
              placeholder="e.g. Head Striking Coach"
              {...register('title')}
            />
          </FormField>
        </div>

        <FormField
          id={`${formId}-bio`}
          label="Bio"
          required
          counter={{ current: bioValue.trim().length, max: 1500 }}
          error={errors.bio?.message}
        >
          <textarea
            id={`${formId}-bio`}
            rows={4}
            maxLength={3000}
            aria-invalid={Boolean(errors.bio)}
            aria-describedby={errors.bio ? `${formId}-bio-error` : undefined}
            className={ADMIN_INPUT_CLASSES}
            placeholder="Coaching background and credentials..."
            {...register('bio')}
          />
        </FormField>

        <StringListEditor
          label="Specialties"
          itemLabel="specialty"
          items={specialtiesValue}
          maxItems={CONTENT_LIMITS.SPECIALTIES_MAX_COUNT}
          maxLength={CONTENT_LIMITS.SPECIALTY_MAX_LENGTH}
          placeholder="e.g. Muay Thai"
          error={errors.specialties?.message}
          onChange={(next) =>
            setValue('specialties', next, { shouldDirty: true, shouldValidate: true })
          }
        />

        <StringListEditor
          label="Achievements / titles"
          itemLabel="achievement"
          items={achievementsValue}
          maxItems={CONTENT_LIMITS.TRAINER_ACHIEVEMENTS_MAX_COUNT}
          maxLength={CONTENT_LIMITS.TRAINER_ACHIEVEMENT_MAX_LENGTH}
          placeholder="e.g. National Amateur MMA Gold"
          error={errors.achievements?.message}
          onChange={(next) =>
            setValue('achievements', next, { shouldDirty: true, shouldValidate: true })
          }
        />

        <ImageUploadField
          label="Trainer Photo"
          required
          url={photoUrlValue}
          publicId={photoPublicIdValue}
          placeholderDefaultUrl={PLACEHOLDER_IMAGE_PATHS.trainer}
          error={errors.photoUrl?.message}
          onUploadingChange={setUploadingImage}
          onChange={({ url, publicId }) => {
            setValue('photoUrl', url, { shouldDirty: true, shouldValidate: true });
            setValue('photoPublicId', publicId, { shouldDirty: true });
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
            {busy ? 'Saving...' : existing ? 'Save Changes' : 'Create Trainer'}
          </Button>
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => runIfSavedOrConfirm(() => navigate(`${adminBase}/trainers`))}
            className="min-h-[44px]"
          >
            Cancel
          </Button>
        </div>
      </form>
    </Card>
  );
}

export function AdminTrainerFormPage({ adminEmail }: { adminEmail: string }) {
  const { id } = useParams<{ id: string }>();
  const adminBase = `/${clientEnv.adminPath}`;
  const navigate = useNavigate();
  const { runIfSavedOrConfirm } = useUnsavedChanges();
  const isEdit = Boolean(id);
  const trainerQuery = useAdminTrainer(id);

  return (
    <AdminLayout
      adminEmail={adminEmail}
      pageTitle={isEdit ? 'Edit Trainer — Admin' : 'New Trainer — Admin'}
    >
      <div className="max-w-2xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-4xl tracking-wide uppercase text-text">
            {isEdit ? 'Edit Trainer' : 'Add Trainer'}
          </h1>
          <Button
            variant="secondary"
            onClick={() => runIfSavedOrConfirm(() => navigate(`${adminBase}/trainers`))}
            className="min-h-[44px]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Trainers
          </Button>
        </div>

        {isEdit && trainerQuery.isLoading ? (
          <Skeleton className="h-72 w-full" label="Loading trainer details" />
        ) : isEdit && trainerQuery.isError ? (
          <ErrorState
            message="Could not load this trainer right now."
            onRetry={() => void trainerQuery.refetch()}
          />
        ) : (
          <TrainerFormBody
            key={trainerQuery.data?.id ?? 'new'}
            existing={isEdit ? (trainerQuery.data ?? null) : null}
          />
        )}
      </div>
    </AdminLayout>
  );
}
