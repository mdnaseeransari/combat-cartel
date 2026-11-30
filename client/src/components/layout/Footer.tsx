import { MapPin, MessageCircle, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useDelayedLoading, useSiteSettings } from '../../hooks/usePublicApi';
import { clientEnv } from '../../lib/env';
import { telLink, whatsappLink } from '../../lib/links';
import { Logo } from '../Logo';
import { Container } from '../ui/Container';
import { DelayedLoadingBanner, Skeleton } from '../ui/Skeleton';

const FOOTER_LINKS = [
  { to: '/about', label: 'About' },
  { to: '/classes', label: 'Classes' },
  { to: '/trainers', label: 'Trainers' },
  { to: '/pricing', label: 'Pricing' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/gear', label: 'Gear' },
  { to: '/contact', label: 'Contact' },
  { to: '/privacy', label: 'Privacy Notice' },
] as const;

export function Footer({ inert = false }: { inert?: boolean }) {
  const { data: settings, isLoading, isError, refetch } = useSiteSettings();
  const isSlowLoading = useDelayedLoading(isLoading);

  const phoneHref = settings ? telLink(settings.phone) : null;
  const waHref = settings
    ? whatsappLink(settings.whatsappNumber, 'Hi, I would like to enquire about Combat Cartel.')
    : null;
  const instagramHref =
    settings?.instagramUrl && settings.instagramUrl.startsWith('https://')
      ? settings.instagramUrl
      : null;

  return (
    <footer
      inert={inert}
      className="border-t border-border bg-surface pt-14 pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-14"
    >
      <Container className="grid gap-10 md:grid-cols-12 md:items-start">
        <div className="space-y-3 md:col-span-4">
          <Logo />
          <p className="max-w-xs text-sm leading-relaxed text-text-muted">
            {settings?.tagline ?? '[PLACEHOLDER] MMA & Combat Conditioning Gym'}
          </p>
          <DelayedLoadingBanner visible={isSlowLoading} />
        </div>

        <nav
          aria-label="Footer navigation"
          className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm md:col-span-4 md:justify-self-center"
        >
          {FOOTER_LINKS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="inline-flex min-h-[44px] items-center text-text-muted hover:text-text transition-colors"
            >
              {item.label}
            </Link>
          ))}
          {clientEnv.showAdminLink ? (
            <Link
              to={`/${clientEnv.adminPath}`}
              className="inline-flex min-h-[44px] items-center text-text-muted hover:text-text transition-colors"
            >
              Login
            </Link>
          ) : null}
        </nav>

        <div className="space-y-3 text-sm md:col-span-4 md:justify-self-end">
          <h2 className="font-display text-xl tracking-wider uppercase text-text">Connect</h2>

          <div className="min-h-[116px] space-y-3">
            {isLoading ? (
              <div className="space-y-2.5">
                <Skeleton className="h-5 w-full max-w-[15rem]" label="Loading gym address" />
                <Skeleton className="h-5 w-40" label="Loading contact phone" />
                <Skeleton className="h-5 w-32" label="Loading WhatsApp link" />
                <Skeleton className="h-5 w-28" label="Loading social link" />
              </div>
            ) : (
              <>
                <div className="flex items-start gap-2 text-text-muted">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                  <span>{settings?.address ?? '[PLACEHOLDER] Gym address'}</span>
                </div>

                {phoneHref && settings ? (
                  <a
                    href={phoneHref}
                    className="flex items-center gap-2 text-text-muted hover:text-text transition-colors"
                  >
                    <Phone className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    <span>{settings.phone}</span>
                  </a>
                ) : null}

                {waHref ? (
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-text-muted hover:text-text transition-colors"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                    <span>WhatsApp Us</span>
                  </a>
                ) : null}

                {instagramHref ? (
                  <a
                    href={instagramHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-text-muted hover:text-text transition-colors"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-4 w-4 shrink-0 text-primary"
                      aria-hidden="true"
                    >
                      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                      <circle cx="12" cy="12" r="4" />
                      <circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" />
                    </svg>
                    <span>Instagram</span>
                  </a>
                ) : null}

                {isError ? (
                  <button
                    type="button"
                    onClick={() => void refetch()}
                    className="text-xs text-primary underline hover:text-text"
                  >
                    Could not load live contact details. Retry
                  </button>
                ) : null}
              </>
            )}
          </div>
        </div>
      </Container>

      <Container className="mt-8 border-t border-border pt-6 text-xs text-text-muted flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p>© {new Date().getFullYear()} {settings?.gymName ?? '[PLACEHOLDER] Combat Cartel'}</p>
        <p>Prices shown in INR (₹).</p>
      </Container>
    </footer>
  );
}
