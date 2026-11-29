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

  return (
    <section className="relative overflow-hidden border-b border-border bg-bg py-14 sm:py-20">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-primary/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -bottom-24 h-72 w-72 rounded-full bg-accent/15 blur-3xl"
      />

      <Container className="relative grid items-center gap-10 lg:grid-cols-2">
        <div className="space-y-6">
          <div className="min-h-[144px] sm:min-h-[168px] lg:min-h-[192px]">
            {settingsQuery.isLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-4 w-40" label="Loading gym tagline" />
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
                  className="font-display text-5xl sm:text-6xl tracking-wide text-text uppercase outline-none"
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
                <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">
                  {settings?.tagline ?? 'Combat Cartel'}
                </p>
                <h1
                  tabIndex={-1}
                  className="font-display text-5xl sm:text-6xl lg:text-7xl leading-none tracking-wide text-text uppercase outline-none"
                >
                  {settings?.heroTitle ?? 'Combat Cartel'}
                </h1>
                <p className="max-w-xl text-base sm:text-lg text-text-muted">
                  {settings?.heroSubtitle ?? ''}
                </p>
              </div>
            )}
          </div>

          <div className="flex min-h-[44px] flex-wrap items-center gap-3">
            <Button to="/trial">Book Free Trial</Button>
            {settingsQuery.isLoading ? (
              <Skeleton className="h-11 w-36 rounded-md" label="Loading WhatsApp action" />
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
                  className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-text-muted hover:border-primary/70 hover:text-text transition-colors"
                >
                  {item.name}
                </Link>
              ))
            )}
          </div>
        </div>

        <div className="aspect-video w-full overflow-hidden rounded-xl border border-border bg-surface shadow-2xl">
          {settingsQuery.isLoading ? (
            <Skeleton className="h-full w-full" label="Loading hero image" />
          ) : (
            <SafeImage
              src={settings?.heroImageUrl ?? '/placeholders/hero.svg'}
              alt={settings?.gymName ?? 'Combat Cartel training facility'}
              width={1200}
              height={675}
              sizes="(max-width: 1024px) 100vw, 50vw"
              priority
              className="h-full w-full object-cover"
            />
          )}
        </div>
      </Container>
    </section>
  );
}
