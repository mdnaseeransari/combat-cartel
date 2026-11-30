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

  const heroTitle = settings?.heroTitle ?? 'Combat Cartel';
  const titleWords = heroTitle.trim().split(/\s+/);

  return (
    <section className="relative overflow-hidden border-b border-border bg-bg pt-12 pb-16 sm:pt-16 sm:pb-20 lg:py-24">
      <div className="lg:absolute lg:inset-y-0 lg:right-0 lg:w-[54%]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:max-w-none lg:px-0 lg:h-full">
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[28px] border border-border bg-surface lg:aspect-auto lg:h-full lg:rounded-none lg:border-0">
            {settingsQuery.isLoading ? (
              <Skeleton className="h-full w-full rounded-none" label="Loading hero image" />
            ) : (
              <SafeImage
                src={settings?.heroImageUrl ?? '/placeholders/hero.svg'}
                alt={settings?.gymName ?? 'Combat Cartel training facility'}
                width={1200}
                height={675}
                sizes="(max-width: 1024px) 100vw, 54vw"
                priority
                className="h-full w-full object-cover"
              />
            )}
            <div
              aria-hidden="true"
              className="pointer-events-none hidden lg:block lg:absolute lg:inset-0 bg-gradient-to-r from-bg via-bg/75 via-25% to-transparent"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-bg/85 via-transparent to-bg/35"
            />
          </div>
        </div>
      </div>

      <Container className="relative z-10 mt-10 lg:mt-0">
        <div className="max-w-xl space-y-6">
          <div className="min-h-[176px] sm:min-h-[208px] lg:min-h-[236px]">
            {settingsQuery.isLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-4 w-40" label="Loading gym tagline" />
                <div className="space-y-2">
                  <Skeleton className="h-14 sm:h-16 lg:h-[78px] w-full max-w-md" label="Loading headline" />
                  <Skeleton className="h-14 sm:h-16 lg:h-[78px] w-3/4 max-w-sm" label="Loading headline line two" />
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
                  className="font-display text-5xl sm:text-6xl lg:text-7xl leading-[0.94] tracking-wide text-text uppercase outline-none"
                >
                  Combat <span className="text-accent">Cartel</span>
                </h1>
                <ErrorState
                  message="Could not load gym details right now."
                  onRetry={() => void settingsQuery.refetch()}
                />
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-xs font-semibold tracking-[0.18em] text-accent uppercase">
                  {settings?.tagline ?? 'Combat Cartel'}
                </p>
                <h1
                  tabIndex={-1}
                  className="font-display text-5xl sm:text-6xl lg:text-7xl xl:text-[5.25rem] leading-[0.94] tracking-wide text-text uppercase outline-none"
                >
                  {titleWords.map((word, index) => (
                    <span key={`${word}-${index}`}>
                      {index > 0 ? ' ' : ''}
                      <span className={index === titleWords.length - 1 ? 'text-accent' : undefined}>
                        {word}
                      </span>
                    </span>
                  ))}
                </h1>
                <p className="max-w-lg text-base sm:text-lg leading-relaxed text-text-muted">
                  {settings?.heroSubtitle ?? ''}
                </p>
              </div>
            )}
          </div>

          <div className="flex min-h-[44px] flex-wrap items-center gap-3">
            <Button to="/trial">Book Free Trial</Button>
            {settingsQuery.isLoading ? (
              <Skeleton className="h-11 w-36 rounded-full" label="Loading WhatsApp action" />
            ) : waHref ? (
              <Button href={waHref} external variant="secondary">
                WhatsApp Us
              </Button>
            ) : null}
          </div>

          <div
            className="flex min-h-[68px] sm:min-h-[48px] flex-wrap items-start gap-2.5 pt-1"
            aria-label="Training disciplines"
          >
            {classesQuery.isLoading ? (
              <>
                <Skeleton className="h-11 w-20 rounded-full" label="Loading discipline" />
                <Skeleton className="h-11 w-24 rounded-full" label="Loading discipline" />
                <Skeleton className="h-11 w-28 rounded-full" label="Loading discipline" />
                <Skeleton className="h-11 w-32 rounded-full" label="Loading discipline" />
              </>
            ) : (
              classes.map((item) => (
                <Link
                  key={item.id}
                  to="/classes"
                  className="inline-flex min-h-[44px] items-center rounded-full border border-border bg-bg/85 px-4 py-1.5 text-xs font-medium text-text-muted hover:border-primary hover:text-text transition-colors"
                >
                  {item.name}
                </Link>
              ))
            )}
          </div>
        </div>
      </Container>
    </section>
  );
}
