import { Award, Quote } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { Seo } from '../components/Seo';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Container } from '../components/ui/Container';
import { ErrorState } from '../components/ui/ErrorState';
import { SectionHeading } from '../components/ui/SectionHeading';
import { DelayedLoadingBanner, Skeleton } from '../components/ui/Skeleton';
import {
  useAchievements,
  useDelayedLoading,
  useHighlights,
  useSiteSettings,
  useTestimonials,
  useTrainers,
} from '../hooks/usePublicApi';

export default function AboutPage() {
  const settingsQuery = useSiteSettings();
  const highlightsQuery = useHighlights();
  const achievementsQuery = useAchievements();
  const trainersQuery = useTrainers();
  const testimonialsQuery = useTestimonials();
  const isSlowLoading = useDelayedLoading(
    settingsQuery.isLoading || highlightsQuery.isLoading,
  );

  const settings = settingsQuery.data;
  const highlights = highlightsQuery.data ?? [];
  const achievements = achievementsQuery.data ?? [];
  const coachesPreview = (trainersQuery.data ?? []).slice(0, 4);
  const testimonials = testimonialsQuery.data ?? [];

  return (
    <>
      <Seo
        title="About"
        description="Learn about Combat Cartel's coaching philosophy, training stats, achievements, coaches, and gym highlights."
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

        {achievements.length > 0 ? (
          <section aria-labelledby="achievements-heading" className="space-y-6">
            <h2
              id="achievements-heading"
              className="font-display text-3xl tracking-wide uppercase text-text"
            >
              Titles &amp; Achievements
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {achievements.map((item) => (
                <Card key={item.id} className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Award className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                      <h3 className="font-display text-2xl tracking-wide uppercase text-text">
                        {item.title}
                      </h3>
                    </div>
                    {item.year !== null ? (
                      <span className="shrink-0 rounded-full border border-border bg-bg px-2.5 py-0.5 text-xs font-semibold text-accent">
                        {item.year}
                      </span>
                    ) : null}
                  </div>
                  {item.description ? (
                    <p className="text-sm text-text-muted">{item.description}</p>
                  ) : null}
                </Card>
              ))}
            </div>
          </section>
        ) : null}

        {coachesPreview.length > 0 ? (
          <section aria-labelledby="coaches-preview-heading" className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2
                id="coaches-preview-heading"
                className="font-display text-3xl tracking-wide uppercase text-text"
              >
                Meet our coaches
              </h2>
              <Button to="/trainers" variant="secondary" className="min-h-[44px]">
                View All Coaches
              </Button>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {coachesPreview.map((trainer) => (
                <Card key={trainer.id} className="flex flex-col gap-3 p-4">
                  <div className="aspect-square w-full overflow-hidden rounded-lg border border-border bg-bg">
                    <SafeImage
                      src={trainer.photoUrl}
                      alt={`${trainer.name} — ${trainer.title}`}
                      width={600}
                      height={600}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="space-y-0.5">
                    <h3 className="font-display text-2xl tracking-wide uppercase text-text">
                      {trainer.name}
                    </h3>
                    <p className="text-xs font-semibold tracking-wider text-accent uppercase">
                      {trainer.title}
                    </p>
                  </div>
                  {trainer.achievements.length > 0 ? (
                    <ul className="space-y-1 text-xs text-text-muted" aria-label="Coach achievements">
                      {trainer.achievements.map((ach, idx) => (
                        <li key={`${trainer.id}-prev-ach-${idx}`} className="flex items-start gap-1.5">
                          <span aria-hidden="true" className="text-accent">•</span>
                          <span className="text-text">{ach}</span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </Card>
              ))}
            </div>
          </section>
        ) : null}

        {testimonials.length > 0 ? (
          <section aria-labelledby="about-testimonials-heading" className="space-y-6">
            <h2
              id="about-testimonials-heading"
              className="font-display text-3xl tracking-wide uppercase text-text"
            >
              Testimonials
            </h2>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {testimonials.map((item) => (
                <Card key={item.id} className="flex h-full flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <Quote className="h-4 w-4 text-accent" aria-hidden="true" />
                    <blockquote className="text-sm leading-relaxed text-text-muted">
                      {item.quote}
                    </blockquote>
                  </div>
                  <div className="border-t border-border pt-3">
                    <p className="font-display text-xl tracking-wide uppercase text-text">
                      {item.name}
                    </p>
                    {item.detail ? (
                      <p className="text-xs text-primary">{item.detail}</p>
                    ) : null}
                  </div>
                </Card>
              ))}
            </div>
          </section>
        ) : null}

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
