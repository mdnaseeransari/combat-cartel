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

  return (
    <section className="border-b border-text/10 bg-bg py-12 sm:py-16">
      <Container className="space-y-6">
        <Reveal>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-3">
              <SectionHeading
                eyebrow="Memberships"
                title="Simple Monthly Plans"
                highlightWord="Plans"
              />
              <p className="max-w-2xl text-base font-normal leading-relaxed text-text-muted">
                Transparent monthly training options with coaching included from day one.
              </p>
            </div>
            <Link
              to="/pricing"
              className="group inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-primary transition-colors duration-150 hover:text-text"
            >
              <span>Compare membership plans</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </div>
        </Reveal>

        {isLoading ? (
          <div className="space-y-4">
            <div className="grid gap-6 md:grid-cols-2">
              <Skeleton className="h-[23rem] w-full rounded-md" label="Loading membership plan" />
              <Skeleton className="h-[23rem] w-full rounded-md" label="Loading membership plan" />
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
            {plans.map((plan, index) => (
              <Reveal key={plan.id} delayIndex={index} className="h-full">
                <PricingCard plan={plan} />
              </Reveal>
            ))}
          </div>
        )}
      </Container>
    </section>
  );
}
