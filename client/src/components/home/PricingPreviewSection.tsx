import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useDelayedLoading, usePricing } from '../../hooks/usePublicApi';
import { PricingCard } from '../PricingCard';
import { Card } from '../ui/Card';
import { Container } from '../ui/Container';
import { ErrorState } from '../ui/ErrorState';
import { SectionHeading } from '../ui/SectionHeading';
import { DelayedLoadingBanner, Skeleton } from '../ui/Skeleton';

export function PricingPreviewSection() {
  const { data: plans, isLoading, isError, refetch } = usePricing();
  const isSlowLoading = useDelayedLoading(isLoading);

  return (
    <section className="border-b border-border bg-bg py-14">
      <Container className="space-y-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading
            eyebrow="Memberships"
            title="Simple Monthly Plans"
            highlightWord="Plans"
          />
          <Link
            to="/pricing"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-text transition-colors"
          >
            <span>Compare membership plans</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            <div className="grid gap-6 md:grid-cols-2">
              <Skeleton className="h-[23rem] w-full rounded-xl" label="Loading membership plan" />
              <Skeleton className="h-[23rem] w-full rounded-xl" label="Loading membership plan" />
            </div>
            <DelayedLoadingBanner visible={isSlowLoading} />
          </div>
        ) : isError ? (
          <ErrorState
            message="Could not load membership plans right now."
            onRetry={() => void refetch()}
          />
        ) : !plans || plans.length === 0 ? (
          <Card>
            <p className="text-sm text-text-muted">No membership plans are currently listed.</p>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {plans.map((plan) => (
              <PricingCard key={plan.id} plan={plan} />
            ))}
          </div>
        )}
      </Container>
    </section>
  );
}
