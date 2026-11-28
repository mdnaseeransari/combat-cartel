import { URL_MAX_LENGTH } from './limits';

export const ALLOWED_PLACEHOLDER_IMAGE_PATHS = new Set([
  '/placeholders/hero.svg',
  '/placeholders/class.svg',
  '/placeholders/trainer.svg',
  '/placeholders/gallery-1.svg',
  '/placeholders/gallery-2.svg',
  '/placeholders/gear.svg',
]);

const INSTAGRAM_HOSTS = new Set(['instagram.com', 'www.instagram.com']);
const FACEBOOK_HOSTS = new Set([
  'facebook.com',
  'www.facebook.com',
  'm.facebook.com',
  'fb.com',
  'www.fb.com',
]);
const YOUTUBE_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be']);

function parseHttpsUrl(raw: string): URL | null {
  if (raw.length === 0 || raw.length > URL_MAX_LENGTH) {
    return null;
  }
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' || parsed.username !== '' || parsed.password !== '') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function isValidInstagramUrl(raw: string): boolean {
  const parsed = parseHttpsUrl(raw);
  return parsed !== null && INSTAGRAM_HOSTS.has(parsed.hostname.toLowerCase());
}

export function isValidFacebookUrl(raw: string): boolean {
  const parsed = parseHttpsUrl(raw);
  return parsed !== null && FACEBOOK_HOSTS.has(parsed.hostname.toLowerCase());
}

export function isValidYoutubeUrl(raw: string): boolean {
  const parsed = parseHttpsUrl(raw);
  return parsed !== null && YOUTUBE_HOSTS.has(parsed.hostname.toLowerCase());
}

export function isValidGoogleMapsEmbedUrl(raw: string): boolean {
  const parsed = parseHttpsUrl(raw);
  if (!parsed) {
    return false;
  }
  return (
    parsed.hostname.toLowerCase() === 'www.google.com' &&
    parsed.port === '' &&
    parsed.pathname.startsWith('/maps/embed')
  );
}

const SAFE_PUBLIC_ID_REGEX = /^[a-zA-Z0-9_-]+\/[a-zA-Z0-9_-]+$/;
const VERSION_SEGMENT_REGEX = /^v\d+$/;
const ALLOWED_IMAGE_EXT_REGEX = /\.(?:jpg|jpeg|png|webp)$/;

export function isValidPublicIdForFolder(publicId: string, folder: string): boolean {
  if (!SAFE_PUBLIC_ID_REGEX.test(publicId)) {
    return false;
  }
  return publicId.startsWith(`${folder}/`);
}

export interface ManagedImageConfig {
  cloudName?: string;
  folder: string;
}

export function validateManagedImagePair(
  imageUrl: string,
  publicId: string | null | undefined,
  config: ManagedImageConfig,
): { ok: true; url: string; publicId: string | null } | { ok: false; message: string } {
  const trimmedUrl = imageUrl.trim();
  const trimmedPublicId = publicId ? publicId.trim() : null;

  if (ALLOWED_PLACEHOLDER_IMAGE_PATHS.has(trimmedUrl)) {
    if (trimmedPublicId) {
      return { ok: false, message: 'Placeholder images cannot have a Cloudinary publicId' };
    }
    return { ok: true, url: trimmedUrl, publicId: null };
  }

  if (!config.cloudName) {
    return { ok: false, message: 'Cloudinary is not configured for hosted images' };
  }

  if (!trimmedPublicId || !isValidPublicIdForFolder(trimmedPublicId, config.folder)) {
    return {
      ok: false,
      message: 'Hosted image requires a valid publicId inside the configured folder',
    };
  }

  const parsed = parseHttpsUrl(trimmedUrl);
  if (
    !parsed ||
    parsed.hostname.toLowerCase() !== 'res.cloudinary.com' ||
    parsed.port !== '' ||
    parsed.search !== '' ||
    parsed.hash !== ''
  ) {
    return { ok: false, message: 'Image URL must belong to our configured Cloudinary cloud' };
  }

  const segments = parsed.pathname.split('/').filter((segment) => segment.length > 0);
  if (
    segments.length < 5 ||
    segments[0] !== config.cloudName ||
    segments[1] !== 'image' ||
    segments[2] !== 'upload'
  ) {
    return { ok: false, message: 'Image URL does not match our Cloudinary cloud path' };
  }

  let tailIndex = 3;
  const maybeVersion = segments[tailIndex];
  if (maybeVersion && VERSION_SEGMENT_REGEX.test(maybeVersion)) {
    tailIndex += 1;
  }

  const remaining = segments.slice(tailIndex).join('/');
  const matchesExact = remaining === trimmedPublicId;
  const matchesWithExt =
    remaining.startsWith(`${trimmedPublicId}.`) && ALLOWED_IMAGE_EXT_REGEX.test(remaining);

  if (!matchesExact && !matchesWithExt) {
    return { ok: false, message: 'Image URL does not match the provided publicId' };
  }

  return { ok: true, url: trimmedUrl, publicId: trimmedPublicId };
}
