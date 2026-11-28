import { AboutStripSection } from '../components/home/AboutStripSection';
import { ClassesCarouselSection } from '../components/home/ClassesCarouselSection';
import { CtaBandSection } from '../components/home/CtaBandSection';
import { HeroSection } from '../components/home/HeroSection';
import { PricingPreviewSection } from '../components/home/PricingPreviewSection';
import { WhyChooseUsSection } from '../components/home/WhyChooseUsSection';
import { Seo } from '../components/Seo';

export function HomePage() {
  return (
    <>
      <Seo
        title="Combat Cartel | MMA & Fighting Gym"
        description="[PLACEHOLDER] Combat Cartel MMA, Boxing, Muay Thai, Wrestling, and Conditioning training gym."
        canonicalPath="/"
      />
      <HeroSection />
      <AboutStripSection />
      <ClassesCarouselSection />
      <WhyChooseUsSection />
      <PricingPreviewSection />
      <CtaBandSection />
    </>
  );
}
