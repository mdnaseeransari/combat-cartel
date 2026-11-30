import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useDelayedLoading, useHighlights } from '../../hooks/usePublicApi';
import { SafeImage } from '../SafeImage';
import { Card } from '../ui/Card';
import { Container } from '../ui/Container';
import { ErrorState } from '../ui/ErrorState';
import { Reveal } from '../ui/Reveal';
import { SectionHeading } from '../ui/SectionHeading';
import { DelayedLoadingBanner, Skeleton } from '../ui/Skeleton';

function splitAccentTitle(title: string): { accentPart: string; restPart: string } {
  const words = title.trim().split(/\s+/);
  if (words.length <= 1) {
    return { accentPart: title, restPart: '' };
  }
  const splitCount = words.length >= 3 ? 2 : 1;
  return {
    accentPart: words.slice(0, splitCount).join(' '),
    restPart: words.slice(splitCount).join(' '),
  };
}

export function WhyChooseUsSection() {
  const { data: highlights, isLoading, isError, refetch } = useHighlights();
  const isSlowLoading = useDelayedLoading(isLoading);
  const [selectedId, setSelectedId] = useState<string | null | undefined>(undefined);

  const items = highlights ?? [];
  const activeId = selectedId === undefined ? (items[0]?.id ?? null) : selectedId;

  return (
    <section className="border-b border-border bg-surface py-16 sm:py-24">
      <Container className="space-y-10">
        <Reveal>
          <SectionHeading
            eyebrow="Why Choose Us"
            title="Built For Real Progress"
            highlightWord="Progress"
            highlightTone="accent"
          />
        </Reveal>

        {isLoading ? (
          <div className="space-y-4">
            <div className="grid items-stretch gap-8 lg:grid-cols-12">
              <Skeleton className="aspect-[4/5] lg:aspect-auto lg:min-h-[380px] lg:col-span-5 w-full rounded-[28px]" label="Loading gym image" />
              <div className="space-y-3.5 lg:col-span-7">
                <Skeleton className="h-28 w-full rounded-[24px]" label="Loading highlight detail" />
                <Skeleton className="h-16 w-full rounded-[24px]" label="Loading highlight item" />
                <Skeleton className="h-16 w-full rounded-[24px]" label="Loading highlight item" />
                <Skeleton className="h-16 w-full rounded-[24px]" label="Loading highlight item" />
                <Skeleton className="h-16 w-full rounded-[24px]" label="Loading highlight item" />
              </div>
            </div>
            <DelayedLoadingBanner visible={isSlowLoading} />
          </div>
        ) : isError ? (
          <ErrorState
            message="Could not load gym highlights right now."
            onRetry={() => void refetch()}
          />
        ) : items.length === 0 ? (
          <Card>
            <p className="text-sm text-text-muted">No highlights available right now.</p>
          </Card>
        ) : (
          <div className="grid items-stretch gap-8 lg:grid-cols-12">
            <Reveal delayIndex={0} className="lg:col-span-5">
              <div className="aspect-[4/5] lg:aspect-auto lg:h-full lg:min-h-[380px] w-full overflow-hidden rounded-[28px] border border-border bg-bg shadow-xl">
                <SafeImage
                  src="/placeholders/gallery-1.svg"
                  alt="Combat Cartel training mats and facility"
                  width={800}
                  height={900}
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="h-full w-full object-cover"
                />
              </div>
            </Reveal>

            <Reveal delayIndex={1} className="lg:col-span-7">
              <div className="space-y-3.5">
                {items.map((item) => {
                  const isOpen = activeId === item.id;
                  const buttonId = `highlight-btn-${item.id}`;
                  const panelId = `highlight-panel-${item.id}`;
                  const { accentPart, restPart } = splitAccentTitle(item.title);

                  return (
                    <div
                      key={item.id}
                      className={`overflow-hidden rounded-[24px] border transition-colors ${
                        isOpen
                          ? 'border-accent/55 bg-surface-elevated'
                          : 'border-border bg-bg hover:bg-surface-elevated/60'
                      }`}
                    >
                      <h3>
                        <button
                          id={buttonId}
                          type="button"
                          aria-expanded={isOpen}
                          aria-controls={panelId}
                          onClick={() => setSelectedId(isOpen ? null : item.id)}
                          className="flex min-h-[44px] w-full items-center justify-between gap-4 px-6 py-5 text-left font-display text-xl sm:text-2xl tracking-wide uppercase transition-colors cursor-pointer"
                        >
                          <span>
                            <span className="text-accent">{accentPart}</span>
                            {restPart ? <span className="text-text"> {restPart}</span> : null}
                          </span>
                          <ChevronDown
                            className={`h-5 w-5 shrink-0 text-accent transition-transform duration-200 ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                      </h3>
                      <div
                        id={panelId}
                        role="region"
                        aria-labelledby={buttonId}
                        hidden={!isOpen}
                        className="px-6 pb-5 pt-0 text-sm sm:text-base leading-relaxed text-text-muted"
                      >
                        {item.text}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Reveal>
          </div>
        )}
      </Container>
    </section>
  );
}
