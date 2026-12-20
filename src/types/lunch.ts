export type ShiftName = 'morning' | 'afternoon' | 'night';
export type RequestStatus = 'pending' | 'approved' | 'rejected';

export interface Shift {
  name: ShiftName;
  startHour: number;
  endHour: number;
}

export interface TimeSlot {
  id: string;
  start: string; // "09:00"
  end: string;   // "09:30"
  shift: ShiftName;
}

export interface LunchRequest {
  id: string;
  employeeName: string;
  shift: ShiftName;
  lunchTime: string; // "09:00 – 09:30"
  status: RequestStatus;
  date: string;
  timestamp: string;
}

/** Fallback capacity per slot when the setting has not loaded yet. */
export const DEFAULT_MAX_PER_SLOT = 3;
