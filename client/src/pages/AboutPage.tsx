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
        description="[PLACEHOLDER] Learn about Combat Cartel's coaching philosophy, training stats, and gym highlights."
        canonicalPath="/about"
      />
      <Container className="py-14 space-y-12">
        <SectionHeading
          as="h1"
          tabIndex={-1}
          eyebrow="About"
          title="Inside Combat Cartel"
          highlightWord="Cartel"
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
            <div className="space-y-6">
              <p className="max-w-3xl text-base leading-relaxed text-text-muted">
                {settings.aboutText}
              </p>

              {settings.stats.length > 0 ? (
                <dl className="grid gap-4 sm:grid-cols-3">
                  {settings.stats.map((stat, index) => (
                    <div
                      key={`${stat.label}-${index}`}
                      className="rounded-xl border border-border bg-surface p-5"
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
          ) : (
            <Card>
              <p className="text-sm text-text-muted">No gym overview available yet.</p>
            </Card>
          )}
        </section>

        <section aria-labelledby="highlights-heading" className="space-y-6">
          <h2
            id="highlights-heading"
            className="font-display text-3xl tracking-wide uppercase text-text"
          >
            Why Train Here
          </h2>

          {highlightsQuery.isLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Skeleton className="h-32 w-full" label="Loading highlight" />
              <Skeleton className="h-32 w-full" label="Loading highlight" />
              <Skeleton className="h-32 w-full" label="Loading highlight" />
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
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {highlights.map((item) => (
                <Card key={item.id} className="space-y-2">
                  <h3 className="font-display text-2xl tracking-wide uppercase text-text">
                    {item.title}
                  </h3>
                  <p className="text-sm text-text-muted">{item.text}</p>
                </Card>
              ))}
            </div>
          )}
        </section>

        <Card className="flex flex-col items-start justify-between gap-4 border-primary/40 bg-surface-elevated sm:flex-row sm:items-center">
          <div className="space-y-1">
            <h2 className="font-display text-3xl tracking-wide uppercase text-text">
              Ready to step onto the mat?
            </h2>
            <p className="text-sm text-text-muted">
              Book your first coached trial class and meet the team.
            </p>
          </div>
          <Button to="/trial" className="shrink-0">
            Book Free Trial
          </Button>
        </Card>
      </Container>
    </>
  );
}
