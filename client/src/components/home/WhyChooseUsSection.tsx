import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useDelayedLoading, useHighlights } from '../../hooks/usePublicApi';
import { Reveal } from '../Reveal';
import { Card } from '../ui/Card';
import { Container } from '../ui/Container';
import { ErrorState } from '../ui/ErrorState';
import { SectionHeading } from '../ui/SectionHeading';
import { DelayedLoadingBanner, Skeleton } from '../ui/Skeleton';

export function WhyChooseUsSection() {
  const { data: highlights, isLoading, isError, refetch } = useHighlights();
  const isSlowLoading = useDelayedLoading(isLoading);
  const [selectedId, setSelectedId] = useState<string | null | undefined>(undefined);

  const items = highlights ?? [];
  const activeId = selectedId === undefined ? (items[0]?.id ?? null) : selectedId;

  return (
    <section className="relative overflow-hidden border-b border-border bg-gradient-to-b from-surface/80 to-bg py-20 sm:py-28">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px surface-divider-glow"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-16 left-0 h-80 w-80 rounded-full bg-primary/15 blur-3xl"
      />
      <Container className="relative space-y-10">
        <Reveal>
          <div className="space-y-3">
            <SectionHeading
              eyebrow="Why Choose Us"
              title="Built For Real Progress"
              highlightWord="Progress"
            />
            <p className="max-w-2xl text-lg leading-relaxed text-text-muted">
              Structured coaching standards designed for steady skill progression and safe sparring.
            </p>
          </div>
        </Reveal>

        {isLoading ? (
          <div className="space-y-4">
            <div className="grid items-start gap-8 lg:grid-cols-2">
              <Skeleton className="aspect-[4/3] w-full rounded-xl" label="Loading gym image" />
              <div className="space-y-3">
                <Skeleton className="h-28 w-full rounded-xl" label="Loading highlight detail" />
                <Skeleton className="h-14 w-full rounded-xl" label="Loading highlight item" />
                <Skeleton className="h-14 w-full rounded-xl" label="Loading highlight item" />
                <Skeleton className="h-14 w-full rounded-xl" label="Loading highlight item" />
                <Skeleton className="h-14 w-full rounded-xl" label="Loading highlight item" />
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
          <div className="grid items-start gap-8 lg:gap-10 lg:grid-cols-2">
            <Reveal delayIndex={0}>
              <div className="relative rounded-2xl bg-surface/65 backdrop-blur-xl border border-text/5 border-t-text/15 p-2 shadow-2xl shadow-bg/95 ring-1 ring-inset ring-text/10">
                <div
                  role="img"
                  aria-label="Combat Cartel training mats and facility"
                  className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-xl border border-primary/25 bg-[radial-gradient(ellipse_at_center,color-mix(in_srgb,var(--color-primary)_18%,var(--color-surface))_0%,var(--color-bg)_78%)] ring-1 ring-inset ring-text/5"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-12 -left-12 h-40 w-40 rounded-full bg-primary/20 blur-2xl"
                  />
                  <span className="relative select-none px-4 text-center font-display text-xl sm:text-2xl tracking-[0.24em] text-primary/45 uppercase">
                    [ COMBAT CARTEL ]
                  </span>
                </div>
              </div>
            </Reveal>

            <Reveal delayIndex={1}>
              <div className="space-y-3">
                {items.map((item) => {
                  const isOpen = activeId === item.id;
                  const buttonId = `highlight-btn-${item.id}`;
                  const panelId = `highlight-panel-${item.id}`;

                  return (
                    <div
                      key={item.id}
                      className={`rounded-xl overflow-hidden transition-[background-color,border-color,box-shadow] duration-200 ${
                        isOpen
                          ? 'bg-gradient-to-r from-primary/10 to-transparent backdrop-blur-xl border border-text/5 border-t-text/15 border-l-2 border-l-primary shadow-2xl shadow-bg/90 ring-1 ring-inset ring-primary/15'
                          : 'bg-bg/75 backdrop-blur-md border border-text/5 border-t-text/10 hover:bg-surface/65 hover:border-primary/35'
                      }`}
                    >
                      <h3>
                        <button
                          id={buttonId}
                          type="button"
                          aria-expanded={isOpen}
                          aria-controls={panelId}
                          onClick={() => setSelectedId(isOpen ? null : item.id)}
                          className="flex min-h-[44px] w-full items-center justify-between gap-4 px-5 py-4 text-left font-medium text-text transition-colors duration-200 hover:bg-surface-elevated/40 cursor-pointer"
                        >
                          <span>{item.title}</span>
                          <ChevronDown
                            className={`h-4 w-4 shrink-0 text-primary transition-transform duration-200 ease-out ${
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
                        className="page-transition-enter-a border-t border-text/5 px-5 py-4 text-base leading-relaxed text-text-muted"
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
