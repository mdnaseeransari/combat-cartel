import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useDelayedLoading, usePricing } from '../../hooks/usePublicApi';
import { PricingCard } from '../PricingCard';
import { Reveal } from '../Reveal';
import { Card } from '../ui/Card';
import { Container } from '../ui/Container';
import { ErrorState } from '../ui/ErrorState';
import { SectionHeading } from '../ui/SectionHeading';
import { DelayedLoadingBanner, Skeleton } from '../ui/Skeleton';

export function PricingPreviewSection() {
  const { data: plans, isLoading, isError, refetch } = usePricing();
  const isSlowLoading = useDelayedLoading(isLoading);

  return (
    <section className="relative overflow-hidden border-b border-border bg-bg py-20 sm:py-28">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px surface-divider-glow"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 h-80 w-[28rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/15 blur-3xl"
      />
      <Container className="relative space-y-10">
        <Reveal>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-3">
              <SectionHeading
                eyebrow="Memberships"
                title="Simple Monthly Plans"
                highlightWord="Plans"
              />
              <p className="max-w-2xl text-lg leading-relaxed text-text-muted">
                Transparent monthly training options with coaching included from day one.
              </p>
            </div>
            <Link
              to="/pricing"
              className="group inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-primary transition-colors duration-200 hover:text-text"
            >
              <span>Compare membership plans</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </div>
        </Reveal>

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
