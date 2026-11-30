import { Reveal } from '../components/Reveal';
import { SafeImage } from '../components/SafeImage';
import { Seo } from '../components/Seo';
import { Card } from '../components/ui/Card';
import { Container } from '../components/ui/Container';
import { ErrorState } from '../components/ui/ErrorState';
import { SectionHeading } from '../components/ui/SectionHeading';
import { DelayedLoadingBanner, Skeleton } from '../components/ui/Skeleton';
import { useDelayedLoading, useTrainers } from '../hooks/usePublicApi';

export default function TrainersPage() {
  const { data: trainers, isLoading, isError, refetch } = useTrainers();
  const isSlowLoading = useDelayedLoading(isLoading);

  return (
    <>
      <Seo
        title="Trainers"
        description="Meet the Combat Cartel coaching staff across MMA, Boxing, Muay Thai, Grappling, and Conditioning."
        canonicalPath="/trainers"
      />
      <section className="relative overflow-hidden py-20 sm:py-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/3 h-80 w-80 rounded-full bg-primary/15 blur-3xl"
        />
        <Container className="relative space-y-12">
          <div className="space-y-3">
            <SectionHeading
              as="h1"
              tabIndex={-1}
              eyebrow="Coaching"
              title="Meet The Coaches"
              highlightWord="Coaches"
            />
            <p className="max-w-2xl text-lg leading-relaxed text-text-muted">
              Learn from experienced fighters and strength coaches dedicated to technical growth.
            </p>
          </div>

          {isLoading ? (
            <div className="space-y-4">
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                <Skeleton className="h-96 w-full rounded-xl" label="Loading trainer profile" />
                <Skeleton className="h-96 w-full rounded-xl" label="Loading trainer profile" />
                <Skeleton className="h-96 w-full rounded-xl" label="Loading trainer profile" />
              </div>
              <DelayedLoadingBanner visible={isSlowLoading} />
            </div>
          ) : isError ? (
            <ErrorState
              message="Could not load trainers right now."
              onRetry={() => void refetch()}
            />
          ) : !trainers || trainers.length === 0 ? (
            <Card>
              <p className="text-sm text-text-muted">No trainer profiles are currently listed.</p>
            </Card>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {trainers.map((trainer, index) => {
                const isPlaceholder = trainer.photoUrl.startsWith('/placeholders/');
                return (
                  <Reveal key={trainer.id} delayIndex={index} className="h-full">
                    <Card className="group flex h-full flex-col gap-4 bg-surface/65 backdrop-blur-xl border border-text/5 border-t-text/15 p-5 shadow-2xl shadow-bg/95 ring-1 ring-inset ring-text/10 hover:-translate-y-1 hover:border-primary/45">
                      <div className="aspect-square w-full overflow-hidden rounded-lg border border-primary/25 bg-bg">
                        {isPlaceholder ? (
                          <div
                            role="img"
                            aria-label={`${trainer.name} — ${trainer.title}`}
                            className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_center,color-mix(in_srgb,var(--color-primary)_18%,var(--color-surface))_0%,var(--color-bg)_78%)] ring-1 ring-inset ring-text/5 transition-transform duration-300 ease-out group-hover:scale-105"
                          >
                            <span className="select-none px-3 text-center font-display text-lg sm:text-xl tracking-[0.22em] text-primary/45 uppercase">
                              [ COMBAT CARTEL ]
                            </span>
                          </div>
                        ) : (
                          <SafeImage
                            src={trainer.photoUrl}
                            alt={`${trainer.name} — ${trainer.title}`}
                            width={800}
                            height={800}
                            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                          />
                        )}
                      </div>

                      <div className="space-y-1">
                        <h2 className="font-display text-2xl tracking-wide uppercase text-text">
                          {trainer.name}
                        </h2>
                        <p className="text-xs font-semibold tracking-wider text-accent uppercase">
                          {trainer.title}
                        </p>
                      </div>

                      {trainer.specialties.length > 0 ? (
                        <ul className="flex flex-wrap gap-2" aria-label="Specialties">
                          {trainer.specialties.map((spec, idx) => (
                            <li
                              key={`${trainer.id}-spec-${idx}`}
                              className="rounded-full border border-text/10 bg-bg/80 px-3 py-1 text-xs font-medium text-primary"
                            >
                              {spec}
                            </li>
                          ))}
                        </ul>
                      ) : null}

                      <p className="text-sm leading-relaxed text-text-muted">{trainer.bio}</p>
                    </Card>
                  </Reveal>
                );
              })}
            </div>
          )}
        </Container>
      </section>
    </>
  );
}
