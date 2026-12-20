import { describe, expect, it } from 'vitest';
import { addDays, formatSlotRange, generateSlots, getShiftDate, todayYmd, zonedParts } from './shifts';

describe('slots', () => {
  it('gives every shift 12 half-hour slots, skipping its first and last hour', () => {
    const morning = generateSlots('morning');
    expect(morning).toHaveLength(12);
    expect(formatSlotRange(morning[0])).toBe('09:00 – 09:30');
    expect(formatSlotRange(morning[11])).toBe('14:30 – 15:00');

    const night = generateSlots('night');
    expect(formatSlotRange(night[0])).toBe('01:00 – 01:30');
    expect(formatSlotRange(night[11])).toBe('06:30 – 07:00');

    const afternoon = generateSlots('afternoon');
    expect(formatSlotRange(afternoon[0])).toBe('17:00 – 17:30');
    expect(formatSlotRange(afternoon[11])).toBe('22:30 – 23:00');
  });
});

describe('dates in Africa/Douala (UTC+1)', () => {
  it('uses the Cameroon calendar day, not UTC or the device zone', () => {
    // 23:30 UTC on the 20th is already 00:30 on the 21st in Douala.
    const lateUtc = new Date('2026-12-20T23:30:00Z');
    expect(zonedParts(lateUtc)).toEqual({ ymd: '2026-12-21', hour: 0 });
    expect(todayYmd(lateUtc)).toBe('2026-12-21');
  });

  it('files day shifts on today', () => {
    const noon = new Date('2026-12-21T11:00:00Z'); // 12:00 in Douala
    expect(getShiftDate('morning', noon)).toBe('2026-12-21');
    expect(getShiftDate('afternoon', noon)).toBe('2026-12-21');
  });

  it('files the night shift on today before 08:00 and on tomorrow after', () => {
    expect(getShiftDate('night', new Date('2026-12-21T05:00:00Z'))).toBe('2026-12-21'); // 06:00
    expect(getShiftDate('night', new Date('2026-12-21T07:00:00Z'))).toBe('2026-12-22'); // 08:00
    expect(getShiftDate('night', new Date('2026-12-21T20:00:00Z'))).toBe('2026-12-22'); // 21:00
  });

  it('rolls over month and year ends', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
  });
});
