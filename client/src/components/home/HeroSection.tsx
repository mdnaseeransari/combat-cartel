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
          {settingsQuery.isLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-4 w-40" label="Loading gym tagline" />
              <Skeleton className="h-14 w-full max-w-md" label="Loading headline" />
              <Skeleton className="h-6 w-full max-w-lg" label="Loading subtitle" />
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
            <>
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
            </>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <Button to="/trial">Book Free Trial</Button>
            {waHref ? (
              <Button href={waHref} external variant="secondary">
                WhatsApp Us
              </Button>
            ) : null}
          </div>

          {classes.length > 0 ? (
            <div className="flex flex-wrap gap-2 pt-1" aria-label="Training disciplines">
              {classes.map((item) => (
                <Link
                  key={item.id}
                  to="/classes"
                  className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-text-muted hover:border-primary/70 hover:text-text transition-colors"
                >
                  {item.name}
                </Link>
              ))}
            </div>
          ) : null}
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
