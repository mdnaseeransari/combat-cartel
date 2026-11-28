import { useCallback, useEffect, useState, type KeyboardEvent } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useClasses, useDelayedLoading } from '../../hooks/usePublicApi';
import { SafeImage } from '../SafeImage';
import { Card } from '../ui/Card';
import { Container } from '../ui/Container';
import { ErrorState } from '../ui/ErrorState';
import { SectionHeading } from '../ui/SectionHeading';
import { DelayedLoadingBanner, Skeleton } from '../ui/Skeleton';

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function ClassesCarouselSection() {
  const { data: classes, isLoading, isError, refetch } = useClasses();
  const isSlowLoading = useDelayedLoading(isLoading);

  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: 'start',
    loop: false,
    duration: prefersReducedMotion() ? 0 : 25,
  });

  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const syncButtons = useCallback(() => {
    if (!emblaApi) return;
    setCanPrev(emblaApi.canScrollPrev());
    setCanNext(emblaApi.canScrollNext());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return undefined;
    emblaApi.on('select', syncButtons);
    emblaApi.on('reInit', syncButtons);
    const frameId = window.requestAnimationFrame(syncButtons);
    return () => {
      window.cancelAnimationFrame(frameId);
      emblaApi.off('select', syncButtons);
      emblaApi.off('reInit', syncButtons);
    };
  }, [emblaApi, syncButtons, classes]);

  const scrollPrev = () => {
    emblaApi?.scrollPrev(prefersReducedMotion());
  };

  const scrollNext = () => {
    emblaApi?.scrollNext(prefersReducedMotion());
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      scrollPrev();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      scrollNext();
    }
  };

  return (
    <section className="border-b border-border bg-bg py-14">
      <Container className="space-y-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading
            eyebrow="Disciplines"
            title="Training Programs"
            highlightWord="Programs"
          />

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={scrollPrev}
              disabled={!canPrev}
              aria-label="Previous classes"
              className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border bg-surface text-text hover:bg-surface-elevated disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={scrollNext}
              disabled={!canNext}
              aria-label="Next classes"
              className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border bg-surface text-text hover:bg-surface-elevated disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <Skeleton className="h-72 w-full" label="Loading class card" />
              <Skeleton className="h-72 w-full hidden sm:block" label="Loading class card" />
              <Skeleton className="h-72 w-full hidden lg:block" label="Loading class card" />
            </div>
            <DelayedLoadingBanner visible={isSlowLoading} />
          </div>
        ) : isError ? (
          <ErrorState
            message="Could not load classes right now."
            onRetry={() => void refetch()}
          />
        ) : !classes || classes.length === 0 ? (
          <Card>
            <p className="text-sm text-text-muted">No classes are currently listed.</p>
          </Card>
        ) : (
          <div
            role="region"
            aria-roledescription="carousel"
            aria-label="Training classes"
            tabIndex={0}
            onKeyDown={handleKeyDown}
            className="overflow-hidden outline-none"
            ref={emblaRef}
          >
            <div className="flex gap-5">
              {classes.map((cls) => (
                <div
                  key={cls.id}
                  className="min-w-0 flex-[0_0_85%] sm:flex-[0_0_48%] lg:flex-[0_0_32%]"
                >
                  <Card className="flex h-full flex-col justify-between gap-4 p-4">
                    <div className="space-y-3">
                      <div className="aspect-[4/3] w-full overflow-hidden rounded-lg border border-border bg-bg">
                        <SafeImage
                          src={cls.imageUrl}
                          alt={cls.name}
                          width={800}
                          height={600}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <h3 className="font-display text-2xl tracking-wide uppercase text-text">
                        {cls.name}
                      </h3>
                      <p className="text-sm text-text-muted line-clamp-3">{cls.description}</p>
                    </div>

                    <Link
                      to="/classes"
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-text transition-colors"
                    >
                      <span>View timetable</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Card>
                </div>
              ))}
            </div>
          </div>
        )}
      </Container>
    </section>
  );
}
