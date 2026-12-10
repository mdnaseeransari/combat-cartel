import { Quote } from 'lucide-react';
import { useDelayedLoading, useTestimonials } from '../../hooks/usePublicApi';
import { Card } from '../ui/Card';
import { Container } from '../ui/Container';
import { ErrorState } from '../ui/ErrorState';
import { SectionHeading } from '../ui/SectionHeading';
import { DelayedLoadingBanner, Skeleton } from '../ui/Skeleton';

export function TestimonialsSection() {
  const { data: testimonials, isLoading, isError, refetch } = useTestimonials();
  const isSlowLoading = useDelayedLoading(isLoading);
  const items = testimonials ?? [];

  if (!isLoading && !isError && items.length === 0) {
    return null;
  }

  return (
    <section className="border-b border-border bg-surface py-14">
      <Container className="space-y-8">
        <SectionHeading
          eyebrow="Testimonials"
          title="Voices From The Mat"
          highlightWord="Mat"
        />

        {isLoading ? (
          <div className="space-y-4">
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              <Skeleton className="h-44 w-full rounded-xl" label="Loading testimonial" />
              <Skeleton className="h-44 w-full rounded-xl" label="Loading testimonial" />
              <Skeleton className="h-44 w-full rounded-xl hidden lg:block" label="Loading testimonial" />
            </div>
            <DelayedLoadingBanner visible={isSlowLoading} />
          </div>
        ) : isError ? (
          <ErrorState
            message="Could not load testimonials right now."
            onRetry={() => void refetch()}
          />
        ) : (
          <div
            className={
              items.length === 1
                ? 'mx-auto grid max-w-xl gap-6'
                : items.length === 2
                  ? 'mx-auto grid max-w-4xl gap-6 md:grid-cols-2'
                  : 'grid gap-6 md:grid-cols-2 lg:grid-cols-3'
            }
          >
            {items.map((item) => (
              <Card key={item.id} className="flex h-full flex-col justify-between gap-4 bg-bg p-6">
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
                    <p className="text-xs font-medium tracking-wider text-primary uppercase">
                      {item.detail}
                    </p>
                  ) : null}
                </div>
              </Card>
            ))}
          </div>
        )}
      </Container>
    </section>
  );
}
