import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useDelayedLoading, useHighlights } from '../../hooks/usePublicApi';
import { Card } from '../ui/Card';
import { Container } from '../ui/Container';
import { ErrorState } from '../ui/ErrorState';
import { Reveal } from '../ui/Reveal';
import { SectionHeading } from '../ui/SectionHeading';
import { DelayedLoadingBanner, Skeleton } from '../ui/Skeleton';

export function WhyChooseUsSection() {
  const { data: highlights, isLoading, isError, refetch } = useHighlights();
  const isSlowLoading = useDelayedLoading(isLoading);
  const [selectedId, setSelectedId] = useState<string | null | undefined>(undefined);

  const items = highlights ?? [];
  const activeId = selectedId === undefined ? (items[0]?.id ?? null) : selectedId;

  return (
    <section className="border-b border-text/10 bg-surface py-12 sm:py-16">
      <Container className="space-y-6">
        <Reveal>
          <div className="space-y-2.5">
            <SectionHeading
              eyebrow="Why Choose Us"
              title="Built For Real Progress"
              highlightWord="Progress"
            />
            <p className="max-w-2xl text-base font-normal leading-relaxed text-text-muted">
              Structured coaching standards designed for steady skill progression and safe sparring.
            </p>
          </div>
        </Reveal>

        {isLoading ? (
          <div className="space-y-4">
            <div className="grid items-start gap-6 lg:grid-cols-2">
              <Skeleton className="aspect-[4/3] w-full rounded-lg" label="Loading gym image" />
              <div className="space-y-2">
                <Skeleton className="h-24 w-full rounded-lg" label="Loading highlight detail" />
                <Skeleton className="h-12 w-full rounded-lg" label="Loading highlight item" />
                <Skeleton className="h-12 w-full rounded-lg" label="Loading highlight item" />
                <Skeleton className="h-12 w-full rounded-lg" label="Loading highlight item" />
                <Skeleton className="h-12 w-full rounded-lg" label="Loading highlight item" />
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
          <div className="grid items-start gap-6 lg:grid-cols-2">
            <Reveal delayIndex={0}>
              <div
                role="img"
                aria-label="Combat Cartel training mats and facility"
                className="flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-lg bg-[radial-gradient(ellipse_at_center,color-mix(in_srgb,var(--color-primary)_14%,var(--color-surface-elevated))_0%,var(--color-bg)_78%)] shadow-lg shadow-bg/50"
              >
                <span className="select-none px-4 text-center font-display text-xl sm:text-2xl tracking-[0.24em] text-primary/45 uppercase">
                  [ COMBAT CARTEL ]
                </span>
              </div>
            </Reveal>

            <Reveal delayIndex={1}>
              <div className="divide-y divide-text/10 border-b border-text/10">
                {items.map((item) => {
                  const isOpen = activeId === item.id;
                  const buttonId = `highlight-btn-${item.id}`;
                  const panelId = `highlight-panel-${item.id}`;

                  return (
                    <div
                      key={item.id}
                      className={`transition-[padding,border-color] duration-150 ${
                        isOpen ? 'border-l-4 border-l-primary pl-4' : 'pl-0'
                      }`}
                    >
                      <h3>
                        <button
                          id={buttonId}
                          type="button"
                          aria-expanded={isOpen}
                          aria-controls={panelId}
                          onClick={() => setSelectedId(isOpen ? null : item.id)}
                          className="flex min-h-[44px] w-full items-center justify-between gap-4 py-3.5 text-left text-base font-semibold text-text transition-colors duration-150 hover:text-primary cursor-pointer"
                        >
                          <span>{item.title}</span>
                          <ChevronDown
                            className={`h-4 w-4 shrink-0 text-primary transition-transform duration-200 ${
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
                        className="page-transition-enter-a pb-4 text-base font-normal leading-relaxed text-text-muted"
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
