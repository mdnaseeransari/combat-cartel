import { Link } from 'react-router-dom';
import { useClasses, useDelayedLoading, useSiteSettings } from '../../hooks/usePublicApi';
import { whatsappLink } from '../../lib/links';
import { SafeImage } from '../SafeImage';
import { Button } from '../ui/Button';
import { Container } from '../ui/Container';
import { ErrorState } from '../ui/ErrorState';
import { DelayedLoadingBanner, Skeleton } from '../ui/Skeleton';

export function HeroSection() {
  const settingsQuery = useSiteSettings();
  const classesQuery = useClasses();
  const isSlowLoading = useDelayedLoading(settingsQuery.isLoading);

  const settings = settingsQuery.data;
  const classes = classesQuery.data ?? [];

  const waHref = settings
    ? whatsappLink(
        settings.whatsappNumber,
        "Hi Combat Cartel, I'd like to know more about training.",
      )
    : null;

  const heroImageUrl = settings?.heroImageUrl ?? '/placeholders/hero.svg';
  const isHeroPlaceholder = heroImageUrl.startsWith('/placeholders/');

  return (
    <section className="relative overflow-hidden border-b border-border bg-gradient-to-b from-surface/40 via-bg to-bg py-20 sm:py-28">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -left-24 h-80 w-80 rounded-full bg-primary/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -bottom-28 h-80 w-80 rounded-full bg-accent/15 blur-3xl"
      />

      <Container className="relative grid items-center gap-10 lg:gap-12 lg:grid-cols-2">
        <div className="space-y-6">
          <div className="min-h-[144px] sm:min-h-[168px] lg:min-h-[192px]">
            {settingsQuery.isLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-6 w-44 rounded-full" label="Loading gym tagline" />
                <div className="space-y-2">
                  <Skeleton className="h-12 sm:h-14 lg:h-[72px] w-full max-w-md" label="Loading headline" />
                  <Skeleton className="h-12 sm:h-14 lg:h-[72px] w-3/4 max-w-sm" label="Loading headline line two" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-5 w-full max-w-lg" label="Loading subtitle" />
                  <Skeleton className="h-5 w-4/5 max-w-md" label="Loading subtitle line two" />
                </div>
                <DelayedLoadingBanner visible={isSlowLoading} />
              </div>
            ) : settingsQuery.isError ? (
              <div className="space-y-4">
                <h1
                  tabIndex={-1}
                  className="font-display text-5xl sm:text-6xl leading-[0.98] tracking-wide text-text uppercase outline-none"
                >
                  Combat Cartel
                </h1>
                <ErrorState
                  message="Could not load gym details right now."
                  onRetry={() => void settingsQuery.refetch()}
                />
              </div>
            ) : (
              <div className="space-y-4">
                <p className="inline-flex items-center gap-2 rounded-full border border-text/10 bg-surface/65 backdrop-blur-md px-3.5 py-1 text-xs font-semibold tracking-[0.2em] text-accent uppercase shadow-lg shadow-bg/80">
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-accent" />
                  <span>{settings?.tagline ?? 'Combat Cartel'}</span>
                </p>
                <h1
                  tabIndex={-1}
                  className="font-display text-5xl sm:text-6xl lg:text-7xl leading-[0.96] tracking-wide text-text uppercase outline-none"
                >
                  {settings?.heroTitle ?? 'Combat Cartel'}
                </h1>
                <p className="max-w-2xl text-lg leading-relaxed text-text-muted">
                  {settings?.heroSubtitle ?? ''}
                </p>
              </div>
            )}
          </div>

          <div className="flex min-h-[44px] flex-wrap items-center gap-3.5">
            <Button to="/trial">Book Free Trial</Button>
            {settingsQuery.isLoading ? (
              <Skeleton className="h-11 w-36 rounded-lg" label="Loading WhatsApp action" />
            ) : waHref ? (
              <Button href={waHref} external variant="secondary">
                WhatsApp Us
              </Button>
            ) : null}
          </div>

          <div className="flex min-h-[68px] sm:min-h-[36px] flex-wrap items-start gap-2 pt-1" aria-label="Training disciplines">
            {classesQuery.isLoading ? (
              <>
                <Skeleton className="h-7 w-16 rounded-full" label="Loading discipline" />
                <Skeleton className="h-7 w-20 rounded-full" label="Loading discipline" />
                <Skeleton className="h-7 w-24 rounded-full" label="Loading discipline" />
                <Skeleton className="h-7 w-32 rounded-full" label="Loading discipline" />
                <Skeleton className="h-7 w-24 rounded-full" label="Loading discipline" />
              </>
            ) : (
              classes.map((item) => (
                <Link
                  key={item.id}
                  to="/classes"
                  className="rounded-full border border-text/10 border-t-text/15 bg-surface/65 backdrop-blur-md px-3.5 py-1.5 text-xs font-medium text-text-muted shadow-lg shadow-bg/80 transition-[color,border-color,background-color,transform] duration-200 hover:-translate-y-0.5 hover:border-primary/60 hover:bg-surface-elevated/80 hover:text-text"
                >
                  {item.name}
                </Link>
              ))
            )}
          </div>
        </div>

        <div className="relative">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-4 rounded-3xl bg-primary/15 blur-3xl"
          />
          <div className="relative rounded-2xl bg-surface/65 backdrop-blur-xl border border-text/5 border-t-text/15 p-2 shadow-2xl shadow-bg/95 ring-1 ring-inset ring-text/10">
            <div className="aspect-video w-full overflow-hidden rounded-xl border border-primary/25 bg-bg">
              {settingsQuery.isLoading ? (
                <Skeleton className="h-full w-full" label="Loading hero image" />
              ) : isHeroPlaceholder ? (
                <div
                  role="img"
                  aria-label={settings?.gymName ?? 'Combat Cartel training facility'}
                  className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_center,color-mix(in_srgb,var(--color-primary)_18%,var(--color-surface))_0%,var(--color-bg)_78%)] ring-1 ring-inset ring-text/5"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-12 -right-12 h-40 w-40 rounded-full bg-primary/20 blur-2xl"
                  />
                  <span className="relative select-none px-4 text-center font-display text-2xl sm:text-3xl tracking-[0.26em] text-primary/45 uppercase">
                    [ COMBAT CARTEL ]
                  </span>
                </div>
              ) : (
                <SafeImage
                  src={heroImageUrl}
                  alt={settings?.gymName ?? 'Combat Cartel training facility'}
                  width={1200}
                  height={675}
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  priority
                  className="h-full w-full object-cover"
                />
              )}
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
