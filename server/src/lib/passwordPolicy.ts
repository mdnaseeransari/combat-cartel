import { ADMIN_PASSWORD_MAX_LENGTH, ADMIN_PASSWORD_MIN_LENGTH } from './limits';

export const BCRYPT_COST = 12;

export const COMMON_PASSWORDS = new Set([
  'password1234',
  '123456789012',
  'qwerty123456',
  'admin1234567',
  'combatcartel',
  'letmein12345',
  'welcome12345',
  'password123!',
  'changeme1234',
  'iloveyou1234',
  'football1234',
  'passw0rd1234',
]);

export function validatePasswordStrength(password: string, normalizedEmail: string): string | null {
  if (password.length < ADMIN_PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${ADMIN_PASSWORD_MIN_LENGTH} characters long`;
  }
  if (password.length > ADMIN_PASSWORD_MAX_LENGTH) {
    return `Password must be ${ADMIN_PASSWORD_MAX_LENGTH} characters or fewer`;
  }
  if (password.toLowerCase() === normalizedEmail.trim().toLowerCase()) {
    return 'Password must not match the email address';
  }
  if (COMMON_PASSWORDS.has(password.toLowerCase())) {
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
