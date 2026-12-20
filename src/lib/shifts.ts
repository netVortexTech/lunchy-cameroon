import { Shift, ShiftName, TimeSlot } from '@/types/lunch';
import { APP_TIMEZONE } from '@/config';

// Order matters: Night first (it carries into the next day), then Morning, then Afternoon.
export const SHIFTS: Record<ShiftName, Shift> = {
  night: { name: 'night', startHour: 0, endHour: 8 },
  morning: { name: 'morning', startHour: 8, endHour: 16 },
  afternoon: { name: 'afternoon', startHour: 16, endHour: 24 },
};

export const SHIFT_NAMES = Object.keys(SHIFTS) as ShiftName[];

export function isShiftName(value: unknown): value is ShiftName {
  return typeof value === 'string' && value in SHIFTS;
}

/** YYYY-MM-DD for a date as written on the device's own calendar. */
export function localYmd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const zoneFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: APP_TIMEZONE,
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23',
});

/** Calendar date and hour in the app's time zone (Africa/Douala), independent of the device clock zone. */
export function zonedParts(base: Date = new Date()): { ymd: string; hour: number } {
  const parts: Record<string, string> = {};
  for (const p of zoneFormat.formatToParts(base)) parts[p.type] = p.value;
  return { ymd: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) % 24 };
}

/** Adds whole days to a YYYY-MM-DD string. */
export function addDays(ymd: string, days: number): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().slice(0, 10);
}

/** Today's date in the app's time zone. */
export function todayYmd(base: Date = new Date()): string {
  return zonedParts(base).ymd;
}

/**
 * The "operating date" for a shift.
 * - morning / afternoon: today
 * - night: the night shift runs 00:00–08:00.
 *   • Booking made during those hours (hour < 8) → today's date.
 *   • Booking made later in the day / evening → tomorrow's date.
 */
export function getShiftDate(shift: ShiftName, base: Date = new Date()): string {
  const { ymd, hour } = zonedParts(base);
  return shift === 'night' && hour >= 8 ? addDays(ymd, 1) : ymd;
}

export function generateSlots(shiftName: ShiftName): TimeSlot[] {
  const shift = SHIFTS[shiftName];
  // The first and last hour of a shift are not available for lunch.
  const lunchStart = shift.startHour + 1;
  const lunchEnd = shift.endHour - 1;
  const slots: TimeSlot[] = [];
  const fmt = (min: number) => {
    const hh = Math.floor(min / 60) % 24;
    const mm = min % 60;
    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  };

  for (let startMin = lunchStart * 60; startMin + 30 <= lunchEnd * 60; startMin += 30) {
    slots.push({
      id: `${shiftName}-${fmt(startMin)}`,
      start: fmt(startMin),
      end: fmt(startMin + 30),
      shift: shiftName,
    });
  }
  return slots;
}

/** Stored as `lunch_time`. The database validates this exact format, en dash included. */
export function formatSlotRange(slot: TimeSlot): string {
  return `${slot.start} – ${slot.end}`;
}
