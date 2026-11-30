import { CtaBandSection } from '../components/home/CtaBandSection';
import { PricingCard } from '../components/PricingCard';
import { Seo } from '../components/Seo';
import { Card } from '../components/ui/Card';
import { Container } from '../components/ui/Container';
import { ErrorState } from '../components/ui/ErrorState';
import { Reveal } from '../components/ui/Reveal';
import { SectionHeading } from '../components/ui/SectionHeading';
import { DelayedLoadingBanner, Skeleton } from '../components/ui/Skeleton';
import { useDelayedLoading, usePricing, useSiteSettings } from '../hooks/usePublicApi';
import { whatsappLink } from '../lib/links';

export function PricingPage() {
  const pricingQuery = usePricing();
  const settingsQuery = useSiteSettings();
  const isSlowLoading = useDelayedLoading(pricingQuery.isLoading);

  const plans = pricingQuery.data ?? [];
  const whatsappNumber = settingsQuery.data?.whatsappNumber ?? '';
  const gridColsClass =
    plans.length === 2
      ? 'mx-auto grid max-w-4xl gap-6 md:grid-cols-2'
      : 'grid gap-6 sm:grid-cols-2 lg:grid-cols-3';

  return (
    <>
      <Seo
        title="Pricing"
        description="Combat Cartel membership plans and training fees in INR."
        canonicalPath="/pricing"
      />
      <Container className="py-16 sm:py-20 space-y-12">
        <div className="space-y-4 text-center">
          <SectionHeading
            as="h1"
            tabIndex={-1}
            align="center"
            eyebrow="Memberships"
            title="Training Plans"
            highlightWord="Plans"
            highlightTone="accent"
          />
          <p className="mx-auto max-w-2xl text-sm sm:text-base text-text-muted">
            Fees and plans are shown for information. Join through a free trial class or WhatsApp.
          </p>
        </div>

        {pricingQuery.isLoading ? (
          <div className="space-y-4">
            <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-2">
              <Skeleton className="h-[26rem] w-full rounded-[28px]" label="Loading membership plan" />
              <Skeleton className="h-[26rem] w-full rounded-[28px]" label="Loading membership plan" />
            </div>
            <DelayedLoadingBanner visible={isSlowLoading} />
          </div>
        ) : pricingQuery.isError ? (
          <ErrorState
            message="Could not load membership plans right now."
            onRetry={() => void pricingQuery.refetch()}
          />
        ) : plans.length === 0 ? (
          <Card>
            <p className="text-sm text-text-muted">
              No membership plans are listed right now. Book a free trial or message us for current
              details.
            </p>
          </Card>
        ) : (
          <div className={gridColsClass}>
            {plans.map((plan, index) => {
              const waHref = whatsappLink(
                whatsappNumber,
                `Hi Combat Cartel, I'd like to enquire about the ${plan.name} membership plan.`,
              );
              return (
                <Reveal key={plan.id} delayIndex={index % 3}>
                  <PricingCard plan={plan} whatsappHref={waHref} />
                </Reveal>
              );
            })}
          </div>
        )}
      </Container>

      <CtaBandSection />
    </>
  );
}
