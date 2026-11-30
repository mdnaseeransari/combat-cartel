import { CtaBandSection } from '../components/home/CtaBandSection';
import { Reveal } from '../components/Reveal';
import { SafeImage } from '../components/SafeImage';
import { Seo } from '../components/Seo';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Container } from '../components/ui/Container';
import { ErrorState } from '../components/ui/ErrorState';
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
      <section className="relative overflow-hidden py-20 sm:py-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-0 h-80 w-80 rounded-full bg-primary/15 blur-3xl"
        />
        <Container className="relative space-y-12">
          <div className="space-y-3">
            <SectionHeading
              as="h1"
              tabIndex={-1}
              eyebrow="Equipment"
              title="Combat Gear"
              highlightWord="Gear"
            />
            <p className="max-w-2xl text-lg leading-relaxed text-text-muted">
              Recommended training gear stocked at the academy. Message us on WhatsApp to check
              sizing and reserve items before class.
            </p>
          </div>

          {gearQuery.isLoading ? (
            <div className="space-y-4">
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                <Skeleton className="h-96 w-full rounded-xl" label="Loading gear item" />
                <Skeleton className="h-96 w-full rounded-xl" label="Loading gear item" />
                <Skeleton className="h-96 w-full rounded-xl" label="Loading gear item" />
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
                const isPlaceholder = item.imageUrl.startsWith('/placeholders/');

                return (
                  <Reveal key={item.id} delayIndex={index} className="h-full">
                    <Card className="group flex h-full flex-col justify-between gap-5 bg-surface/65 backdrop-blur-xl border border-text/5 border-t-text/15 p-5 shadow-2xl shadow-bg/95 ring-1 ring-inset ring-text/10 hover:-translate-y-1 hover:border-primary/45">
                      <div className="space-y-4">
                        <div className="aspect-[4/3] w-full overflow-hidden rounded-lg border border-primary/25 bg-bg">
                          {isPlaceholder ? (
                            <div
                              role="img"
                              aria-label={item.name}
                              className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_center,color-mix(in_srgb,var(--color-primary)_18%,var(--color-surface))_0%,var(--color-bg)_78%)] ring-1 ring-inset ring-text/5 transition-transform duration-300 ease-out group-hover:scale-105"
                            >
                              <span className="select-none px-3 text-center font-display text-lg sm:text-xl tracking-[0.22em] text-primary/45 uppercase">
                                [ COMBAT CARTEL ]
                              </span>
                            </div>
                          ) : (
                            <SafeImage
                              src={item.imageUrl}
                              alt={item.name}
                              width={800}
                              height={600}
                              className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                            />
                          )}
                        </div>

                        <div className="flex items-start justify-between gap-2">
                          <h2 className="font-display text-2xl tracking-wide uppercase text-text">
                            {item.name}
                          </h2>
                          <span
                            className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              item.isAvailable
                                ? 'bg-primary/20 text-primary'
                                : 'border border-text/10 bg-bg/80 text-text-muted'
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
      </section>

      <CtaBandSection />
    </>
  );
}
