const RAW_ADMIN_PATH = (import.meta.env.VITE_ADMIN_PATH ?? 'admin')
  .trim()
  .replace(/^\/+|\/+$/g, '');

const SAFE_SEGMENT_REGEX = /^[a-zA-Z0-9_-]+$/;

export const clientEnv = {
  adminPath: SAFE_SEGMENT_REGEX.test(RAW_ADMIN_PATH) ? RAW_ADMIN_PATH : 'admin',
  showAdminLink: (import.meta.env.VITE_SHOW_ADMIN_LINK ?? 'false').trim().toLowerCase() === 'true',
  turnstileSiteKey: (import.meta.env.VITE_TURNSTILE_SITE_KEY ?? '').trim(),
} as const;
