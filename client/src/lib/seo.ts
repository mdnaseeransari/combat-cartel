import { isValidFacebookUrl, isValidInstagramUrl, isValidYoutubeUrl } from './adminContentSchemas';
import { clientEnv } from './env';
import type { PublicSiteSettings } from './schemas';

export function resolveSiteOrigin(): string {
  if (clientEnv.siteUrl) {
    return clientEnv.siteUrl;
  }
  if (import.meta.env.DEV && typeof window !== 'undefined') {
    return window.location.origin;
  }
  return '';
}

export function safeJsonLdStringify(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

export function buildStructuredDataJsonLd(
  settings: PublicSiteSettings | null | undefined,
  siteOrigin: string,
): Record<string, unknown> | null {
  if (!settings) {
    return null;
  }

  const name = settings.gymName.trim();
  if (!name) {
    return null;
  }

  const ld: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'ExerciseGym',
    name,
  };

  const description = settings.tagline.trim();
  if (description) {
    ld.description = description;
  }

  const phone = settings.phone.trim();
  if (phone) {
    ld.telephone = phone;
  }

  const address = settings.address.trim();
  if (address) {
    ld.address = address;
  }

  const openSpecs = settings.openingHours
    .filter((entry) => !entry.isClosed && entry.open.trim() && entry.close.trim())
    .map((entry) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: entry.day,
      opens: entry.open.trim(),
      closes: entry.close.trim(),
    }));
  if (openSpecs.length > 0) {
    ld.openingHoursSpecification = openSpecs;
  }

  const sameAs: string[] = [];
  if (settings.instagramUrl && isValidInstagramUrl(settings.instagramUrl)) {
    sameAs.push(settings.instagramUrl.trim());
  }
  if (settings.facebookUrl && isValidFacebookUrl(settings.facebookUrl)) {
    sameAs.push(settings.facebookUrl.trim());
  }
  if (settings.youtubeUrl && isValidYoutubeUrl(settings.youtubeUrl)) {
    sameAs.push(settings.youtubeUrl.trim());
  }
  if (sameAs.length > 0) {
    ld.sameAs = sameAs;
  }

  const rawHero = settings.heroImageUrl.trim();
  if (rawHero.startsWith('https://')) {
    ld.image = rawHero;
  } else if (rawHero.startsWith('/') && siteOrigin) {
    ld.image = `${siteOrigin}${rawHero}`;
  }

  if (siteOrigin) {
    ld.url = siteOrigin;
  }

  return ld;
}
