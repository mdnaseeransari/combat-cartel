import { CtaBandSection } from '../components/home/CtaBandSection';
import { PricingCard } from '../components/PricingCard';
import { Seo } from '../components/Seo';
import { Card } from '../components/ui/Card';
import { Container } from '../components/ui/Container';
import { ErrorState } from '../components/ui/ErrorState';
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

  return (
    <>
      <Seo
        title="Pricing"
        description="Combat Cartel membership plans — fees are shared on enquiry or during a free trial."
        canonicalPath="/pricing"
      />
      <Container className="py-14 space-y-10">
        <div className="space-y-4">
          <SectionHeading
            as="h1"
            tabIndex={-1}
            eyebrow="Memberships"
            title="Training Plans"
            highlightWord="Plans"
          />
          <p className="max-w-2xl text-sm text-text-muted">
            Fees are shared on enquiry. Enquire here or book a free trial.
          </p>
        </div>

        {pricingQuery.isLoading ? (
          <div className="space-y-4">
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <Skeleton className="h-96 w-full" label="Loading membership plan" />
              <Skeleton className="h-96 w-full" label="Loading membership plan" />
              <Skeleton className="h-96 w-full" label="Loading membership plan" />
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
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {plans.map((plan) => {
              const waHref = whatsappLink(
                whatsappNumber,
                `Hi Combat Cartel, I'd like to enquire about the ${plan.name} membership plan.`,
              );
              return <PricingCard key={plan.id} plan={plan} whatsappHref={waHref} />;
            })}
          </div>
        )}
      </Container>

      <CtaBandSection />
    </>
  );
}
