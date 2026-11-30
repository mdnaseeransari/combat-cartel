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
  const [selectedIndex, setSelectedIndex] = useState(0);

  const syncButtons = useCallback(() => {
    if (!emblaApi) return;
    setCanPrev(emblaApi.canScrollPrev());
    setCanNext(emblaApi.canScrollNext());
    setSelectedIndex(emblaApi.selectedScrollSnap());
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
    <section className="border-b border-border bg-bg py-16 sm:py-24">
      <Container className="space-y-10">
        <Reveal>
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-3">
              <SectionHeading
                eyebrow="Disciplines"
                title="Training Programs"
                highlightWord="Programs"
                highlightTone="accent"
              />
              <p className="max-w-xl text-sm sm:text-base text-text-muted">
                Structured technical sessions across striking, grappling, and fight conditioning.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={scrollPrev}
                disabled={!canPrev}
                aria-label="Previous classes"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-text hover:bg-surface-elevated hover:border-primary/60 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={scrollNext}
                disabled={!canNext}
                aria-label="Next classes"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-text hover:bg-surface-elevated hover:border-primary/60 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </Reveal>

        {isLoading ? (
          <div className="space-y-4">
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <Skeleton className="h-[380px] sm:h-[430px] w-full rounded-[28px]" label="Loading class card" />
              <Skeleton className="h-[380px] sm:h-[430px] w-full rounded-[28px] hidden sm:block" label="Loading class card" />
              <Skeleton className="h-[380px] sm:h-[430px] w-full rounded-[28px] hidden lg:block" label="Loading class card" />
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
              className="overflow-hidden"
              ref={emblaRef}
            >
              <div className="flex gap-5 sm:gap-6">
                {classes.map((cls, index) => {
                  const isActive = index === selectedIndex;

                  return (
                    <div
                      key={cls.id}
                      className="min-w-0 flex-[0_0_88%] sm:flex-[0_0_62%] lg:flex-[0_0_42%]"
                    >
                      <Card className="group relative flex min-h-[380px] sm:min-h-[430px] flex-col justify-end overflow-hidden rounded-[28px] p-0 hover:border-primary/60">
                        <SafeImage
                          src={cls.imageUrl}
                          alt={cls.name}
                          width={800}
                          height={900}
                          sizes="(max-width: 640px) 88vw, (max-width: 1024px) 62vw, 42vw"
                          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-bg via-bg/55 to-transparent"
                        />

                        <div className="relative z-10 flex items-end justify-between gap-4 p-6 sm:p-7">
                          <div className="space-y-1.5">
                            <h3 className="font-display text-3xl sm:text-4xl leading-none tracking-wide uppercase text-text">
                              {cls.name}
                            </h3>
                            <p className="text-sm leading-relaxed text-text-muted line-clamp-2">
                              {cls.description}
                            </p>
                          </div>

                          <Link
                            to="/classes"
                            aria-label={`View timetable for ${cls.name}`}
                            className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-[background-color,border-color,transform] duration-200 hover:scale-105 ${
                              isActive
                                ? 'bg-accent text-text-on-accent hover:bg-accent-hover'
                                : 'border border-border bg-surface-elevated text-text hover:border-primary'
                            }`}
                          >
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                          </Link>
                        </div>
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
