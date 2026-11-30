import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useDelayedLoading, usePricing } from '../../hooks/usePublicApi';
import { PricingCard } from '../PricingCard';
import { Card } from '../ui/Card';
import { Container } from '../ui/Container';
import { ErrorState } from '../ui/ErrorState';
import { Reveal } from '../ui/Reveal';
import { SectionHeading } from '../ui/SectionHeading';
import { DelayedLoadingBanner, Skeleton } from '../ui/Skeleton';

export function PricingPreviewSection() {
  const { data: plans, isLoading, isError, refetch } = usePricing();
  const isSlowLoading = useDelayedLoading(isLoading);
  const planCount = plans?.length ?? 2;
  const gridColsClass =
    planCount === 2
      ? 'mx-auto grid max-w-4xl gap-6 md:grid-cols-2'
      : 'grid gap-6 md:grid-cols-2 lg:grid-cols-3';

  return (
    <section className="border-b border-border bg-bg py-16 sm:py-24">
      <Container className="space-y-10">
        <Reveal>
          <div className="flex flex-col items-center gap-3 text-center">
            <SectionHeading
              align="center"
              eyebrow="Memberships"
              title="Simple Monthly Plans"
              highlightWord="Plans"
              highlightTone="accent"
            />
            <Link
              to="/pricing"
              className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-primary hover:text-text transition-colors"
            >
              <span>Compare membership plans</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </Reveal>

        {isLoading ? (
          <div className="space-y-4">
            <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-2">
              <Skeleton className="h-[25rem] w-full rounded-[28px]" label="Loading membership plan" />
              <Skeleton className="h-[25rem] w-full rounded-[28px]" label="Loading membership plan" />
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
          <div className={gridColsClass}>
            {plans.map((plan, index) => (
              <Reveal key={plan.id} delayIndex={index}>
                <PricingCard plan={plan} />
              </Reveal>
            ))}
          </div>
        )}
      </Container>
    </section>
  );
}
