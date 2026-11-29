import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useDelayedLoading, useHighlights } from '../../hooks/usePublicApi';
import { SafeImage } from '../SafeImage';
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
    <section className="border-b border-border bg-surface py-14">
      <Container className="space-y-8">
        <SectionHeading
          eyebrow="Why Choose Us"
          title="Built For Real Progress"
          highlightWord="Progress"
        />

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
          <div className="grid items-start gap-8 lg:grid-cols-2">
            <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-border bg-bg">
              <SafeImage
                src="/placeholders/gallery-1.svg"
                alt="Combat Cartel training mats and facility"
                width={800}
                height={600}
                className="h-full w-full object-cover"
              />
            </div>

            <div className="space-y-3">
              {items.map((item) => {
                const isOpen = activeId === item.id;
                const buttonId = `highlight-btn-${item.id}`;
                const panelId = `highlight-panel-${item.id}`;

                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-border bg-bg overflow-hidden"
                  >
                    <h3>
                      <button
                        id={buttonId}
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => setSelectedId(isOpen ? null : item.id)}
                        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-medium text-text hover:bg-surface-elevated transition-colors"
                      >
                        <span>{item.title}</span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-primary transition-transform ${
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
                      className="border-t border-border px-5 py-4 text-sm text-text-muted"
                    >
                      {item.text}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Container>
    </section>
  );
}
