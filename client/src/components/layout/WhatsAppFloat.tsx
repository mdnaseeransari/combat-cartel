import { MessageCircle } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useSiteSettings } from '../../hooks/usePublicApi';
import { clientEnv } from '../../lib/env';
import { whatsappLink } from '../../lib/links';

export function WhatsAppFloat() {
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
      aria-label="Chat on WhatsApp"
      className="fixed right-5 bottom-5 z-30 inline-flex items-center gap-2 rounded-full bg-accent px-4 py-3 text-sm font-semibold text-text-on-accent shadow-xl hover:bg-accent-hover transition-colors"
    >
      <MessageCircle className="h-5 w-5" aria-hidden="true" />
      <span className="hidden sm:inline">WhatsApp</span>
    </a>
  );
}
