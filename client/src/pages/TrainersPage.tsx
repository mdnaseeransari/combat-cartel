import { SafeImage } from '../components/SafeImage';
import { Seo } from '../components/Seo';
import { Card } from '../components/ui/Card';
import { Container } from '../components/ui/Container';
import { ErrorState } from '../components/ui/ErrorState';
import { Reveal } from '../components/ui/Reveal';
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
      <Container className="py-16 sm:py-20 space-y-12">
        <SectionHeading
          as="h1"
          tabIndex={-1}
          eyebrow="Coaching"
          title="Meet The Coaches"
          highlightWord="Coaches"
          highlightTone="accent"
        />

        {isLoading ? (
          <div className="space-y-4">
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <Skeleton className="h-96 w-full rounded-[28px]" label="Loading trainer profile" />
              <Skeleton className="h-96 w-full rounded-[28px]" label="Loading trainer profile" />
              <Skeleton className="h-96 w-full rounded-[28px]" label="Loading trainer profile" />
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
            {trainers.map((trainer, index) => (
              <Reveal key={trainer.id} delayIndex={index % 3}>
                <Card className="group flex h-full flex-col gap-4 rounded-[28px] p-5 sm:p-6 hover:-translate-y-0.5 hover:border-primary/50">
                  <div className="aspect-square w-full overflow-hidden rounded-[20px] border border-border bg-bg">
                    <SafeImage
                      src={trainer.photoUrl}
                      alt={`${trainer.name} — ${trainer.title}`}
                      width={800}
                      height={800}
                      className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                    />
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
                        className="rounded-full border border-border bg-bg px-3 py-1 text-xs font-medium text-primary"
                      >
                        {spec}
                      </li>
                    ))}
                  </ul>
                ) : null}

                  <p className="text-sm leading-relaxed text-text-muted">{trainer.bio}</p>
                </Card>
              </Reveal>
            ))}
          </div>
        )}
      </Container>
    </>
  );
}
