import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, PhoneCall } from 'lucide-react';
import { useCallback, useEffect, useId, useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { useClasses, useSiteSettings } from '../../hooks/usePublicApi';
import { ApiError, filterKnownFieldErrors, submitTrialBooking } from '../../lib/api';
import { clientEnv } from '../../lib/env';
import {
  FORM_LIMITS,
  getIstDateBounds,
  toTrialBookingPayload,
  trialBookingSchema,
  type TrialBookingFormValues,
} from '../../lib/formSchemas';
import { telLink, whatsappLink } from '../../lib/links';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { TurnstileWidget } from './TurnstileWidget';

const KNOWN_TRIAL_FIELDS = [
  'name',
  'phone',
  'email',
  'classTypeId',
  'preferredDate',
  'message',
  'consent',
  'turnstileToken',
] as const;

interface TrialBookingFormProps {
  initialClassSlug?: string | null;
}

const INPUT_CLASSES =
  'w-full rounded-md border border-border bg-bg px-3.5 py-2.5 text-sm text-text placeholder:text-text-muted/70 focus:border-primary focus:outline-none';

export function TrialBookingForm({ initialClassSlug = null }: TrialBookingFormProps) {
  const formId = useId();
  const classesQuery = useClasses();
  const settingsQuery = useSiteSettings();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);

  const classes = useMemo(() => classesQuery.data ?? [], [classesQuery.data]);
  const settings = settingsQuery.data ?? null;
  const { minDate, maxDate } = useMemo(() => getIstDateBounds(), []);

  const {
    control,
    register,
    handleSubmit,
    setValue,
    getValues,
    setError,
    reset,
    formState: { errors, isSubmitting, isSubmitted, dirtyFields },
  } = useForm<TrialBookingFormValues>({
    resolver: zodResolver(trialBookingSchema),
    defaultValues: {
      name: '',
      phone: '',
      email: '',
      classTypeId: '',
      preferredDate: '',
      message: '',
      consent: false,
      website: '',
      turnstileToken: '',
    },
  });

  useEffect(() => {
    register('turnstileToken');
  }, [register]);

  // Prefill ?class= ONLY when the query value matches an existing loaded class slug.
  useEffect(() => {
    const trimmedSlug = initialClassSlug?.trim();
    if (!trimmedSlug || classes.length === 0) {
      return;
    }
    if (dirtyFields.classTypeId || getValues('classTypeId') !== '') {
      return;
    }
    const matched = classes.find((cls) => cls.slug === trimmedSlug);
    if (matched) {
      setValue('classTypeId', matched.id, { shouldDirty: false });
    }
  }, [initialClassSlug, classes, dirtyFields.classTypeId, getValues, setValue]);

  const handleTurnstileToken = useCallback(
    (token: string) => {
      setValue('turnstileToken', token, { shouldValidate: isSubmitted });
    },
    [setValue, isSubmitted],
  );

  const messageValue = useWatch({ control, name: 'message' }) ?? '';
  const phoneHref = settings ? telLink(settings.phone) : null;
  const waHref = settings
    ? whatsappLink(settings.whatsappNumber, 'Hi Combat Cartel, I want to book a free trial class.')
    : null;

  const onSubmit = async (values: TrialBookingFormValues) => {
    setSubmitError(null);
    try {
      await submitTrialBooking(toTrialBookingPayload(values));
      setSubmitted(true);
      reset();
      setTurnstileResetKey((prev) => prev + 1);
    } catch (error) {
      setTurnstileResetKey((prev) => prev + 1);
      setValue('turnstileToken', '', { shouldValidate: false });

      if (error instanceof ApiError) {
        const mappedFields = filterKnownFieldErrors(error.fields, KNOWN_TRIAL_FIELDS);
        for (const [field, message] of Object.entries(mappedFields)) {
          if (message) {
            setError(field as (typeof KNOWN_TRIAL_FIELDS)[number], {
              type: 'server',
              message,
            });
          }
        }
        setSubmitError(error.message);
      } else {
        setSubmitError('Unable to submit your trial request right now. Please try again.');
      }
    }
  };

  if (submitted) {
    return (
      <Card className="space-y-5 border-primary/50 bg-surface-elevated">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-accent" aria-hidden="true" />
          <div className="space-y-2">
            <h2 className="font-display text-3xl tracking-wide uppercase text-text">
              Trial Request Received
            </h2>
            <p className="text-sm text-text-muted">
              Thank you for booking a free trial session. Our coaching team will reach out to confirm
              your slot shortly.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button
            variant="secondary"
            onClick={() => {
              setSubmitted(false);
              setSubmitError(null);
            }}
          >
            Book Another Trial
          </Button>
          <Button to="/classes">Explore Weekly Schedule</Button>
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        {submitError ? (
          <div
            role="alert"
            className="space-y-3 rounded-md border border-accent/60 bg-surface-elevated p-4 text-sm text-text"
          >
            <p className="font-medium text-accent">{submitError}</p>
            {phoneHref || waHref ? (
              <div className="flex flex-wrap items-center gap-3 text-xs text-text-muted">
                <span>Need immediate help?</span>
                {phoneHref && settings ? (
                  <a href={phoneHref} className="inline-flex items-center gap-1 underline hover:text-text">
                    <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                    Call {settings.phone}
                  </a>
                ) : null}
                {waHref ? (
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline hover:text-text"
                  >
                    Message on WhatsApp
                  </a>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor={`${formId}-name`} className="block text-sm font-medium text-text">
              Full Name <span className="text-accent">*</span>
            </label>
            <input
              id={`${formId}-name`}
              type="text"
              autoComplete="name"
              maxLength={FORM_LIMITS.NAME_RAW_MAX_LENGTH}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? `${formId}-name-error` : undefined}
              className={INPUT_CLASSES}
              placeholder="Your full name"
              {...register('name')}
            />
            {errors.name ? (
              <p id={`${formId}-name-error`} className="text-xs text-accent">
                {errors.name.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label htmlFor={`${formId}-phone`} className="block text-sm font-medium text-text">
              Mobile Number <span className="text-accent">*</span>
            </label>
            <input
              id={`${formId}-phone`}
              type="tel"
              autoComplete="tel"
              maxLength={FORM_LIMITS.PHONE_RAW_MAX_LENGTH}
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={errors.phone ? `${formId}-phone-error` : `${formId}-phone-hint`}
              className={INPUT_CLASSES}
              placeholder="+91 98765 43210"
              {...register('phone')}
            />
            {errors.phone ? (
              <p id={`${formId}-phone-error`} className="text-xs text-accent">
                {errors.phone.message}
              </p>
            ) : (
              <p id={`${formId}-phone-hint`} className="text-xs text-text-muted">
                10-digit Indian mobile number (with or without +91).
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor={`${formId}-email`} className="block text-sm font-medium text-text">
              Email <span className="text-xs text-text-muted">(optional)</span>
            </label>
            <input
              id={`${formId}-email`}
              type="email"
              autoComplete="email"
              maxLength={FORM_LIMITS.EMAIL_MAX_LENGTH}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? `${formId}-email-error` : undefined}
              className={INPUT_CLASSES}
              placeholder="you@example.com"
              {...register('email')}
            />
            {errors.email ? (
              <p id={`${formId}-email-error`} className="text-xs text-accent">
                {errors.email.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label htmlFor={`${formId}-class`} className="block text-sm font-medium text-text">
              Preferred Class <span className="text-xs text-text-muted">(optional)</span>
            </label>
            <select
              id={`${formId}-class`}
              aria-invalid={Boolean(errors.classTypeId)}
              aria-describedby={errors.classTypeId ? `${formId}-class-error` : undefined}
              className={INPUT_CLASSES}
              disabled={classesQuery.isLoading}
              {...register('classTypeId')}
            >
              <option value="">
                {classesQuery.isLoading ? 'Loading classes...' : 'Not sure yet — recommend one'}
              </option>
              {classes.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name}
                </option>
              ))}
            </select>
            {errors.classTypeId ? (
              <p id={`${formId}-class-error`} className="text-xs text-accent">
                {errors.classTypeId.message}
              </p>
            ) : null}
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor={`${formId}-date`} className="block text-sm font-medium text-text">
            Preferred Date <span className="text-xs text-text-muted">(optional)</span>
          </label>
          <input
            id={`${formId}-date`}
            type="date"
            min={minDate}
            max={maxDate}
            aria-invalid={Boolean(errors.preferredDate)}
            aria-describedby={errors.preferredDate ? `${formId}-date-error` : `${formId}-date-hint`}
            className={INPUT_CLASSES}
            {...register('preferredDate')}
          />
          {errors.preferredDate ? (
            <p id={`${formId}-date-error`} className="text-xs text-accent">
              {errors.preferredDate.message}
            </p>
          ) : (
            <p id={`${formId}-date-hint`} className="text-xs text-text-muted">
              Choose any date from today up to {FORM_LIMITS.BOOKING_MAX_DAYS_AHEAD} days ahead (IST).
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor={`${formId}-message`} className="block text-sm font-medium text-text">
              Experience &amp; Goals <span className="text-xs text-text-muted">(optional)</span>
            </label>
            <span className="text-xs text-text-muted">
              {messageValue.length}/{FORM_LIMITS.TRIAL_MESSAGE_MAX_LENGTH}
            </span>
          </div>
          <textarea
            id={`${formId}-message`}
            rows={3}
            maxLength={FORM_LIMITS.TRIAL_MESSAGE_MAX_LENGTH}
            aria-invalid={Boolean(errors.message)}
            aria-describedby={errors.message ? `${formId}-message-error` : undefined}
            className={INPUT_CLASSES}
            placeholder="Beginner or trained before? Any preferred time slot?"
            {...register('message')}
          />
          {errors.message ? (
            <p id={`${formId}-message-error`} className="text-xs text-accent">
              {errors.message.message}
            </p>
          ) : null}
        </div>

        {/* Honeypot anti-spam field */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-[9999px] h-px w-px overflow-hidden opacity-0"
        >
          <label htmlFor={`${formId}-website`}>Website</label>
          <input
            id={`${formId}-website`}
            type="text"
            tabIndex={-1}
            autoComplete="off"
            {...register('website')}
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-start gap-3">
            <input
              id={`${formId}-consent`}
              type="checkbox"
              aria-invalid={Boolean(errors.consent)}
              aria-describedby={errors.consent ? `${formId}-consent-error` : undefined}
              className="mt-1 h-4 w-4 rounded border-border bg-bg accent-accent"
              {...register('consent')}
            />
            <label htmlFor={`${formId}-consent`} className="text-xs leading-relaxed text-text-muted">
              I agree that Combat Cartel may contact me by phone, WhatsApp, or email regarding this
              trial booking, as described in the{' '}
              <Link to="/privacy" className="text-primary underline hover:text-text">
                Privacy Notice
              </Link>
              . <span className="text-accent">*</span>
            </label>
          </div>
          {errors.consent ? (
            <p id={`${formId}-consent-error`} className="text-xs text-accent">
              {errors.consent.message}
            </p>
          ) : null}
        </div>

        <TurnstileWidget
          resetKey={turnstileResetKey}
          onTokenChange={handleTurnstileToken}
          errorMessage={errors.turnstileToken?.message}
        />

        <Button
          type="submit"
          disabled={isSubmitting || !clientEnv.turnstileSiteKey}
          className="w-full sm:w-auto"
        >
          {isSubmitting ? 'Submitting...' : 'Request Free Trial'}
        </Button>
      </form>
    </Card>
  );
}
