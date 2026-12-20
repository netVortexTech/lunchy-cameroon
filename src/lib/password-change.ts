import type { User } from '@supabase/supabase-js';
import type { TKey } from '@/i18n';

export function needsPasswordChange(user: Pick<User, 'user_metadata'> | null) {
  return user?.user_metadata?.must_change_password === true;
}

/** Returns a translation key describing the problem, or null when the password is acceptable. */
export function validateNewPassword(password: string, confirmation: string, currentPassword?: string): TKey | null {
  if (password.length < 6) return 'pw.errShort';
  if (password !== confirmation) return 'pw.errMismatch';
  if (currentPassword && password === currentPassword) return 'pw.errSame';
  return null;
}
