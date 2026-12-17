export const PASSWORD_REQUIREMENTS = [
  'At least 8 characters',
  'At least one uppercase letter (A–Z)',
  'At least one lowercase letter (a–z)',
  'At least one number (0–9)',
  'At least one special character',
  'Must not be a commonly used weak password',
] as const;

const COMMON_WEAK_PASSWORDS = new Set([
  'password', 'password1', 'password123', 'password@123',
  '12345678', '123456789', 'qwerty123', 'qwertyuiop',
  'admin123', 'welcome123', 'letmein123', 'iloveyou',
  'password123!', 'qwerty123!', 'welcome123!', 'admin123!',
  'iloveyou123!', 'abcd1234!', 'aa123456!',
]);

export function getPasswordPolicyError(password: string): string | null {
  if (password.length < 8) return 'Password must contain at least 8 characters.';
  if (!/[A-Z]/.test(password)) return 'Password must include at least one uppercase letter.';
  if (!/[a-z]/.test(password)) return 'Password must include at least one lowercase letter.';
  if (!/[0-9]/.test(password)) return 'Password must include at least one number.';
  if (!/[^A-Za-z0-9]/.test(password)) return 'Password must include at least one special character.';
  if (COMMON_WEAK_PASSWORDS.has(password.toLowerCase())) {
    return 'This password is too common. Please choose a stronger password.';
  }
  return null;
}
