import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Eye, EyeOff, KeyRound } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { useAdminChangePassword } from '../../hooks/useAdminApi';
import { useToast } from '../../hooks/useToast';
import {
  ADMIN_LIMITS,
  createChangePasswordSchema,
  type ChangePasswordFormValues,
} from '../../lib/adminSchemas';
import { ApiError } from '../../lib/api';

interface AdminChangePasswordPageProps {
  adminEmail: string;
}

const INPUT_CLASSES =
  'min-h-[44px] w-full rounded-md border border-border bg-bg px-3.5 py-2.5 pr-12 text-sm text-text placeholder:text-text-muted/70 focus:border-primary focus:outline-none';

export function AdminChangePasswordPage({ adminEmail }: AdminChangePasswordPageProps) {
  const formId = useId();
  const changePasswordMutation = useAdminChangePassword();
  const { showToast } = useToast();

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [updatedSuccess, setUpdatedSuccess] = useState(false);

  const schema = useMemo(() => createChangePasswordSchema(adminEmail), [adminEmail]);

  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmNewPassword: '',
    },
  });

  const onSubmit = async (values: ChangePasswordFormValues) => {
    setFormError(null);
    setUpdatedSuccess(false);

    try {
      await changePasswordMutation.mutateAsync({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      reset();
      setUpdatedSuccess(true);
      showToast('success', 'Password changed cleanly. You remain signed in.');
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.isIncorrectCurrentPassword) {
          setError('currentPassword', {
            type: 'server',
            message: error.message,
          });
        }
        setFormError(error.message);
        showToast('error', error.message);
      } else {
        const fallback = 'Unable to change password right now.';
        setFormError(fallback);
        showToast('error', fallback);
      }
    }
  };

  const submitting = isSubmitting || changePasswordMutation.isPending;

  return (
    <AdminLayout adminEmail={adminEmail} pageTitle="Change Password — Admin">
      <div className="max-w-xl space-y-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-accent">
            <KeyRound className="h-5 w-5" aria-hidden="true" />
            <h1 className="font-display text-4xl tracking-wide uppercase text-text">
              Change Password
            </h1>
          </div>
          <p className="text-sm text-text-muted">
            Choose a strong new passphrase. Updating your password replaces all older sessions while
            keeping this session signed in.
          </p>
        </div>

        <Card className="space-y-4">
          <div className="rounded-lg border border-border bg-bg p-4 text-xs text-text-muted space-y-1.5">
            <p className="font-semibold uppercase tracking-wider text-text">Password Rules</p>
            <ul className="list-disc space-y-1 pl-4">
              <li>At least {ADMIN_LIMITS.PASSWORD_MIN_LENGTH} characters long.</li>
              <li>
                Must not match your admin email, contain your email username, or include
                &ldquo;combat&rdquo; or &ldquo;cartel&rdquo;.
              </li>
              <li>Must not be a common weak password and must differ from your current password.</li>
            </ul>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
            {updatedSuccess ? (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-md border border-primary/50 bg-surface-elevated p-3.5 text-sm text-text"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span>Password updated cleanly. Your current session stays signed in.</span>
              </div>
            ) : null}

            {formError ? (
              <div
                role="alert"
                className="rounded-md border border-accent/60 bg-surface-elevated p-3.5 text-sm font-medium text-accent"
              >
                {formError}
              </div>
            ) : null}

            <div className="space-y-1.5">
              <label
                htmlFor={`${formId}-current`}
                className="block text-sm font-medium text-text"
              >
                Current Password
              </label>
              <div className="relative">
                <input
                  id={`${formId}-current`}
                  type={showCurrent ? 'text' : 'password'}
                  autoComplete="current-password"
                  maxLength={ADMIN_LIMITS.PASSWORD_MAX_LENGTH}
                  aria-invalid={Boolean(errors.currentPassword)}
                  aria-describedby={errors.currentPassword ? `${formId}-current-error` : undefined}
                  className={INPUT_CLASSES}
                  {...register('currentPassword')}
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((prev) => !prev)}
                  aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
                  aria-pressed={showCurrent}
                  className="absolute top-0 right-0 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-r-md text-text-muted hover:text-text cursor-pointer"
                >
                  {showCurrent ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {errors.currentPassword ? (
                <p id={`${formId}-current-error`} className="text-xs text-accent">
                  {errors.currentPassword.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <label htmlFor={`${formId}-new`} className="block text-sm font-medium text-text">
                New Password
              </label>
              <div className="relative">
                <input
                  id={`${formId}-new`}
                  type={showNew ? 'text' : 'password'}
                  autoComplete="new-password"
                  maxLength={ADMIN_LIMITS.PASSWORD_MAX_LENGTH}
                  aria-invalid={Boolean(errors.newPassword)}
                  aria-describedby={errors.newPassword ? `${formId}-new-error` : undefined}
                  className={INPUT_CLASSES}
                  {...register('newPassword')}
                />
                <button
                  type="button"
                  onClick={() => setShowNew((prev) => !prev)}
                  aria-label={showNew ? 'Hide new password' : 'Show new password'}
                  aria-pressed={showNew}
                  className="absolute top-0 right-0 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-r-md text-text-muted hover:text-text cursor-pointer"
                >
                  {showNew ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {errors.newPassword ? (
                <p id={`${formId}-new-error`} className="text-xs text-accent">
                  {errors.newPassword.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor={`${formId}-confirm`}
                className="block text-sm font-medium text-text"
              >
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  id={`${formId}-confirm`}
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  maxLength={ADMIN_LIMITS.PASSWORD_MAX_LENGTH}
                  aria-invalid={Boolean(errors.confirmNewPassword)}
                  aria-describedby={
                    errors.confirmNewPassword ? `${formId}-confirm-error` : undefined
                  }
                  className={INPUT_CLASSES}
                  {...register('confirmNewPassword')}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  aria-label={
                    showConfirm ? 'Hide confirm password' : 'Show confirm password'
                  }
                  aria-pressed={showConfirm}
                  className="absolute top-0 right-0 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-r-md text-text-muted hover:text-text cursor-pointer"
                >
                  {showConfirm ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {errors.confirmNewPassword ? (
                <p id={`${formId}-confirm-error`} className="text-xs text-accent">
                  {errors.confirmNewPassword.message}
                </p>
              ) : null}
            </div>

            <Button type="submit" disabled={submitting} className="min-h-[44px] w-full sm:w-auto">
              {submitting ? 'Updating...' : 'Update Password'}
            </Button>
          </form>
        </Card>
      </div>
    </AdminLayout>
  );
}
