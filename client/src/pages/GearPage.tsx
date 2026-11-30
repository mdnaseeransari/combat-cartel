import { CtaBandSection } from '../components/home/CtaBandSection';
import { SafeImage } from '../components/SafeImage';
import { Seo } from '../components/Seo';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Container } from '../components/ui/Container';
import { ErrorState } from '../components/ui/ErrorState';
import { Reveal } from '../components/ui/Reveal';
import { SectionHeading } from '../components/ui/SectionHeading';
import { DelayedLoadingBanner, Skeleton } from '../components/ui/Skeleton';
import { useDelayedLoading, useGear, useSiteSettings } from '../hooks/usePublicApi';
import { formatInr, whatsappLink } from '../lib/links';

export function GearPage() {
  const gearQuery = useGear();
  const settingsQuery = useSiteSettings();
  const isSlowLoading = useDelayedLoading(gearQuery.isLoading);

  const items = gearQuery.data ?? [];
  const whatsappNumber = settingsQuery.data?.whatsappNumber ?? '';

  return (
    <>
      <Seo
        title="Gear"
        description="Combat training gloves, wraps, shin guards, and gym apparel available at Combat Cartel."
        canonicalPath="/gear"
      />
      <Container className="py-16 sm:py-20 space-y-12">
        <div className="space-y-4">
          <SectionHeading
            as="h1"
            tabIndex={-1}
            eyebrow="Equipment"
            title="Combat Gear"
            highlightWord="Gear"
            highlightTone="accent"
          />
          <p className="max-w-2xl text-sm sm:text-base text-text-muted">
            Recommended training gear stocked at the academy. Message us on WhatsApp to check
            sizing and reserve items before class.
          </p>
        </div>

        {gearQuery.isLoading ? (
          <div className="space-y-4">
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <Skeleton className="h-96 w-full rounded-[28px]" label="Loading gear item" />
              <Skeleton className="h-96 w-full rounded-[28px]" label="Loading gear item" />
              <Skeleton className="h-96 w-full rounded-[28px]" label="Loading gear item" />
            </div>
            <DelayedLoadingBanner visible={isSlowLoading} />
          </div>
        ) : gearQuery.isError ? (
          <ErrorState
            message="Could not load gear items right now."
            onRetry={() => void gearQuery.refetch()}
          />
        ) : items.length === 0 ? (
          <Card>
            <p className="text-sm text-text-muted">No gear items are currently listed.</p>
          </Card>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item, index) => {
              const waHref = whatsappLink(
                whatsappNumber,
                `Hi Combat Cartel, I'd like to enquire about ${item.name}.`,
              );

              return (
                <Reveal key={item.id} delayIndex={index % 3}>
                  <Card className="group flex h-full flex-col justify-between gap-5 rounded-[28px] p-5 sm:p-6 hover:-translate-y-0.5 hover:border-primary/50">
                    <div className="space-y-4">
                      <div className="aspect-[4/3] w-full overflow-hidden rounded-[20px] border border-border bg-bg">
                        <SafeImage
                          src={item.imageUrl}
                          alt={item.name}
                          width={800}
                          height={600}
                          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                        />
                      </div>

                      <div className="flex items-start justify-between gap-2">
                        <h2 className="font-display text-2xl tracking-wide uppercase text-text">
                          {item.name}
                        </h2>
                        <span
                          className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                            item.isAvailable
                              ? 'bg-primary/20 text-primary'
                              : 'border border-border bg-bg text-text-muted'
                          }`}
                        >
                          {item.isAvailable ? 'Available' : 'Out of Stock'}
                        </span>
                      </div>

                      <p className="font-display text-2xl tracking-wide text-accent">
                        {item.priceInr !== null ? formatInr(item.priceInr) : 'Price on enquiry'}
                      </p>

                      <p className="text-sm leading-relaxed text-text-muted">{item.description}</p>
                    </div>

                    {waHref ? (
                      <Button
                        href={waHref}
                        external
                        variant={item.isAvailable ? 'primary' : 'secondary'}
                        className="w-full"
                      >
                        Enquire on WhatsApp
                      </Button>
                    ) : (
                      <Button to="/contact" variant="secondary" className="w-full">
                        Enquire at Front Desk
                      </Button>
                    )}
                  </Card>
                </Reveal>
              );
            })}
          </div>
        )}
      </Container>

      <CtaBandSection />
    </>
  );
}
