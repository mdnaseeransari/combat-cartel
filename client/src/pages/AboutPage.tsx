import { Reveal } from '../components/Reveal';
import { Seo } from '../components/Seo';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Container } from '../components/ui/Container';
import { ErrorState } from '../components/ui/ErrorState';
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
      <section className="relative overflow-hidden py-20 sm:py-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-primary/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-0 h-80 w-80 rounded-full bg-primary/10 blur-3xl"
        />
        <Container className="relative space-y-14">
          <SectionHeading
            as="h1"
            tabIndex={-1}
            eyebrow="About"
            title="Inside Combat Cartel"
            highlightWord="Cartel"
          />

          <section aria-labelledby="story-heading" className="space-y-6">
            <h2 id="story-heading" className="font-display text-3xl sm:text-4xl tracking-wide uppercase text-text">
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
                <p className="max-w-2xl text-lg leading-relaxed text-text-muted">
                  {settings.aboutText}
                </p>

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
                className="font-display text-3xl sm:text-4xl tracking-wide uppercase text-text"
              >
                Why Train Here
              </h2>
            </Reveal>

            {highlightsQuery.isLoading ? (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                <Skeleton className="h-32 w-full rounded-xl" label="Loading highlight" />
                <Skeleton className="h-32 w-full rounded-xl" label="Loading highlight" />
                <Skeleton className="h-32 w-full rounded-xl" label="Loading highlight" />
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
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {highlights.map((item, index) => (
                  <Reveal key={item.id} delayIndex={index} className="h-full">
                    <Card className="h-full space-y-2.5 bg-surface/65 backdrop-blur-xl border border-text/5 border-t-text/15 p-6 shadow-2xl shadow-bg/95 ring-1 ring-inset ring-text/10 hover:-translate-y-1 hover:border-primary/45">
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
            <Card className="relative overflow-hidden bg-surface/65 backdrop-blur-xl border border-text/5 border-t-text/15 p-8 sm:p-10 shadow-2xl shadow-bg/95 ring-1 ring-inset ring-text/10 flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-12 -bottom-12 h-44 w-44 rounded-full bg-accent/15 blur-2xl"
              />
              <div className="relative space-y-2">
                <h2 className="font-display text-3xl sm:text-4xl tracking-wide uppercase text-text">
                  Ready to step onto the mat?
                </h2>
                <p className="max-w-2xl text-base leading-relaxed text-text-muted">
                  Book your first coached trial class and meet the team.
                </p>
              </div>
              <Button to="/trial" className="relative shrink-0">
                Book Free Trial
              </Button>
            </Card>
          </Reveal>
        </Container>
      </section>
    </>
  );
}
