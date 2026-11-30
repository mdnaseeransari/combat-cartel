import { useCallback, useEffect, useState } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useClasses, useDelayedLoading } from '../../hooks/usePublicApi';
import { Reveal } from '../Reveal';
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

  return (
    <section className="relative overflow-hidden border-b border-border bg-bg py-20 sm:py-28">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-0 h-80 w-80 rounded-full bg-primary/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-10 h-72 w-72 rounded-full bg-primary/10 blur-3xl"
      />
      <Container className="relative space-y-10">
        <Reveal>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-3">
              <SectionHeading
                eyebrow="Disciplines"
                title="Training Programs"
                highlightWord="Programs"
              />
              <p className="max-w-2xl text-lg leading-relaxed text-text-muted">
                Structured technical sessions across striking, grappling, and conditioning.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={scrollPrev}
                disabled={!canPrev}
                aria-label="Previous classes"
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-surface/65 backdrop-blur-xl border border-text/5 border-t-text/15 text-text shadow-xl shadow-bg/90 ring-1 ring-inset ring-text/10 transition-[background-color,border-color,transform] duration-150 hover:border-primary/60 hover:bg-surface-elevated/80 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={scrollNext}
                disabled={!canNext}
                aria-label="Next classes"
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-surface/65 backdrop-blur-xl border border-text/5 border-t-text/15 text-text shadow-xl shadow-bg/90 ring-1 ring-inset ring-text/10 transition-[background-color,border-color,transform] duration-150 hover:border-primary/60 hover:bg-surface-elevated/80 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </Reveal>

        {isLoading ? (
          <div className="space-y-4">
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <Skeleton className="h-[25rem] sm:h-[24rem] w-full rounded-xl" label="Loading class card" />
              <Skeleton className="h-[25rem] sm:h-[24rem] w-full rounded-xl hidden sm:block" label="Loading class card" />
              <Skeleton className="h-[25rem] sm:h-[24rem] w-full rounded-xl hidden lg:block" label="Loading class card" />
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
              className="overflow-hidden py-2"
              ref={emblaRef}
            >
              <div className="flex gap-5">
                {classes.map((cls) => {
                  const isPlaceholder = cls.imageUrl.startsWith('/placeholders/');

                  return (
                    <div
                      key={cls.id}
                      className="min-w-0 flex-[0_0_85%] sm:flex-[0_0_48%] lg:flex-[0_0_32%]"
                    >
                      <Card className="group flex h-full flex-col justify-between gap-4 bg-surface/65 backdrop-blur-xl border border-text/5 border-t-text/15 p-5 shadow-2xl shadow-bg/95 ring-1 ring-inset ring-text/10 hover:-translate-y-1 hover:border-primary/45">
                        <div className="space-y-3.5">
                          <div className="aspect-[4/3] w-full overflow-hidden rounded-lg border border-primary/25 bg-bg">
                            {isPlaceholder ? (
                              <div
                                role="img"
                                aria-label={cls.name}
                                className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_center,color-mix(in_srgb,var(--color-primary)_18%,var(--color-surface))_0%,var(--color-bg)_78%)] ring-1 ring-inset ring-text/5 transition-transform duration-300 ease-out group-hover:scale-105"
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
                                className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                              />
                            )}
                          </div>
                          <h3 className="font-display text-2xl tracking-wide uppercase text-text">
                            {cls.name}
                          </h3>
                          <p className="text-sm leading-relaxed text-text-muted line-clamp-3">
                            {cls.description}
                          </p>
                        </div>

                        <Link
                          to="/classes"
                          aria-label={`View timetable for ${cls.name}`}
                          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-primary transition-colors duration-200 hover:text-text"
                        >
                          <span>View timetable</span>
                          <ArrowRight
                            className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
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
