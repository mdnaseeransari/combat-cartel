const RAW_ADMIN_PATH = (import.meta.env.VITE_ADMIN_PATH ?? 'admin')
  .trim()
  .replace(/^\/+|\/+$/g, '');

const SAFE_SEGMENT_REGEX = /^[a-zA-Z0-9_-]+$/;

function parsePublicSiteUrl(raw: string | undefined): string {
  const trimmed = (raw ?? '').trim().replace(/\/+$/, '');
  if (!trimmed) {
    return '';
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.username !== '' || parsed.password !== '') {
      return '';
    }
    if (parsed.protocol === 'https:') {
      return parsed.origin;
    }
    if (import.meta.env.DEV && parsed.protocol === 'http:') {
      return parsed.origin;
    }
    return '';
  } catch {
    return '';
  }
}

export const clientEnv = {
  adminPath: SAFE_SEGMENT_REGEX.test(RAW_ADMIN_PATH) ? RAW_ADMIN_PATH : 'admin',
  showAdminLink: (import.meta.env.VITE_SHOW_ADMIN_LINK ?? 'false').trim().toLowerCase() === 'true',
  turnstileSiteKey: (import.meta.env.VITE_TURNSTILE_SITE_KEY ?? '').trim(),
  siteUrl: parsePublicSiteUrl(import.meta.env.VITE_SITE_URL),
} as const;
