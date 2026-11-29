import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useDelayedLoading, useSiteSettings } from '../../hooks/usePublicApi';
import { Container } from '../ui/Container';
import { ErrorState } from '../ui/ErrorState';
import { SectionHeading } from '../ui/SectionHeading';
import { DelayedLoadingBanner, Skeleton } from '../ui/Skeleton';

export function AboutStripSection() {
  const { data: settings, isLoading, isError, refetch } = useSiteSettings();
  const isSlowLoading = useDelayedLoading(isLoading);

  return (
    <section className="border-b border-border bg-surface py-14">
      <Container className="space-y-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading eyebrow="Who We Are" title="Built On Discipline" highlightWord="Discipline" />
          <Link
            to="/about"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-text transition-colors"
          >
            <span>Learn more about Combat Cartel</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {isLoading ? (
          <div className="space-y-8">
            <div className="space-y-2.5">
              <Skeleton className="h-5 w-full max-w-2xl" label="Loading gym overview" />
              <Skeleton className="h-5 w-4/5 max-w-xl" label="Loading gym overview" />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Skeleton className="h-24 w-full rounded-xl" label="Loading gym metric" />
              <Skeleton className="h-24 w-full rounded-xl" label="Loading gym metric" />
              <Skeleton className="h-24 w-full rounded-xl" label="Loading gym metric" />
            </div>
            <DelayedLoadingBanner visible={isSlowLoading} />
          </div>
        ) : isError ? (
          <ErrorState
            message="Could not load gym overview right now."
            onRetry={() => void refetch()}
          />
        ) : settings ? (
          <div className="space-y-8">
            <p className="max-w-3xl text-base leading-relaxed text-text-muted">
              {settings.aboutText}
            </p>

            {settings.stats.length > 0 ? (
              <dl className="grid gap-4 sm:grid-cols-3">
                {settings.stats.map((stat, index) => (
                  <div
                    key={`${stat.label}-${index}`}
                    className="rounded-xl border border-border bg-bg p-5"
                  >
                    <dt className="text-xs font-medium tracking-wider text-text-muted uppercase">
                      {stat.label}
                    </dt>
                    <dd className="mt-1 font-display text-4xl tracking-wide text-primary">
                      {stat.value}
                      {stat.suffix ? (
                        <span className="ml-1 text-2xl text-text">{stat.suffix}</span>
                      ) : null}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : null}
          </div>
        ) : null}
      </Container>
    </section>
  );
}
