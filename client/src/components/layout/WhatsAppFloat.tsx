import { MessageCircle } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useSiteSettings } from '../../hooks/usePublicApi';
import { clientEnv } from '../../lib/env';
import { whatsappLink } from '../../lib/links';

export function WhatsAppFloat({ inert = false }: { inert?: boolean }) {
  const { pathname } = useLocation();
  const { data: settings } = useSiteSettings();

  const adminPrefix = `/${clientEnv.adminPath}`;
  if (pathname === adminPrefix || pathname.startsWith(`${adminPrefix}/`)) {
    return null;
  }

  const href = settings
    ? whatsappLink(
        settings.whatsappNumber,
        'Hi Combat Cartel, I would like to ask about training and trial classes.',
      )
    : null;

  if (!href) {
    return null;
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      inert={inert}
      aria-label="Chat on WhatsApp"
      className="fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] sm:right-5 sm:bottom-[calc(1.25rem+env(safe-area-inset-bottom))] z-30 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-accent px-4 py-3 text-sm font-semibold text-text-on-accent shadow-[var(--cta-shadow)] transition-[transform,background-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:bg-accent-hover active:scale-[0.98]"
    >
      <MessageCircle className="h-5 w-5" aria-hidden="true" />
      <span className="hidden sm:inline">WhatsApp</span>
    </a>
  );
}
