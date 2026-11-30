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
    <section className="relative overflow-hidden border-b border-text/10 bg-gradient-to-b from-surface/50 via-bg to-bg py-12 sm:py-16">
      <Container className="relative grid items-center gap-6 lg:gap-8 lg:grid-cols-2">
        <div className="space-y-6">
          <div className="min-h-[116px] sm:min-h-[136px] lg:min-h-[156px]">
            {settingsQuery.isLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-6 w-44 rounded-sm" label="Loading gym tagline" />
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
                  className="font-display text-4xl sm:text-5xl leading-[1.05] tracking-wide text-text uppercase outline-none"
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
                <p className="inline-flex items-center gap-2 rounded-md bg-surface-elevated px-3 py-1 text-xs font-semibold tracking-[0.12em] text-accent uppercase shadow-lg shadow-bg/50">
                  <span aria-hidden="true" className="h-1.5 w-1.5 bg-accent" />
                  <span>{settings?.tagline ?? 'Combat Cartel'}</span>
                </p>
                <h1
                  tabIndex={-1}
                  className="font-display text-4xl sm:text-5xl lg:text-6xl leading-[1.02] tracking-wide text-text uppercase outline-none"
                >
                  {settings?.heroTitle ?? 'Combat Cartel'}
                </h1>
                <p className="max-w-2xl text-base font-normal leading-relaxed text-text-muted">
                  {settings?.heroSubtitle ?? ''}
                </p>
              </div>
            )}
          </div>

          <div className="flex min-h-[44px] flex-wrap items-center gap-3">
            <Button to="/trial">Book Free Trial</Button>
            {settingsQuery.isLoading ? (
              <Skeleton className="h-11 w-36 rounded-sm" label="Loading WhatsApp action" />
            ) : waHref ? (
              <Button href={waHref} external variant="secondary">
                WhatsApp Us
              </Button>
            ) : null}
          </div>

          <div className="flex min-h-[68px] sm:min-h-[36px] flex-wrap items-start gap-2 pt-1" aria-label="Training disciplines">
            {classesQuery.isLoading ? (
              <>
                <Skeleton className="h-7 w-16 rounded-sm" label="Loading discipline" />
                <Skeleton className="h-7 w-20 rounded-sm" label="Loading discipline" />
                <Skeleton className="h-7 w-24 rounded-sm" label="Loading discipline" />
                <Skeleton className="h-7 w-32 rounded-sm" label="Loading discipline" />
                <Skeleton className="h-7 w-24 rounded-sm" label="Loading discipline" />
              </>
            ) : (
              classes.map((item) => (
                <Link
                  key={item.id}
                  to="/classes"
                  className="rounded-md bg-surface-elevated px-3 py-1.5 text-xs font-medium text-text-muted shadow-lg shadow-bg/50 transition-[color,background-color,transform] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:scale-[1.02] hover:bg-surface hover:text-text"
                >
                  {item.name}
                </Link>
              ))
            )}
          </div>
        </div>

        <div className="overflow-hidden rounded-lg bg-surface shadow-lg shadow-bg/50">
          <div className="aspect-video w-full overflow-hidden bg-surface">
            {settingsQuery.isLoading ? (
              <Skeleton className="h-full w-full" label="Loading hero image" />
            ) : isHeroPlaceholder ? (
              <div
                role="img"
                aria-label={settings?.gymName ?? 'Combat Cartel training facility'}
                className="flex h-full w-full items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_center,color-mix(in_srgb,var(--color-primary)_14%,var(--color-surface))_0%,var(--color-bg)_78%)]"
              >
                <span className="select-none px-4 text-center font-display text-2xl sm:text-3xl tracking-[0.26em] text-primary/45 uppercase">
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
      </Container>
    </section>
  );
}
