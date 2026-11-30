import { useState } from 'react';
import { GalleryLightbox } from '../components/GalleryLightbox';
import { CtaBandSection } from '../components/home/CtaBandSection';
import { Reveal } from '../components/Reveal';
import { SafeImage } from '../components/SafeImage';
import { Seo } from '../components/Seo';
import { Card } from '../components/ui/Card';
import { Container } from '../components/ui/Container';
import { ErrorState } from '../components/ui/ErrorState';
import { SectionHeading } from '../components/ui/SectionHeading';
import { DelayedLoadingBanner, Skeleton } from '../components/ui/Skeleton';
import { useDelayedLoading, useGallery } from '../hooks/usePublicApi';

export function GalleryPage() {
  const galleryQuery = useGallery();
  const isSlowLoading = useDelayedLoading(galleryQuery.isLoading);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const images = galleryQuery.data ?? [];

  return (
    <>
      <Seo
        title="Gallery"
        description="Inside Combat Cartel — training mats, boxing ring, bags, and coaching sessions."
        canonicalPath="/gallery"
      />
      <section className="relative overflow-hidden py-20 sm:py-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-1/4 h-80 w-80 rounded-full bg-primary/15 blur-3xl"
        />
        <Container className="relative space-y-12">
          <div className="space-y-3">
            <SectionHeading
              as="h1"
              tabIndex={-1}
              eyebrow="Facility"
              title="Gym Gallery"
              highlightWord="Gallery"
            />
            <p className="max-w-2xl text-lg leading-relaxed text-text-muted">
              Inside our mat floor, striking bags, and coaching sessions. Select any photo to enlarge.
            </p>
          </div>

          {galleryQuery.isLoading ? (
            <div className="space-y-4">
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                <Skeleton className="aspect-[4/3] w-full rounded-xl" label="Loading gallery photo" />
                <Skeleton className="aspect-[4/3] w-full rounded-xl" label="Loading gallery photo" />
                <Skeleton className="aspect-[4/3] w-full rounded-xl" label="Loading gallery photo" />
                <Skeleton className="aspect-[4/3] w-full rounded-xl" label="Loading gallery photo" />
                <Skeleton className="aspect-[4/3] w-full rounded-xl" label="Loading gallery photo" />
                <Skeleton className="aspect-[4/3] w-full rounded-xl" label="Loading gallery photo" />
              </div>
              <DelayedLoadingBanner visible={isSlowLoading} />
            </div>
          ) : galleryQuery.isError ? (
            <ErrorState
              message="Could not load gallery photos right now."
              onRetry={() => void galleryQuery.refetch()}
            />
          ) : images.length === 0 ? (
            <Card>
              <p className="text-sm text-text-muted">No gallery photos have been added yet.</p>
            </Card>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {images.map((item, index) => {
                const isPlaceholder = item.url.startsWith('/placeholders/');
                return (
                  <Reveal key={item.id} delayIndex={index}>
                    <button
                      type="button"
                      onClick={() => setActiveIndex(index)}
                      aria-label={item.caption ? `View photo: ${item.caption}` : `View gallery photo ${index + 1}`}
                      className="group w-full overflow-hidden rounded-xl bg-surface/65 backdrop-blur-xl border border-text/5 border-t-text/15 text-left shadow-2xl shadow-bg/95 ring-1 ring-inset ring-text/10 transition-[border-color,box-shadow,transform] duration-300 hover:-translate-y-1 hover:border-primary/50 cursor-pointer"
                    >
                      <div className="aspect-[4/3] w-full overflow-hidden bg-bg">
                        {isPlaceholder ? (
                          <div
                            role="img"
                            aria-label={item.caption || `Combat Cartel facility photo ${index + 1}`}
                            className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_center,color-mix(in_srgb,var(--color-primary)_18%,var(--color-surface))_0%,var(--color-bg)_78%)] ring-1 ring-inset ring-text/5 transition-transform duration-300 ease-out group-hover:scale-105"
                          >
                            <span className="select-none px-3 text-center font-display text-lg sm:text-xl tracking-[0.22em] text-primary/45 uppercase">
                              [ COMBAT CARTEL ]
                            </span>
                          </div>
                        ) : (
                          <SafeImage
                            src={item.url}
                            alt={item.caption || `Combat Cartel facility photo ${index + 1}`}
                            width={800}
                            height={600}
                            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                          />
                        )}
                      </div>
                      {item.caption ? (
                        <p className="px-4 py-3.5 text-sm text-text-muted transition-colors group-hover:text-text">
                          {item.caption}
                        </p>
                      ) : null}
                    </button>
                  </Reveal>
                );
              })}
            </div>
          )}
        </Container>
      </section>

      <GalleryLightbox
        images={images}
        activeIndex={activeIndex}
        onClose={() => setActiveIndex(null)}
        onSelectIndex={setActiveIndex}
      />

      <CtaBandSection />
    </>
  );
}
