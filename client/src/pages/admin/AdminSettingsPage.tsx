import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { useId, useState } from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { AdminLayout } from '../../components/admin/AdminLayout';
import {
  ADMIN_INPUT_CLASSES,
  FormField,
  PublicSyncNote,
} from '../../components/admin/FormControls';
import { ImageUploadField } from '../../components/admin/ImageUploadField';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ErrorState } from '../../components/ui/ErrorState';
import { Skeleton } from '../../components/ui/Skeleton';
import { useAdminSettings, useUpdateAdminSettings } from '../../hooks/useAdminApi';
import { useToast } from '../../hooks/useToast';
import { useUnsavedChanges, useUnsavedChangesGuard } from '../../hooks/useUnsavedChanges';
import {
  CONTENT_LIMITS,
  OPENING_HOUR_DAYS,
  PLACEHOLDER_IMAGE_PATHS,
  siteSettingsFormSchema,
  type AdminSiteSettingRecord,
  type OpeningHourFormEntry,
  type SiteSettingsFormValues,
} from '../../lib/adminContentSchemas';
import { ApiError, filterKnownFieldErrors } from '../../lib/api';

const KNOWN_SETTINGS_FIELDS = [
  'gymName',
  'tagline',
  'heroTitle',
  'heroSubtitle',
  'aboutText',
  'phone',
  'whatsappNumber',
  'email',
  'address',
  'mapEmbedUrl',
  'instagramUrl',
  'facebookUrl',
  'youtubeUrl',
  'openingHours',
  'stats',
  'heroImageUrl',
] as const;

function buildNormalizedOpeningHours(
  existing: AdminSiteSettingRecord['openingHours'],
): OpeningHourFormEntry[] {
  const byDay = new Map(existing.map((entry) => [entry.day, entry]));
  return OPENING_HOUR_DAYS.map((day) => {
    const match = byDay.get(day);
    return (
      match ?? {
        day,
        open: '06:00',
        close: '21:00',
        isClosed: false,
      }
    );
  });
}

function toSettingsFormDefaults(record: AdminSiteSettingRecord): SiteSettingsFormValues {
  return {
    gymName: record.gymName,
    tagline: record.tagline,
    heroTitle: record.heroTitle,
    heroSubtitle: record.heroSubtitle,
    aboutText: record.aboutText,
    phone: record.phone,
    whatsappNumber: record.whatsappNumber,
    email: record.email ?? '',
    address: record.address,
    mapEmbedUrl: record.mapEmbedUrl ?? '',
    instagramUrl: record.instagramUrl ?? '',
    facebookUrl: record.facebookUrl ?? '',
    youtubeUrl: record.youtubeUrl ?? '',
    openingHours: buildNormalizedOpeningHours(record.openingHours),
    stats: record.stats.map((s) => ({
      label: s.label,
      value: String(s.value),
      suffix: s.suffix ?? '',
    })),
    heroImageUrl: record.heroImageUrl || PLACEHOLDER_IMAGE_PATHS.hero,
    heroImagePublicId: record.heroImagePublicId ?? null,
  };
}

