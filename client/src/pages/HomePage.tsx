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
      <LazySection minHeightClass="min-h-[620px] sm:min-h-[540px]" bgClass="bg-surface">
        <AboutStripSection />
      </LazySection>
      <LazySection minHeightClass="min-h-[560px] sm:min-h-[590px]" bgClass="bg-bg">
        <ClassesCarouselSection />
      </LazySection>
      <LazySection minHeightClass="min-h-[760px] lg:min-h-[520px]" bgClass="bg-surface">
        <WhyChooseUsSection />
      </LazySection>
      <LazySection minHeightClass="min-h-[860px] md:min-h-[520px]" bgClass="bg-bg">
        <PricingPreviewSection />
      </LazySection>
      <LazySection minHeightClass="min-h-[260px] sm:min-h-[280px]" bgClass="bg-bg" hasBorder={false}>
        <CtaBandSection />
      </LazySection>
    </>
  );
}
