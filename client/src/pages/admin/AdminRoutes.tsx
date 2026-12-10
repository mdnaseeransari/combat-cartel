import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { ToastProvider } from '../../components/admin/ToastProvider';
import { UnsavedChangesProvider } from '../../components/admin/UnsavedChangesProvider';
import { Seo } from '../../components/Seo';
import { Skeleton } from '../../components/ui/Skeleton';
import { clearAdminQueryCache, useAdminMe } from '../../hooks/useAdminApi';
import { setAdminSessionExpiredHandler } from '../../lib/adminApi';
import { clientEnv } from '../../lib/env';
import { AdminAchievementFormPage } from './AdminAchievementFormPage';
import { AdminAchievementsListPage } from './AdminAchievementsListPage';
import { AdminChangePasswordPage } from './AdminChangePasswordPage';
import { AdminClassesListPage } from './AdminClassesListPage';
import { AdminClassFormPage } from './AdminClassFormPage';
import { AdminDashboardPage } from './AdminDashboardPage';
import { AdminEnquiriesPage } from './AdminEnquiriesPage';
import { AdminGalleryFormPage } from './AdminGalleryFormPage';
import { AdminGalleryListPage } from './AdminGalleryListPage';
import { AdminGearFormPage } from './AdminGearFormPage';
import { AdminGearListPage } from './AdminGearListPage';
import { AdminHighlightFormPage } from './AdminHighlightFormPage';
import { AdminHighlightsListPage } from './AdminHighlightsListPage';
import { AdminLoginPage } from './AdminLoginPage';
import { AdminPricingFormPage } from './AdminPricingFormPage';
import { AdminPricingListPage } from './AdminPricingListPage';
import { AdminScheduleFormPage } from './AdminScheduleFormPage';
import { AdminScheduleListPage } from './AdminScheduleListPage';
import { AdminSettingsPage } from './AdminSettingsPage';
import { AdminTestimonialFormPage } from './AdminTestimonialFormPage';
import { AdminTestimonialsListPage } from './AdminTestimonialsListPage';
import { AdminTrainerFormPage } from './AdminTrainerFormPage';
import { AdminTrainersListPage } from './AdminTrainersListPage';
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
        element={protectedElement((email) => <AdminClassesListPage adminEmail={email} />)}
      />
      <Route
        path="classes/new"
        element={protectedElement((email) => <AdminClassFormPage adminEmail={email} />)}
      />
      <Route
        path="classes/:id"
        element={protectedElement((email) => <AdminClassFormPage adminEmail={email} />)}
      />

      <Route
        path="schedule"
        element={protectedElement((email) => <AdminScheduleListPage adminEmail={email} />)}
      />
      <Route
        path="schedule/new"
        element={protectedElement((email) => <AdminScheduleFormPage adminEmail={email} />)}
      />
      <Route
        path="schedule/:id"
        element={protectedElement((email) => <AdminScheduleFormPage adminEmail={email} />)}
      />

      <Route
        path="trainers"
        element={protectedElement((email) => <AdminTrainersListPage adminEmail={email} />)}
      />
      <Route
        path="trainers/new"
        element={protectedElement((email) => <AdminTrainerFormPage adminEmail={email} />)}
      />
      <Route
        path="trainers/:id"
        element={protectedElement((email) => <AdminTrainerFormPage adminEmail={email} />)}
      />

      <Route
        path="pricing"
        element={protectedElement((email) => <AdminPricingListPage adminEmail={email} />)}
      />
      <Route
        path="pricing/new"
        element={protectedElement((email) => <AdminPricingFormPage adminEmail={email} />)}
      />
      <Route
        path="pricing/:id"
        element={protectedElement((email) => <AdminPricingFormPage adminEmail={email} />)}
      />

      <Route
        path="gallery"
        element={protectedElement((email) => <AdminGalleryListPage adminEmail={email} />)}
      />
      <Route
        path="gallery/new"
        element={protectedElement((email) => <AdminGalleryFormPage adminEmail={email} />)}
      />
      <Route
        path="gallery/:id"
        element={protectedElement((email) => <AdminGalleryFormPage adminEmail={email} />)}
      />

      <Route
        path="gear"
        element={protectedElement((email) => <AdminGearListPage adminEmail={email} />)}
      />
      <Route
        path="gear/new"
        element={protectedElement((email) => <AdminGearFormPage adminEmail={email} />)}
      />
      <Route
        path="gear/:id"
        element={protectedElement((email) => <AdminGearFormPage adminEmail={email} />)}
      />

      <Route
        path="highlights"
        element={protectedElement((email) => <AdminHighlightsListPage adminEmail={email} />)}
      />
      <Route
        path="highlights/new"
        element={protectedElement((email) => <AdminHighlightFormPage adminEmail={email} />)}
      />
      <Route
        path="highlights/:id"
        element={protectedElement((email) => <AdminHighlightFormPage adminEmail={email} />)}
      />

      <Route
        path="achievements"
        element={protectedElement((email) => <AdminAchievementsListPage adminEmail={email} />)}
      />
      <Route
        path="achievements/new"
        element={protectedElement((email) => <AdminAchievementFormPage adminEmail={email} />)}
      />
      <Route
        path="achievements/:id"
        element={protectedElement((email) => <AdminAchievementFormPage adminEmail={email} />)}
      />

      <Route
        path="testimonials"
        element={protectedElement((email) => <AdminTestimonialsListPage adminEmail={email} />)}
      />
      <Route
        path="testimonials/new"
        element={protectedElement((email) => <AdminTestimonialFormPage adminEmail={email} />)}
      />
      <Route
        path="testimonials/:id"
        element={protectedElement((email) => <AdminTestimonialFormPage adminEmail={email} />)}
      />

      <Route
        path="settings"
        element={protectedElement((email) => <AdminSettingsPage adminEmail={email} />)}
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
      <UnsavedChangesProvider>
        <AdminRouterInner />
      </UnsavedChangesProvider>
    </ToastProvider>
  );
}