function SettingsFormBody({ existing }: { existing: AdminSiteSettingRecord }) {
  const formId = useId();
  const { showToast } = useToast();
  const { setDirty } = useUnsavedChanges();
  const updateMutation = useUpdateAdminSettings();

  const [uploadingImage, setUploadingImage] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState(false);

  const {
    control,
    register,
    handleSubmit,
    setValue,
    setError,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<SiteSettingsFormValues>({
    resolver: zodResolver(siteSettingsFormSchema),
    defaultValues: toSettingsFormDefaults(existing),
  });

  useUnsavedChangesGuard(isDirty);

  const {
    fields: statFields,
    append: appendStat,
    remove: removeStat,
  } = useFieldArray({ control, name: 'stats' });

  const openingHoursValues = useWatch({ control, name: 'openingHours' }) ?? [];
  const heroImageUrlValue =
    useWatch({ control, name: 'heroImageUrl' }) ?? PLACEHOLDER_IMAGE_PATHS.hero;
  const heroImagePublicIdValue = useWatch({ control, name: 'heroImagePublicId' }) ?? null;
  const aboutValue = useWatch({ control, name: 'aboutText' }) ?? '';

  const onSubmit = async (values: SiteSettingsFormValues) => {
    setFormError(null);
    setSavedBanner(false);

    try {
      const updated = await updateMutation.mutateAsync({
        gymName: values.gymName.trim(),
        tagline: values.tagline.trim(),
        heroTitle: values.heroTitle.trim(),
        heroSubtitle: values.heroSubtitle.trim(),
        aboutText: values.aboutText.trim(),
        phone: values.phone.trim(),
        whatsappNumber: values.whatsappNumber.trim(),
        email: values.email.trim().toLowerCase() || null,
        address: values.address.trim(),
        mapEmbedUrl: values.mapEmbedUrl.trim() || null,
        instagramUrl: values.instagramUrl.trim() || null,
        facebookUrl: values.facebookUrl.trim() || null,
        youtubeUrl: values.youtubeUrl.trim() || null,
        openingHours: values.openingHours.map((entry) => ({
          day: entry.day,
          open: entry.open.trim(),
          close: entry.close.trim(),
          isClosed: entry.isClosed,
        })),
        stats: values.stats.map((stat) => {
          const cleanSuffix = stat.suffix.trim();
          return cleanSuffix
            ? { label: stat.label.trim(), value: stat.value.trim(), suffix: cleanSuffix }
            : { label: stat.label.trim(), value: stat.value.trim() };
        }),
        heroImageUrl: values.heroImageUrl.trim(),
        heroImagePublicId: values.heroImagePublicId,
      });
      reset(toSettingsFormDefaults(updated));
      setDirty(false);
      setSavedBanner(true);
      showToast('success', 'Site settings saved.');
    } catch (error) {
      if (error instanceof ApiError) {
        const mapped = filterKnownFieldErrors(error.fields, KNOWN_SETTINGS_FIELDS);
        for (const [field, message] of Object.entries(mapped)) {
          if (message) {
            setError(field as (typeof KNOWN_SETTINGS_FIELDS)[number], { type: 'server', message });
          }
        }
        setFormError(error.message);
      } else {
        setFormError('Unable to save settings right now.');
      }
    }
  };

  const busy = isSubmitting || updateMutation.isPending || uploadingImage;

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-8">
      {savedBanner ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-primary/60 bg-surface-elevated p-4 text-sm text-text"
        >
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
          <span>Settings saved cleanly. Updates appear on the public site within a minute.</span>
        </div>
      ) : null}

      {formError ? (
        <div
          role="alert"
          className="rounded-lg border border-accent/60 bg-surface-elevated p-4 text-sm font-medium text-accent"
        >
          {formError}
        </div>
      ) : null}

      {/* Gym section */}
      <Card className="space-y-5">
        <h2 className="font-display text-2xl tracking-wide uppercase text-text">Gym Identity</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            id={`${formId}-gymName`}
            label="Gym Name"
            required
            error={errors.gymName?.message}
          >
            <input
              id={`${formId}-gymName`}
              type="text"
              maxLength={200}
              aria-invalid={Boolean(errors.gymName)}
              aria-describedby={errors.gymName ? `${formId}-gymName-error` : undefined}
              className={ADMIN_INPUT_CLASSES}
              {...register('gymName')}
            />
          </FormField>

          <FormField
            id={`${formId}-tagline`}
            label="Tagline"
            required
            error={errors.tagline?.message}
          >
            <input
              id={`${formId}-tagline`}
              type="text"
              maxLength={320}
              aria-invalid={Boolean(errors.tagline)}
              aria-describedby={errors.tagline ? `${formId}-tagline-error` : undefined}
              className={ADMIN_INPUT_CLASSES}
              {...register('tagline')}
            />
          </FormField>
        </div>
      </Card>

      {/* Home page hero */}
      <Card className="space-y-5">
        <h2 className="font-display text-2xl tracking-wide uppercase text-text">Home Page Hero</h2>
        <FormField
          id={`${formId}-heroTitle`}
          label="Hero Title"
          required
          error={errors.heroTitle?.message}
        >
          <input
            id={`${formId}-heroTitle`}
            type="text"
            maxLength={280}
            aria-invalid={Boolean(errors.heroTitle)}
            aria-describedby={errors.heroTitle ? `${formId}-heroTitle-error` : undefined}
            className={ADMIN_INPUT_CLASSES}
            {...register('heroTitle')}
          />
        </FormField>

        <FormField
          id={`${formId}-heroSubtitle`}
          label="Hero Subtitle"
          required
          error={errors.heroSubtitle?.message}
        >
          <textarea
            id={`${formId}-heroSubtitle`}
            rows={2}
            maxLength={560}
            aria-invalid={Boolean(errors.heroSubtitle)}
            aria-describedby={errors.heroSubtitle ? `${formId}-heroSubtitle-error` : undefined}
            className={ADMIN_INPUT_CLASSES}
            {...register('heroSubtitle')}
          />
        </FormField>

        <ImageUploadField
          label="Hero Image"
          required
          url={heroImageUrlValue}
          publicId={heroImagePublicIdValue}
          placeholderDefaultUrl={PLACEHOLDER_IMAGE_PATHS.hero}
          error={errors.heroImageUrl?.message}
          onUploadingChange={setUploadingImage}
          onChange={({ url, publicId }) => {
            setValue('heroImageUrl', url, { shouldDirty: true, shouldValidate: true });
            setValue('heroImagePublicId', publicId, { shouldDirty: true });
          }}
        />
      </Card>

      {/* About */}
      <Card className="space-y-5">
        <h2 className="font-display text-2xl tracking-wide uppercase text-text">About Text</h2>
        <FormField
          id={`${formId}-about`}
          label="About the Academy"
          required
          counter={{ current: aboutValue.trim().length, max: 3000 }}
          error={errors.aboutText?.message}
        >
          <textarea
            id={`${formId}-about`}
            rows={5}
            maxLength={6000}
            aria-invalid={Boolean(errors.aboutText)}
            aria-describedby={errors.aboutText ? `${formId}-about-error` : undefined}
            className={ADMIN_INPUT_CLASSES}
            {...register('aboutText')}
          />
        </FormField>
      </Card>

      {/* Contact */}
      <Card className="space-y-5">
        <h2 className="font-display text-2xl tracking-wide uppercase text-text">Contact Details</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            id={`${formId}-phone`}
            label="Phone Number"
            required
            error={errors.phone?.message}
          >
            <input
              id={`${formId}-phone`}
              type="text"
              maxLength={60}
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={errors.phone ? `${formId}-phone-error` : undefined}
              className={ADMIN_INPUT_CLASSES}
              {...register('phone')}
            />
          </FormField>

          <FormField
            id={`${formId}-wa`}
            label="WhatsApp Number (digits only with country code)"
            required
            hint="10 to 15 digits only, no + or spaces (e.g. country code + mobile digits)."
            error={errors.whatsappNumber?.message}
          >
            <input
              id={`${formId}-wa`}
              type="text"
              inputMode="numeric"
              maxLength={15}
              aria-invalid={Boolean(errors.whatsappNumber)}
              aria-describedby={errors.whatsappNumber ? `${formId}-wa-error` : `${formId}-wa-hint`}
              className={ADMIN_INPUT_CLASSES}
              {...register('whatsappNumber')}
            />
          </FormField>
        </div>

        <FormField
          id={`${formId}-email`}
          label="Public Email (optional)"
          error={errors.email?.message}
        >
          <input
            id={`${formId}-email`}
            type="email"
            maxLength={254}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? `${formId}-email-error` : undefined}
            className={ADMIN_INPUT_CLASSES}
            {...register('email')}
          />
        </FormField>

        <FormField
          id={`${formId}-address`}
          label="Academy Address"
          required
          error={errors.address?.message}
        >
          <textarea
            id={`${formId}-address`}
            rows={2}
            maxLength={600}
            aria-invalid={Boolean(errors.address)}
            aria-describedby={errors.address ? `${formId}-address-error` : undefined}
            className={ADMIN_INPUT_CLASSES}
            {...register('address')}
          />
        </FormField>
      </Card>

      {/* Opening Hours */}
      <Card className="space-y-4">
        <h2 className="font-display text-2xl tracking-wide uppercase text-text">Opening Hours</h2>
        <div className="divide-y divide-border">
          {openingHoursValues.map((entry, index) => {
            const dayError = errors.openingHours?.[index];
            return (
              <div
                key={entry.day}
                className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center justify-between gap-4 sm:w-48">
                  <span className="text-sm font-medium text-text">{entry.day}</span>
                  <label className="inline-flex items-center gap-2 text-xs text-text-muted cursor-pointer">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-border bg-bg accent-accent"
                      {...register(`openingHours.${index}.isClosed`)}
                    />
                    Closed
                  </label>
                </div>

                <div className="flex flex-1 flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor={`${formId}-oh-open-${index}`}
                      className="text-xs text-text-muted"
                    >
                      Open
                    </label>
                    <input
                      id={`${formId}-oh-open-${index}`}
                      type="time"
                      disabled={entry.isClosed}
                      className="min-h-[44px] rounded-md border border-border bg-bg px-2.5 py-1.5 text-sm text-text disabled:opacity-40"
                      {...register(`openingHours.${index}.open`)}
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor={`${formId}-oh-close-${index}`}
                      className="text-xs text-text-muted"
                    >
                      Close
                    </label>
                    <input
                      id={`${formId}-oh-close-${index}`}
                      type="time"
                      disabled={entry.isClosed}
                      className="min-h-[44px] rounded-md border border-border bg-bg px-2.5 py-1.5 text-sm text-text disabled:opacity-40"
                      {...register(`openingHours.${index}.close`)}
                    />
                  </div>
                  {dayError?.open?.message || dayError?.close?.message ? (
                    <p role="alert" className="text-xs text-accent">
                      {dayError.open?.message ?? dayError.close?.message}
                    </p>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Stats */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl tracking-wide uppercase text-text">Stats</h2>
            <p className="text-xs text-text-muted">
              Up to {CONTENT_LIMITS.STATS_MAX_COUNT} key academy numbers displayed on the site.
            </p>
          </div>
          <Button
            variant="secondary"
            disabled={statFields.length >= CONTENT_LIMITS.STATS_MAX_COUNT}
            onClick={() => appendStat({ label: '', value: '', suffix: '' })}
            className="min-h-[44px]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Stat
          </Button>
        </div>

        {statFields.length === 0 ? (
          <p className="text-xs text-text-muted">No stats configured.</p>
        ) : (
          <div className="space-y-4">
            {statFields.map((field, index) => {
              const rowErr = errors.stats?.[index];
              return (
                <div
                  key={field.id}
                  className="grid gap-3 rounded-lg border border-border bg-bg p-3.5 sm:grid-cols-12 sm:items-start"
                >
                  <div className="sm:col-span-5">
                    <FormField
                      id={`${formId}-stat-label-${index}`}
                      label="Label"
                      required
                      error={rowErr?.label?.message}
                    >
                      <input
                        id={`${formId}-stat-label-${index}`}
                        type="text"
                        maxLength={CONTENT_LIMITS.STAT_LABEL_MAX_LENGTH}
                        className={ADMIN_INPUT_CLASSES}
                        {...register(`stats.${index}.label`)}
                      />
                    </FormField>
                  </div>

                  <div className="sm:col-span-3">
                    <FormField
                      id={`${formId}-stat-value-${index}`}
                      label="Value"
                      required
                      error={rowErr?.value?.message}
                    >
                      <input
                        id={`${formId}-stat-value-${index}`}
                        type="text"
                        maxLength={CONTENT_LIMITS.STAT_VALUE_MAX_LENGTH}
                        className={ADMIN_INPUT_CLASSES}
                        {...register(`stats.${index}.value`)}
                      />
                    </FormField>
                  </div>

                  <div className="sm:col-span-3">
                    <FormField
                      id={`${formId}-stat-suffix-${index}`}
                      label="Suffix (optional)"
                      error={rowErr?.suffix?.message}
                    >
                      <input
                        id={`${formId}-stat-suffix-${index}`}
                        type="text"
                        maxLength={CONTENT_LIMITS.STAT_SUFFIX_MAX_LENGTH}
                        className={ADMIN_INPUT_CLASSES}
                        {...register(`stats.${index}.suffix`)}
                      />
                    </FormField>
                  </div>

                  <div className="flex sm:col-span-1 sm:justify-end sm:pt-7">
                    <button
                      type="button"
                      onClick={() => removeStat(index)}
                      aria-label={`Remove stat row ${index + 1}`}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-border bg-surface text-text-muted hover:border-accent hover:text-accent cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Social Links & Map Embed */}
      <Card className="space-y-5">
        <h2 className="font-display text-2xl tracking-wide uppercase text-text">
          Social Links &amp; Map
        </h2>
        <div className="grid gap-5 sm:grid-cols-3">
          <FormField
            id={`${formId}-ig`}
            label="Instagram URL (optional)"
            error={errors.instagramUrl?.message}
          >
            <input
              id={`${formId}-ig`}
              type="url"
              maxLength={CONTENT_LIMITS.URL_MAX_LENGTH}
              aria-invalid={Boolean(errors.instagramUrl)}
              aria-describedby={errors.instagramUrl ? `${formId}-ig-error` : undefined}
              className={ADMIN_INPUT_CLASSES}
              placeholder="https://instagram.com/..."
              {...register('instagramUrl')}
            />
          </FormField>

          <FormField
            id={`${formId}-fb`}
            label="Facebook URL (optional)"
            error={errors.facebookUrl?.message}
          >
            <input
              id={`${formId}-fb`}
              type="url"
              maxLength={CONTENT_LIMITS.URL_MAX_LENGTH}
              aria-invalid={Boolean(errors.facebookUrl)}
              aria-describedby={errors.facebookUrl ? `${formId}-fb-error` : undefined}
              className={ADMIN_INPUT_CLASSES}
              placeholder="https://facebook.com/..."
              {...register('facebookUrl')}
            />
          </FormField>

          <FormField
            id={`${formId}-yt`}
            label="YouTube URL (optional)"
            error={errors.youtubeUrl?.message}
          >
            <input
              id={`${formId}-yt`}
              type="url"
              maxLength={CONTENT_LIMITS.URL_MAX_LENGTH}
              aria-invalid={Boolean(errors.youtubeUrl)}
              aria-describedby={errors.youtubeUrl ? `${formId}-yt-error` : undefined}
              className={ADMIN_INPUT_CLASSES}
              placeholder="https://youtube.com/..."
              {...register('youtubeUrl')}
            />
          </FormField>
        </div>

        <FormField
          id={`${formId}-map`}
          label="Google Map Embed URL (optional)"
          hint='In Google Maps choose Share, then Embed a map, and copy ONLY the address inside src="..." (it starts with https://www.google.com/maps/embed)'
          error={errors.mapEmbedUrl?.message}
        >
          <input
            id={`${formId}-map`}
            type="url"
            maxLength={CONTENT_LIMITS.URL_MAX_LENGTH}
            aria-invalid={Boolean(errors.mapEmbedUrl)}
            aria-describedby={errors.mapEmbedUrl ? `${formId}-map-error` : `${formId}-map-hint`}
            className={ADMIN_INPUT_CLASSES}
            placeholder="https://www.google.com/maps/embed?pb=..."
            {...register('mapEmbedUrl')}
          />
        </FormField>
      </Card>

      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={busy} className="min-h-[44px]">
          {busy ? 'Saving...' : 'Save Site Settings'}
        </Button>
      </div>
    </form>
  );
}

export function AdminSettingsPage({ adminEmail }: { adminEmail: string }) {
  const settingsQuery = useAdminSettings();

  return (
    <AdminLayout adminEmail={adminEmail} pageTitle="Site Settings — Admin">
      <div className="space-y-6 min-w-0">
        <div className="space-y-1">
          <h1 className="font-display text-4xl tracking-wide uppercase text-text">Site Settings</h1>
          <PublicSyncNote />
        </div>

        {settingsQuery.isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-44 w-full" label="Loading settings" />
            <Skeleton className="h-44 w-full" label="Loading settings" />
          </div>
        ) : settingsQuery.isError || !settingsQuery.data ? (
          <ErrorState
            message="Could not load site settings right now."
            onRetry={() => void settingsQuery.refetch()}
          />
        ) : (
          <SettingsFormBody key={settingsQuery.data.id} existing={settingsQuery.data} />
        )}
      </div>
    </AdminLayout>
  );
}
