import { COMMON_WEAK_PASSWORDS } from './commonPasswords';
import { ADMIN_PASSWORD_MAX_LENGTH, ADMIN_PASSWORD_MIN_LENGTH } from './limits';

export const BCRYPT_COST = 12;

export const COMMON_PASSWORDS = new Set(
  COMMON_WEAK_PASSWORDS.map((entry) => entry.toLowerCase()),
);

export function validatePasswordStrength(password: string, normalizedEmail: string): string | null {
  if (password.length < ADMIN_PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${ADMIN_PASSWORD_MIN_LENGTH} characters long`;
  }
  if (password.length > ADMIN_PASSWORD_MAX_LENGTH) {
    return `Password must be ${ADMIN_PASSWORD_MAX_LENGTH} characters or fewer`;
  }

  const lowerPassword = password.toLowerCase();
  const cleanEmail = normalizedEmail.trim().toLowerCase();
  const localPart = cleanEmail.split('@')[0] ?? '';

  if (cleanEmail.length > 0 && lowerPassword === cleanEmail) {
    return 'Password must not match the email address';
  }
  if (localPart.length > 0 && lowerPassword.includes(localPart)) {
    return 'Password must not contain your email username';
  }
  if (lowerPassword.includes('combat') || lowerPassword.includes('cartel')) {
    return 'Password must not contain brand terms such as "combat" or "cartel"';
  }
  if (COMMON_PASSWORDS.has(lowerPassword)) {
    return 'Password is too common; choose a stronger passphrase';
  }
  return null;
}

export function assertValidPassword(password: string, normalizedEmail: string): void {
  const error = validatePasswordStrength(password, normalizedEmail);
  if (error) {
    throw new Error(error);
  }
}
