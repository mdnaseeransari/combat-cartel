import { lazy } from 'react';
import { HeroSection } from '../components/home/HeroSection';
import { LazySection } from '../components/home/LazySection';
import { JsonLd } from '../components/JsonLd';
import { Seo } from '../components/Seo';
import { useSiteSettings } from '../hooks/usePublicApi';
import { buildStructuredDataJsonLd, resolveSiteOrigin } from '../lib/seo';

const AboutStripSection = lazy(() =>
  import('../components/home/AboutStripSection').then((m) => ({
    default: m.AboutStripSection,
  })),
);
const ClassesCarouselSection = lazy(() =>
  import('../components/home/ClassesCarouselSection').then((m) => ({
    default: m.ClassesCarouselSection,
  })),
);
const WhyChooseUsSection = lazy(() =>
  import('../components/home/WhyChooseUsSection').then((m) => ({
    default: m.WhyChooseUsSection,
  })),
);
const PricingPreviewSection = lazy(() =>
  import('../components/home/PricingPreviewSection').then((m) => ({
    default: m.PricingPreviewSection,
  })),
);
const CtaBandSection = lazy(() =>
  import('../components/home/CtaBandSection').then((m) => ({
    default: m.CtaBandSection,
  })),
);

export function HomePage() {
  const settingsQuery = useSiteSettings();
  const structuredData = buildStructuredDataJsonLd(settingsQuery.data, resolveSiteOrigin());

  return (
    <>
      <Seo
        title="Combat Cartel | MMA & Fighting Gym"
        description="Combat Cartel MMA, Boxing, Muay Thai, Wrestling, and Conditioning training gym."
        canonicalPath="/"
      />
      <JsonLd data={structuredData} />
      <HeroSection />
      <LazySection minHeightClass="h-44">
        <AboutStripSection />
      </LazySection>
      <LazySection minHeightClass="h-80">
        <ClassesCarouselSection />
      </LazySection>
      <LazySection minHeightClass="h-64">
        <WhyChooseUsSection />
      </LazySection>
      <LazySection minHeightClass="h-80">
        <PricingPreviewSection />
      </LazySection>
      <LazySection minHeightClass="h-40">
        <CtaBandSection />
      </LazySection>
    </>
  );
}
