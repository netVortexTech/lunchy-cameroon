import { describe, expect, it } from 'vitest';
import { en } from './en';
import { fr } from './fr';
import { translate } from './index';
import { authErrorKey, bookingErrorKey } from '@/lib/errors';

const placeholders = (s: string) => (s.match(/\{\w+\}/g) || []).sort().join(',');

describe('translations', () => {
  it('has exactly the same keys in French and English', () => {
    expect(Object.keys(fr).sort()).toEqual(Object.keys(en).sort());
  });

  it('uses the same placeholders in both languages', () => {
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      expect(placeholders(fr[key]), key).toBe(placeholders(en[key]));
    }
  });

  it('never leaves a French string empty', () => {
    for (const [key, value] of Object.entries(fr)) expect(value.trim(), key).not.toBe('');
  });

  it('interpolates variables', () => {
    expect(translate('en', 'shift.changed', { shift: 'Night Shift' })).toBe('Active shift: Night Shift');
    expect(translate('fr', 'req.approved', { name: 'Diane', slot: '12:00 – 12:30' })).toBe('Diane approuvé(e) pour 12:00 – 12:30');
  });

  it('applies each language’s plural rule', () => {
    expect(translate('en', 'slot.left', { count: 1 })).toBe('1 spot left');
    expect(translate('en', 'slot.left', { count: 2 })).toBe('2 spots left');
    expect(translate('en', 'em.count', { count: 0 })).toBe('0 employees');
    expect(translate('fr', 'em.count', { count: 0 })).toBe('0 employé');
    expect(translate('fr', 'slot.left', { count: 3 })).toBe('3 places libres');
  });
});

describe('error mapping', () => {
  it('maps database trigger messages to translation keys', () => {
    expect(bookingErrorKey('This time slot is full (maximum 3 people allowed)')).toBe('err.slotFull');
    expect(bookingErrorKey('Employee Diane already has a request for this shift')).toBe('err.duplicate');
    expect(bookingErrorKey('duplicate key value violates unique constraint "one_active_request_per_shift"')).toBe('err.duplicate');
    expect(bookingErrorKey('Booking is closed')).toBe('err.bookingClosed');
    expect(bookingErrorKey('This shift is not open for booking')).toBe('err.shiftClosed');
    expect(bookingErrorKey('Invalid employee name: X')).toBe('err.invalidName');
    expect(bookingErrorKey('Invalid time slot')).toBe('err.invalidSlot');
    expect(bookingErrorKey('TypeError: Failed to fetch')).toBe('err.network');
    expect(bookingErrorKey('')).toBe('err.generic');
  });

  it('maps auth messages to translation keys', () => {
    expect(authErrorKey('Invalid login credentials')).toBe('auth.invalidCredentials');
    expect(authErrorKey('Email not confirmed')).toBe('auth.emailNotConfirmed');
    expect(authErrorKey('User already registered')).toBe('auth.alreadyRegistered');
    expect(authErrorKey('something else')).toBe('auth.generic');
  });
});
