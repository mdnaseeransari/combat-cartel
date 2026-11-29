const PLACEHOLDER = '__SITE_URL__';

/**
 * Validates and normalizes an HTTPS origin string for canonical/robots/sitemap replacement.
 * Rejects credentials, paths, query strings, hashes, and non-HTTPS schemes.
 */
export function normalizeSiteUrl(raw) {
  if (typeof raw !== 'string') {
    return null;
  }
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (trimmed.length === 0) {
    return null;
  }
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:') {
    return null;
  }
  if (parsed.username !== '' || parsed.password !== '') {
    return null;
  }
  if (parsed.pathname !== '/' && parsed.pathname !== '') {
    return null;
  }
  if (parsed.search !== '' || parsed.hash !== '') {
    return null;
  }
  return parsed.origin;
}

export function replaceSiteUrlPlaceholder(content, normalizedSiteUrl) {
  return content.split(PLACEHOLDER).join(normalizedSiteUrl);
}
