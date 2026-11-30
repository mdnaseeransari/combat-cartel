import { useState } from 'react';
import { GalleryLightbox } from '../components/GalleryLightbox';
import { CtaBandSection } from '../components/home/CtaBandSection';
import { SafeImage } from '../components/SafeImage';
import { Seo } from '../components/Seo';
import { Card } from '../components/ui/Card';
import { Container } from '../components/ui/Container';
import { ErrorState } from '../components/ui/ErrorState';
import { Reveal } from '../components/ui/Reveal';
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
      <Container className="py-16 sm:py-20 space-y-12">
        <SectionHeading
          as="h1"
          tabIndex={-1}
          eyebrow="Facility"
          title="Gym Gallery"
          highlightWord="Gallery"
          highlightTone="accent"
        />

        {galleryQuery.isLoading ? (
          <div className="space-y-4">
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <Skeleton className="aspect-[4/3] w-full rounded-[24px]" label="Loading gallery photo" />
              <Skeleton className="aspect-[4/3] w-full rounded-[24px]" label="Loading gallery photo" />
              <Skeleton className="aspect-[4/3] w-full rounded-[24px]" label="Loading gallery photo" />
              <Skeleton className="aspect-[4/3] w-full rounded-[24px]" label="Loading gallery photo" />
              <Skeleton className="aspect-[4/3] w-full rounded-[24px]" label="Loading gallery photo" />
              <Skeleton className="aspect-[4/3] w-full rounded-[24px]" label="Loading gallery photo" />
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
            {images.map((item, index) => (
              <Reveal key={item.id} delayIndex={index % 3}>
                <button
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  aria-label={item.caption ? `View photo: ${item.caption}` : `View gallery photo ${index + 1}`}
                  className="group w-full overflow-hidden rounded-[24px] border border-border bg-surface text-left shadow-xl transition-[border-color,transform] duration-300 ease-out hover:-translate-y-0.5 hover:border-primary/70 cursor-pointer"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-bg">
                    <SafeImage
                      src={item.url}
                      alt={item.caption || `Combat Cartel facility photo ${index + 1}`}
                      width={800}
                      height={600}
                      className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                    />
                  </div>
                  {item.caption ? (
                    <p className="px-5 py-4 text-sm text-text-muted">{item.caption}</p>
                  ) : null}
                </button>
              </Reveal>
            ))}
          </div>
        )}
      </Container>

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
