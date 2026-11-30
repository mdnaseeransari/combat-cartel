import { useCallback, useEffect, useState } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useClasses, useDelayedLoading } from '../../hooks/usePublicApi';
import { SafeImage } from '../SafeImage';
import { Card } from '../ui/Card';
import { Container } from '../ui/Container';
import { ErrorState } from '../ui/ErrorState';
import { Reveal } from '../ui/Reveal';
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

  return (
    <section className="border-b border-text/10 bg-bg py-12 sm:py-16">
      <Container className="space-y-6">
        <Reveal>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-2.5">
              <SectionHeading
                eyebrow="Disciplines"
                title="Training Programs"
                highlightWord="Programs"
              />
              <p className="max-w-2xl text-base font-normal leading-relaxed text-text-muted">
                Structured technical sessions across striking, grappling, and conditioning.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={scrollPrev}
                disabled={!canPrev}
                aria-label="Previous classes"
                className="inline-flex h-11 w-11 items-center justify-center rounded-md bg-surface-elevated text-text shadow-lg shadow-bg/50 transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:scale-[1.02] hover:bg-surface hover:text-primary active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed disabled:transform-none cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={scrollNext}
                disabled={!canNext}
                aria-label="Next classes"
                className="inline-flex h-11 w-11 items-center justify-center rounded-md bg-surface-elevated text-text shadow-lg shadow-bg/50 transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:scale-[1.02] hover:bg-surface hover:text-primary active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed disabled:transform-none cursor-pointer"
              >
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </Reveal>

        {isLoading ? (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Skeleton className="h-[22rem] sm:h-[21rem] w-full rounded-lg" label="Loading class card" />
              <Skeleton className="h-[22rem] sm:h-[21rem] w-full rounded-lg hidden sm:block" label="Loading class card" />
              <Skeleton className="h-[22rem] sm:h-[21rem] w-full rounded-lg hidden lg:block" label="Loading class card" />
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
          <Reveal delayIndex={1}>
            <div
              role="region"
              aria-roledescription="carousel"
              aria-label="Training classes"
              className="overflow-hidden py-1"
              ref={emblaRef}
            >
              <div className="flex gap-4">
                {classes.map((cls) => {
                  const isPlaceholder = cls.imageUrl.startsWith('/placeholders/');

                  return (
                    <div
                      key={cls.id}
                      className="min-w-0 flex-[0_0_85%] sm:flex-[0_0_48%] lg:flex-[0_0_32%]"
                    >
                      <Card className="group flex h-full flex-col justify-between gap-4 rounded-lg bg-surface-elevated p-5 shadow-lg shadow-bg/50 hover:scale-[1.02]">
                        <div className="space-y-3">
                          <div className="aspect-[4/3] w-full overflow-hidden rounded-md bg-bg">
                            {isPlaceholder ? (
                              <div
                                role="img"
                                aria-label={cls.name}
                                className="flex h-full w-full items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_center,color-mix(in_srgb,var(--color-primary)_14%,var(--color-surface))_0%,var(--color-bg)_78%)]"
                              >
                                <span className="select-none px-3 text-center font-display text-lg sm:text-xl tracking-[0.22em] text-primary/45 uppercase">
                                  [ COMBAT CARTEL ]
                                </span>
                              </div>
                            ) : (
                              <SafeImage
                                src={cls.imageUrl}
                                alt={cls.name}
                                width={800}
                                height={600}
                                className="h-full w-full object-cover transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                              />
                            )}
                          </div>
                          <h3 className="font-display text-xl sm:text-2xl tracking-wide uppercase text-text">
                            {cls.name}
                          </h3>
                          <p className="text-sm font-normal leading-relaxed text-text-muted line-clamp-3">
                            {cls.description}
                          </p>
                        </div>

                        <Link
                          to="/classes"
                          aria-label={`View timetable for ${cls.name}`}
                          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-primary transition-colors duration-150 hover:text-text"
                        >
                          <span>View timetable</span>
                          <ArrowRight
                            className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1"
                            aria-hidden="true"
                          />
                        </Link>
                      </Card>
                    </div>
                  );
                })}
              </div>
            </div>
          </Reveal>
        )}
      </Container>
    </section>
  );
}
