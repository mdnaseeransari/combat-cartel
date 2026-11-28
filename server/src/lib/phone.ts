import { PHONE_RAW_MAX_LENGTH } from './limits';

const INDIAN_MOBILE_REGEX = /^(?:\+?91|0)?([6-9]\d{9})$/;

export function normalizeIndianPhone(input: string): string | null {
  const trimmed = input.trim();
  if (trimmed.length === 0 || trimmed.length > PHONE_RAW_MAX_LENGTH) {
    return null;
  }

  const compact = trimmed.replace(/[\s()-]/g, '');
  if (compact.length > PHONE_RAW_MAX_LENGTH) {
    return null;
  }

  const match = INDIAN_MOBILE_REGEX.exec(compact);
  if (!match || !match[1]) {
    return null;
  }

  return `+91${match[1]}`;
}
