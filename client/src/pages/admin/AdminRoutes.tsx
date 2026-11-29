import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { ToastProvider } from '../../components/admin/ToastProvider';
import { Seo } from '../../components/Seo';
import { Skeleton } from '../../components/ui/Skeleton';
import { clearAdminQueryCache, useAdminMe } from '../../hooks/useAdminApi';
import { setAdminSessionExpiredHandler } from '../../lib/adminApi';
import { clientEnv } from '../../lib/env';
import { AdminChangePasswordPage } from './AdminChangePasswordPage';
import { AdminComingSoonPage } from './AdminComingSoonPage';
import { AdminDashboardPage } from './AdminDashboardPage';
import { AdminEnquiriesPage } from './AdminEnquiriesPage';
import { AdminLoginPage } from './AdminLoginPage';
import { AdminTrialBookingsPage } from './AdminTrialBookingsPage';

function AdminLoadingScreen() {
  return (
    <>
      <Seo title="Admin" description="Combat Cartel administration console." noIndex />
      <main className="flex min-h-screen items-center justify-center bg-bg px-4 text-text">
        <div className="w-full max-w-md space-y-4">
          <Skeleton className="h-10 w-48" label="Checking admin session" />
          <Skeleton className="h-32 w-full" label="Loading admin console" />
        </div>
      </main>
    </>
  );
}

function AdminRouterInner() {
  const adminBase = `/${clientEnv.adminPath}`;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const meQuery = useAdminMe();

  useEffect(() => {
    setAdminSessionExpiredHandler(() => {
      clearAdminQueryCache(queryClient);
      navigate(`${adminBase}/login`, {
        replace: true,
        state: { sessionExpired: true },
      });
    });

    return () => {
      setAdminSessionExpiredHandler(null);
    };
  }, [adminBase, navigate, queryClient]);

  const protectedElement = (render: (adminEmail: string) => React.ReactNode) => {
    if (meQuery.isLoading) {
      return <AdminLoadingScreen />;
    }
    if (meQuery.isError || !meQuery.data) {
      return <Navigate to={`${adminBase}/login`} replace />;
    }
    return render(meQuery.data.email);
  };

  return (
    <Routes>
      <Route
        path="login"
        element={
          meQuery.isSuccess && meQuery.data ? (
            <Navigate to={adminBase} replace />
          ) : (
            <AdminLoginPage />
          )
        }
      />
      <Route index element={protectedElement((email) => <AdminDashboardPage adminEmail={email} />)} />
      <Route
        path="trial-bookings"
        element={protectedElement((email) => <AdminTrialBookingsPage adminEmail={email} />)}
      />
      <Route
        path="enquiries"
        element={protectedElement((email) => <AdminEnquiriesPage adminEmail={email} />)}
      />
      <Route
        path="classes"
        element={protectedElement((email) => (
          <AdminComingSoonPage adminEmail={email} sectionTitle="Classes" />
        ))}
      />
      <Route
        path="schedule"
        element={protectedElement((email) => (
          <AdminComingSoonPage adminEmail={email} sectionTitle="Schedule" />
        ))}
      />
      <Route
        path="trainers"
        element={protectedElement((email) => (
          <AdminComingSoonPage adminEmail={email} sectionTitle="Trainers" />
        ))}
      />
      <Route
        path="pricing"
        element={protectedElement((email) => (
          <AdminComingSoonPage adminEmail={email} sectionTitle="Pricing" />
        ))}
      />
      <Route
        path="gallery"
        element={protectedElement((email) => (
          <AdminComingSoonPage adminEmail={email} sectionTitle="Gallery" />
        ))}
      />
      <Route
        path="gear"
        element={protectedElement((email) => (
          <AdminComingSoonPage adminEmail={email} sectionTitle="Gear" />
        ))}
      />
      <Route
        path="highlights"
        element={protectedElement((email) => (
          <AdminComingSoonPage adminEmail={email} sectionTitle="Highlights" />
        ))}
      />
      <Route
        path="settings"
        element={protectedElement((email) => (
          <AdminComingSoonPage adminEmail={email} sectionTitle="Site Settings" />
        ))}
      />
      <Route
        path="change-password"
        element={protectedElement((email) => <AdminChangePasswordPage adminEmail={email} />)}
      />
      <Route path="*" element={<Navigate to={adminBase} replace />} />
    </Routes>
  );
}

export default function AdminRoutes() {
  return (
    <ToastProvider>
      <AdminRouterInner />
    </ToastProvider>
  );
}
