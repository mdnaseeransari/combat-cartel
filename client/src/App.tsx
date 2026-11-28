import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Layout } from './components/layout/Layout';
import { Container } from './components/ui/Container';
import { Skeleton } from './components/ui/Skeleton';
import { clientEnv } from './lib/env';
import { AboutPage } from './pages/AboutPage';
import { ClassesPage } from './pages/ClassesPage';
import { ContactPage } from './pages/ContactPage';
import { GalleryPage } from './pages/GalleryPage';
import { GearPage } from './pages/GearPage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PricingPage } from './pages/PricingPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { TrainersPage } from './pages/TrainersPage';

const AdminPlaceholderPage = lazy(() => import('./pages/admin/AdminPlaceholderPage'));

function AdminRouteFallback() {
  return (
    <Container className="py-14 space-y-4">
      <Skeleton className="h-10 w-56" label="Loading admin section" />
      <Skeleton className="h-24 w-full" label="Loading admin content" />
    </Container>
  );
}

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/classes" element={<ClassesPage />} />
        <Route path="/trainers" element={<TrainersPage />} />
        <Route path="/pricing" element={<PricingPage />} />
        <Route path="/gallery" element={<GalleryPage />} />
        <Route path="/gear" element={<GearPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route
          path={`/${clientEnv.adminPath}/*`}
          element={
            <Suspense fallback={<AdminRouteFallback />}>
              <AdminPlaceholderPage />
            </Suspense>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Layout>
  );
}
