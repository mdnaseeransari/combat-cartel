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
const TestimonialsSection = lazy(() =>
  import('../components/home/TestimonialsSection').then((m) => ({
    default: m.TestimonialsSection,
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
      <LazySection minHeightClass="min-h-[480px] sm:min-h-[280px]" bgClass="bg-surface">
        <AboutStripSection />
      </LazySection>
      <LazySection minHeightClass="min-h-[490px] sm:min-h-[470px]" bgClass="bg-bg">
        <ClassesCarouselSection />
      </LazySection>
      <LazySection minHeightClass="min-h-[680px] lg:min-h-[440px]" bgClass="bg-surface">
        <WhyChooseUsSection />
      </LazySection>
      <LazySection minHeightClass="min-h-[840px] md:min-h-[460px]" bgClass="bg-bg">
        <PricingPreviewSection />
      </LazySection>
      <LazySection minHeightClass="min-h-[360px] sm:min-h-[320px]" bgClass="bg-surface">
        <TestimonialsSection />
      </LazySection>
      <LazySection minHeightClass="min-h-[190px] sm:min-h-[140px]" bgClass="bg-bg" hasBorder={false}>
        <CtaBandSection />
      </LazySection>
    </>
  );
}
