import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate } from 'react-router-dom';
import { Seo } from '../../components/Seo';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { useAdminLogin } from '../../hooks/useAdminApi';
import {
  ADMIN_LIMITS,
  adminLoginSchema,
  type AdminLoginFormValues,
} from '../../lib/adminSchemas';
import { ApiError } from '../../lib/api';
import { clientEnv } from '../../lib/env';

interface LoginLocationState {
  sessionExpired?: boolean;
}

const INPUT_CLASSES =
  'min-h-[44px] w-full rounded-md border border-border bg-bg px-3.5 py-2.5 text-sm text-text placeholder:text-text-muted/70 focus:border-primary focus:outline-none';

export function AdminLoginPage() {
  const formId = useId();
  const navigate = useNavigate();
  const location = useLocation();
  const loginMutation = useAdminLogin();
  const adminBase = `/${clientEnv.adminPath}`;

  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const locationState = location.state as LoginLocationState | null;
  const sessionExpiredNotice = Boolean(locationState?.sessionExpired);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AdminLoginFormValues>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (values: AdminLoginFormValues) => {
    setLoginError(null);
    try {
      await loginMutation.mutateAsync({
        email: values.email.trim().toLowerCase(),
        password: values.password,
      });
      navigate(adminBase, { replace: true });
    } catch (error) {
      if (error instanceof ApiError) {
        setLoginError(error.message);
      } else {
        setLoginError('Invalid email or password');
      }
    }
  };

  const submitting = isSubmitting || loginMutation.isPending;

  return (
    <>
      <Seo title="Admin Login" description="Sign in to Combat Cartel Admin." noIndex />
      <main className="flex min-h-screen items-center justify-center bg-bg px-4 py-12 text-text">
        <div className="w-full max-w-md space-y-6">
          <div className="space-y-2 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-primary/50 bg-surface-elevated">
              <Lock className="h-5 w-5 text-accent" aria-hidden="true" />
            </div>
            <h1 className="font-display text-4xl tracking-wide uppercase text-text">
              Admin <span className="text-primary">Sign In</span>
            </h1>
            <p className="text-sm text-text-muted">Combat Cartel Management Console</p>
          </div>

          <Card>
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
              {sessionExpiredNotice && !loginError ? (
                <div
                  role="status"
                  className="rounded-md border border-accent/60 bg-surface-elevated p-3.5 text-sm text-text"
                >
                  Your session has expired. Please log in again.
                </div>
              ) : null}

              {loginError ? (
                <div
                  role="alert"
                  className="rounded-md border border-accent/60 bg-surface-elevated p-3.5 text-sm font-medium text-accent"
                >
                  {loginError}
                </div>
              ) : null}

              <div className="space-y-1.5">
                <label htmlFor={`${formId}-email`} className="block text-sm font-medium text-text">
                  Email
                </label>
                <input
                  id={`${formId}-email`}
                  type="email"
                  autoComplete="username"
                  maxLength={ADMIN_LIMITS.EMAIL_MAX_LENGTH}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? `${formId}-email-error` : undefined}
                  className={INPUT_CLASSES}
                  placeholder="admin@example.com"
                  {...register('email')}
                />
                {errors.email ? (
                  <p id={`${formId}-email-error`} className="text-xs text-accent">
                    {errors.email.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor={`${formId}-password`}
                  className="block text-sm font-medium text-text"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id={`${formId}-password`}
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    maxLength={ADMIN_LIMITS.PASSWORD_MAX_LENGTH}
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={errors.password ? `${formId}-password-error` : undefined}
                    className={`${INPUT_CLASSES} pr-12`}
                    {...register('password')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    className="absolute top-0 right-0 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-r-md text-text-muted hover:text-text cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {errors.password ? (
                  <p id={`${formId}-password-error`} className="text-xs text-accent">
                    {errors.password.message}
                  </p>
                ) : null}
              </div>

              <Button type="submit" disabled={submitting} className="min-h-[44px] w-full">
                {submitting ? 'Signing in...' : 'Sign In'}
              </Button>
            </form>
          </Card>
        </div>
      </main>
    </>
  );
}
