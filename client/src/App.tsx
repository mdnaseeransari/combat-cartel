import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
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
const AdminPlaceholderPage = lazy(() => import('./pages/admin/AdminPlaceholderPage'));

function RouteFallback() {
  return (
    <Container className="py-14 space-y-4">
      <Skeleton className="h-10 w-56" label="Loading page heading" />
      <Skeleton className="h-32 w-full" label="Loading page content" />
    </Container>
  );
}

export default function App() {
  return (
    <Layout>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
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
          <Route path={`/${clientEnv.adminPath}/*`} element={<AdminPlaceholderPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </Layout>
  );
}
