import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useDelayedLoading, useSiteSettings } from '../../hooks/usePublicApi';
import { Container } from '../ui/Container';
import { ErrorState } from '../ui/ErrorState';
import { Reveal } from '../ui/Reveal';
import { SectionHeading } from '../ui/SectionHeading';
import { DelayedLoadingBanner, Skeleton } from '../ui/Skeleton';

export function AboutStripSection() {
  const { data: settings, isLoading, isError, refetch } = useSiteSettings();
  const isSlowLoading = useDelayedLoading(isLoading);

  return (
    <section className="border-b border-text/10 bg-surface py-12 sm:py-16">
      <Container className="space-y-6">
        <Reveal>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <SectionHeading eyebrow="Who We Are" title="Built On Discipline" highlightWord="Discipline" />
            <Link
              to="/about"
              className="group inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-primary transition-colors duration-150 hover:text-text"
            >
              <span>Learn more about Combat Cartel</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </div>
        </Reveal>

        {isLoading ? (
          <div className="space-y-8">
            <div className="space-y-2.5">
              <Skeleton className="h-5 w-full max-w-2xl" label="Loading gym overview" />
              <Skeleton className="h-5 w-4/5 max-w-xl" label="Loading gym overview" />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Skeleton className="h-24 w-full rounded-md" label="Loading gym metric" />
              <Skeleton className="h-24 w-full rounded-md" label="Loading gym metric" />
              <Skeleton className="h-24 w-full rounded-md" label="Loading gym metric" />
            </div>
            <DelayedLoadingBanner visible={isSlowLoading} />
          </div>
        ) : isError ? (
          <ErrorState
            message="Could not load gym overview right now."
            onRetry={() => void refetch()}
          />
        ) : settings ? (
          <div className="space-y-6">
            <Reveal delayIndex={1}>
              <p className="max-w-2xl text-base font-normal leading-relaxed text-text-muted">
                {settings.aboutText}
              </p>
            </Reveal>

            {settings.stats.length > 0 ? (
              <dl className="grid gap-4 sm:grid-cols-3">
                {settings.stats.map((stat, index) => (
                  <Reveal key={`${stat.label}-${index}`} delayIndex={index}>
                    <div className="rounded-lg bg-surface-elevated p-5 shadow-lg shadow-bg/50 transition-[background-color,transform] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:scale-[1.02]">
                      <dt className="text-xs font-semibold tracking-wider text-text-muted uppercase">
                        {stat.label}
                      </dt>
                      <dd className="mt-2 font-display text-4xl tracking-wide text-primary">
                        {stat.value}
                        {stat.suffix ? (
                          <span className="ml-1 text-2xl text-text">{stat.suffix}</span>
                        ) : null}
                      </dd>
                    </div>
                  </Reveal>
                ))}
              </dl>
            ) : null}
          </div>
        ) : null}
      </Container>
    </section>
  );
}
