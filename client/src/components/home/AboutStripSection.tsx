import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useDelayedLoading, useSiteSettings } from '../../hooks/usePublicApi';
import { Reveal } from '../Reveal';
import { Container } from '../ui/Container';
import { ErrorState } from '../ui/ErrorState';
import { SectionHeading } from '../ui/SectionHeading';
import { DelayedLoadingBanner, Skeleton } from '../ui/Skeleton';

export function AboutStripSection() {
  const { data: settings, isLoading, isError, refetch } = useSiteSettings();
  const isSlowLoading = useDelayedLoading(isLoading);

  return (
    <section className="relative overflow-hidden border-b border-border bg-gradient-to-b from-surface/80 to-bg py-20 sm:py-28">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px surface-divider-glow"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 h-72 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/12 blur-3xl"
      />
      <Container className="relative space-y-10">
        <Reveal>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <SectionHeading eyebrow="Who We Are" title="Built On Discipline" highlightWord="Discipline" />
            <Link
              to="/about"
              className="group inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-primary transition-colors duration-200 hover:text-text"
            >
              <span>Learn more about Combat Cartel</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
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
          <div className="space-y-10">
            <Reveal delayIndex={1}>
              <p className="max-w-2xl text-lg leading-relaxed text-text-muted">
                {settings.aboutText}
              </p>
            </Reveal>

            {settings.stats.length > 0 ? (
              <dl className="grid gap-5 sm:grid-cols-3">
                {settings.stats.map((stat, index) => (
                  <Reveal key={`${stat.label}-${index}`} delayIndex={index}>
                    <div className="relative rounded-xl bg-surface/65 backdrop-blur-xl border border-text/5 border-t-text/15 p-6 shadow-2xl shadow-bg/95 ring-1 ring-inset ring-text/10 transition-[border-color,box-shadow,transform] duration-300 hover:-translate-y-1 hover:border-primary/40">
                      <dt className="text-xs font-medium tracking-wider text-text-muted uppercase">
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
