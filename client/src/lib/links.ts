import { z } from 'zod';

const WHATSAPP_DIGITS_REGEX = /^\d{10,15}$/;
const TEL_REGEX = /^\+?\d{7,15}$/;
const SAFE_EMAIL_CHARS_REGEX = /^[^\s/?#<>]+@[^\s/?#<>]+$/;
const STRICT_EMAIL_SCHEMA = z.email().max(254);
const MAX_MAP_EMBED_URL_LENGTH = 2000;

function hasControlChars(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) {
      return true;
    }
  }
  return false;
}

export function whatsappLink(digitsOnly: string, message?: string): string | null {
  const normalized = digitsOnly.trim();
  if (!WHATSAPP_DIGITS_REGEX.test(normalized)) {
    return null;
  }

  const base = `https://wa.me/${normalized}`;
  if (!message || message.trim().length === 0) {
    return base;
  }

  return `${base}?text=${encodeURIComponent(message.trim())}`;
}

export function telLink(phone: string): string | null {
  const compact = phone.trim().replace(/[\s()-]/g, '');
  if (!TEL_REGEX.test(compact)) {
    return null;
  }
  return `tel:${compact}`;
}

export function isValidEmailAddress(email: string | null | undefined): boolean {
  if (typeof email !== 'string') {
    return false;
  }
  const trimmed = email.trim();
  if (trimmed.length === 0 || trimmed.length > 254) {
    return false;
  }
  if (hasControlChars(trimmed) || !SAFE_EMAIL_CHARS_REGEX.test(trimmed)) {
    return false;
  }
  return STRICT_EMAIL_SCHEMA.safeParse(trimmed).success;
}

export function mailtoLink(email: string | null | undefined): string | null {
  if (!isValidEmailAddress(email)) {
    return null;
  }
  return `mailto:${(email as string).trim()}`;
}

export function isValidMapEmbedUrl(rawUrl: string | null | undefined): boolean {
  if (typeof rawUrl !== 'string') {
    return false;
  }
  const trimmed = rawUrl.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_MAP_EMBED_URL_LENGTH) {
    return false;
  }
  if (hasControlChars(trimmed)) {
    return false;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return false;
  }

  if (parsed.protocol !== 'https:') {
    return false;
  }
  if (parsed.username !== '' || parsed.password !== '') {
    return false;
  }
  if (parsed.hostname.toLowerCase() !== 'www.google.com') {
    return false;
  }
  if (parsed.port !== '') {
    return false;
  }
  if (!parsed.pathname.startsWith('/maps/embed')) {
    return false;
  }

  return true;
}

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function formatInr(amount: number): string {
  if (!Number.isFinite(amount)) {
    return '₹0';
  }
  return inrFormatter.format(amount);
}

export function transformCloudinaryUrl(src: string, width: number): string {
  const trimmed = src.trim();
  if (!trimmed.startsWith('https://res.cloudinary.com/')) {
    return trimmed;
  }

  const marker = '/image/upload/';
  const idx = trimmed.indexOf(marker);
  if (idx === -1) {
    return trimmed;
  }

  const safeWidth = Math.max(100, Math.min(2000, Math.round(width)));
  const prefix = trimmed.slice(0, idx + marker.length);
  const rest = trimmed.slice(idx + marker.length);

  if (rest.startsWith('f_auto,')) {
    return trimmed;
  }

  return `${prefix}f_auto,q_auto,w_${safeWidth},c_limit/${rest}`;
}

export function buildCloudinarySrcSet(
  src: string,
  widths: readonly number[] = [320, 640, 960, 1280],
): string | undefined {
  const trimmed = src.trim();
  if (!trimmed.startsWith('https://res.cloudinary.com/')) {
    return undefined;
  }
  const marker = '/image/upload/';
  const idx = trimmed.indexOf(marker);
  if (idx === -1) {
    return undefined;
  }
  const rest = trimmed.slice(idx + marker.length);
  if (rest.startsWith('f_auto,')) {
    return undefined;
  }

  const entries = widths
    .map((w) => Math.max(100, Math.min(2000, Math.round(w))))
    .filter((w, i, arr) => arr.indexOf(w) === i)
    .sort((a, b) => a - b)
    .map((w) => `${transformCloudinaryUrl(trimmed, w)} ${w}w`);

  return entries.length > 0 ? entries.join(', ') : undefined;
}
