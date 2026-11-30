import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useDelayedLoading, useSiteSettings } from '../../hooks/usePublicApi';
import { SafeImage } from '../SafeImage';
import { Container } from '../ui/Container';
import { ErrorState } from '../ui/ErrorState';
import { Reveal } from '../ui/Reveal';
import { SectionHeading } from '../ui/SectionHeading';
import { DelayedLoadingBanner, Skeleton } from '../ui/Skeleton';

export function AboutStripSection() {
  const { data: settings, isLoading, isError, refetch } = useSiteSettings();
  const isSlowLoading = useDelayedLoading(isLoading);

  return (
    <section className="border-b border-border bg-surface py-16 sm:py-24">
      <Container className="space-y-10">
        <Reveal>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <SectionHeading
              eyebrow="Who We Are"
              title="Built On Discipline"
              highlightWord="Discipline"
              highlightTone="accent"
            />
            <Link
              to="/about"
              className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-primary hover:text-text transition-colors"
            >
              <span>Learn more about Combat Cartel</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </Reveal>

        {isLoading ? (
          <div className="space-y-8">
            <div className="space-y-2.5">
              <Skeleton className="h-5 w-full max-w-2xl" label="Loading gym overview" />
              <Skeleton className="h-5 w-4/5 max-w-xl" label="Loading gym overview" />
            </div>
            <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
              <Skeleton className="h-28 w-full rounded-[24px]" label="Loading gym metric" />
              <Skeleton className="h-28 w-full rounded-[24px]" label="Loading gym metric" />
              <Skeleton className="h-28 w-full rounded-[24px]" label="Loading gym metric" />
              <Skeleton className="h-28 w-full rounded-[24px]" label="Loading gym metric" />
            </div>
            <Skeleton className="aspect-[16/8] sm:aspect-[21/9] w-full rounded-[28px]" label="Loading gym photo" />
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
              <p className="max-w-3xl text-base sm:text-lg leading-relaxed text-text-muted">
                {settings.aboutText}
              </p>
            </Reveal>

            {settings.stats.length > 0 ? (
              <dl className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
                {settings.stats.map((stat, index) => (
                  <Reveal key={`${stat.label}-${index}`} delayIndex={index}>
                    <div className="rounded-[24px] border border-border bg-bg p-6">
                      <dd className="font-display text-4xl sm:text-5xl leading-none tracking-wide text-text">
                        {stat.value}
                        {stat.suffix ? (
                          <span className="ml-1 text-accent">{stat.suffix}</span>
                        ) : null}
                      </dd>
                      <dt className="mt-2.5 text-xs font-medium tracking-wider text-text-muted uppercase">
                        {stat.label}
                      </dt>
                    </div>
                  </Reveal>
                ))}
              </dl>
            ) : null}

            <Reveal delayIndex={1}>
              <div className="aspect-[16/8] sm:aspect-[21/9] w-full overflow-hidden rounded-[28px] border border-border bg-bg shadow-xl shadow-bg/40">
                <SafeImage
                  src="/placeholders/gallery-1.svg"
                  alt="Combat Cartel training floor and bags"
                  width={1200}
                  height={514}
                  sizes="(max-width: 1280px) 100vw, 1152px"
                  className="h-full w-full object-cover"
                />
              </div>
            </Reveal>
          </div>
        ) : null}
      </Container>
    </section>
  );
}
