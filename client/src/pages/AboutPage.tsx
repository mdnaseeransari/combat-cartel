import { Seo } from '../components/Seo';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Container } from '../components/ui/Container';
import { ErrorState } from '../components/ui/ErrorState';
import { Reveal } from '../components/ui/Reveal';
import { SectionHeading } from '../components/ui/SectionHeading';
import { DelayedLoadingBanner, Skeleton } from '../components/ui/Skeleton';
import { useDelayedLoading, useHighlights, useSiteSettings } from '../hooks/usePublicApi';

export default function AboutPage() {
  const settingsQuery = useSiteSettings();
  const highlightsQuery = useHighlights();
  const isSlowLoading = useDelayedLoading(
    settingsQuery.isLoading || highlightsQuery.isLoading,
  );

  const settings = settingsQuery.data;
  const highlights = highlightsQuery.data ?? [];

  return (
    <>
      <Seo
        title="About"
        description="Learn about Combat Cartel's coaching philosophy, training stats, and gym highlights."
        canonicalPath="/about"
      />
      <Container className="py-16 sm:py-20 space-y-14 sm:space-y-16">
        <SectionHeading
          as="h1"
          tabIndex={-1}
          eyebrow="About"
          title="Inside Combat Cartel"
          highlightWord="Cartel"
          highlightTone="accent"
        />

        <section aria-labelledby="story-heading" className="space-y-6">
          <h2 id="story-heading" className="font-display text-3xl tracking-wide uppercase text-text">
            Our Story
          </h2>

          {settingsQuery.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-5 w-full max-w-3xl" label="Loading gym story" />
              <Skeleton className="h-5 w-5/6 max-w-2xl" label="Loading gym story" />
              <DelayedLoadingBanner visible={isSlowLoading} />
            </div>
          ) : settingsQuery.isError ? (
            <ErrorState
              message="Could not load our story right now."
              onRetry={() => void settingsQuery.refetch()}
            />
          ) : settings ? (
            <div className="space-y-8">
              <p className="max-w-3xl text-base sm:text-lg leading-relaxed text-text-muted">
                {settings.aboutText}
              </p>

              {settings.stats.length > 0 ? (
                <dl className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
                  {settings.stats.map((stat, index) => (
                    <Reveal key={`${stat.label}-${index}`} delayIndex={index}>
                      <div className="rounded-[24px] border border-border bg-surface p-6">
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
            </div>
          ) : (
            <Card>
              <p className="text-sm text-text-muted">No gym overview available yet.</p>
            </Card>
          )}
        </section>

        <section aria-labelledby="highlights-heading" className="space-y-6">
          <Reveal>
            <h2
              id="highlights-heading"
              className="font-display text-3xl tracking-wide uppercase text-text"
            >
              Why Train Here
            </h2>
          </Reveal>

          {highlightsQuery.isLoading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <Skeleton className="h-36 w-full rounded-[24px]" label="Loading highlight" />
              <Skeleton className="h-36 w-full rounded-[24px]" label="Loading highlight" />
              <Skeleton className="h-36 w-full rounded-[24px]" label="Loading highlight" />
            </div>
          ) : highlightsQuery.isError ? (
            <ErrorState
              message="Could not load highlights right now."
              onRetry={() => void highlightsQuery.refetch()}
            />
          ) : highlights.length === 0 ? (
            <Card>
              <p className="text-sm text-text-muted">No highlights listed right now.</p>
            </Card>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {highlights.map((item, index) => (
                <Reveal key={item.id} delayIndex={index % 3}>
                  <Card className="h-full space-y-2.5 hover:-translate-y-0.5 hover:border-primary/50">
                    <h3 className="font-display text-2xl tracking-wide uppercase text-text">
                      {item.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-text-muted">{item.text}</p>
                  </Card>
                </Reveal>
              ))}
            </div>
          )}
        </section>

        <Reveal>
          <Card className="flex flex-col items-start justify-between gap-6 rounded-[32px] bg-[radial-gradient(ellipse_at_top_right,color-mix(in_srgb,var(--color-primary)_14%,transparent),transparent_65%),var(--color-surface)] p-8 sm:p-10 sm:flex-row sm:items-center">
            <div className="space-y-1.5">
              <h2 className="font-display text-3xl sm:text-4xl tracking-wide uppercase text-text">
                Ready to step onto the mat?
              </h2>
              <p className="text-sm sm:text-base text-text-muted">
                Book your first coached trial class and meet the team.
              </p>
            </div>
            <Button to="/trial" className="shrink-0">
              Book Free Trial
            </Button>
          </Card>
        </Reveal>
      </Container>
    </>
  );
}
