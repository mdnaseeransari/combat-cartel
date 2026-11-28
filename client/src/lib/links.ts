const WHATSAPP_DIGITS_REGEX = /^\d{10,15}$/;
const TEL_REGEX = /^\+?\d{7,15}$/;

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
