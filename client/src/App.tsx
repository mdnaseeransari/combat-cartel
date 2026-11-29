import { lazy, Suspense } from 'react';
import { Outlet, Route, Routes } from 'react-router-dom';
import bebasLatinWoff2 from '@fontsource/bebas-neue/files/bebas-neue-latin-400-normal.woff2?url';
import { Layout } from './components/layout/Layout';
import { Container } from './components/ui/Container';
import { Skeleton } from './components/ui/Skeleton';
import { clientEnv } from './lib/env';
import { HomePage } from './pages/HomePage';

const AboutPage = lazy(() => import('./pages/AboutPage'));
const ClassesPage = lazy(() => import('./pages/ClassesPage'));
const TrainersPage = lazy(() => import('./pages/TrainersPage'));
const TrialPage = lazy(() => import('./pages/TrialPage'));
const PricingPage = lazy(() =>
  import('./pages/PricingPage').then((m) => ({ default: m.PricingPage })),
);
const GalleryPage = lazy(() =>
  import('./pages/GalleryPage').then((m) => ({ default: m.GalleryPage })),
);
const GearPage = lazy(() =>
  import('./pages/GearPage').then((m) => ({ default: m.GearPage })),
);
const ContactPage = lazy(() =>
  import('./pages/ContactPage').then((m) => ({ default: m.ContactPage })),
);
const PrivacyPage = lazy(() =>
  import('./pages/PrivacyPage').then((m) => ({ default: m.PrivacyPage })),
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })),
);
const AdminRoutes = lazy(() => import('./pages/admin/AdminRoutes'));

function RouteFallback() {
  return (
    <Container className="py-14 space-y-4">
      <Skeleton className="h-10 w-56" label="Loading page heading" />
      <Skeleton className="h-32 w-full" label="Loading page content" />
    </Container>
  );
}

function AdminFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-bg px-4">
      <Skeleton className="h-24 w-64" label="Loading admin portal" />
    </div>
  );
}

function PublicLayoutRoute() {
  return (
    <Layout>
      <Suspense fallback={<RouteFallback />}>
        <Outlet />
      </Suspense>
    </Layout>
  );
}

export default function App() {
  return (
    <>
      <link
        rel="preload"
        as="font"
        type="font/woff2"
        href={bebasLatinWoff2}
        crossOrigin="anonymous"
      />
      <Routes>
      <Route element={<PublicLayoutRoute />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/classes" element={<ClassesPage />} />
        <Route path="/trainers" element={<TrainersPage />} />
        <Route path="/pricing" element={<PricingPage />} />
        <Route path="/gallery" element={<GalleryPage />} />
        <Route path="/gear" element={<GearPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/trial" element={<TrialPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      <Route
        path={`/${clientEnv.adminPath}/*`}
        element={
          <Suspense fallback={<AdminFallback />}>
            <AdminRoutes />
          </Suspense>
        }
      />
      </Routes>
    </>
  );
}
