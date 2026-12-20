import type { TKey } from '@/i18n';

/**
 * Maps the messages raised by the database triggers (see supabase/migrations) to
 * translation keys, so employees get a clear message in their own language.
 */
export function bookingErrorKey(message: string | undefined | null): TKey {
  const msg = (message || '').toLowerCase();
  if (msg.includes('slot is full') || msg.includes('maximum')) return 'err.slotFull';
  if (msg.includes('already has a request') || msg.includes('one_active_request') || msg.includes('unique_employee_slot')) return 'err.duplicate';
  if (msg.includes('booking is closed')) return 'err.bookingClosed';
  if (msg.includes('not open for booking') || msg.includes('invalid booking date')) return 'err.shiftClosed';
  if (msg.includes('invalid employee name')) return 'err.invalidName';
  if (msg.includes('invalid time slot')) return 'err.invalidSlot';
  if (msg.includes('failed to fetch') || msg.includes('networkerror') || msg.includes('load failed')) return 'err.network';
  return 'err.generic';
}

/** Maps Supabase Auth messages to translation keys. */
export function authErrorKey(message: string | undefined | null): TKey {
  const msg = (message || '').toLowerCase();
  if (msg.includes('invalid login credentials')) return 'auth.invalidCredentials';
  if (msg.includes('email not confirmed')) return 'auth.emailNotConfirmed';
  if (msg.includes('already registered') || msg.includes('already been registered')) return 'auth.alreadyRegistered';
  if (msg.includes('rate limit') || msg.includes('too many') || msg.includes('security purposes')) return 'auth.rateLimited';
  if (msg.includes('weak') || msg.includes('at least 6') || msg.includes('should be at least')) return 'auth.weakPassword';
  if (msg.includes('failed to fetch') || msg.includes('networkerror') || msg.includes('load failed')) return 'err.network';
  return 'auth.generic';
}
