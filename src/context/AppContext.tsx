import { createContext, useContext, useState, useCallback, useEffect, useMemo, ReactNode } from 'react';
import { DEFAULT_MAX_PER_SLOT, LunchRequest, RequestStatus, ShiftName } from '@/types/lunch';
import { supabase } from '@/integrations/supabase/client';
import { addDays, getShiftDate, isShiftName, todayYmd } from '@/lib/shifts';
import type { Lang } from '@/i18n';

/** Thrown when the database change worked but Google Sheets could not be updated. */
export class SheetSyncError extends Error {
  constructor(message = 'Saved, but Google Sheets did not update') {
    super(message);
    this.name = 'SheetSyncError';
  }
}

/** Thrown when a sheet action is requested before a Google Sheet is connected. */
export class NoSheetError extends Error {
  constructor() {
    super('No spreadsheet configured');
    this.name = 'NoSheetError';
  }
}

interface AppState {
  activeShift: ShiftName;
  setActiveShift: (s: ShiftName) => Promise<void>;
  /** Operating date (YYYY-MM-DD, Africa/Douala) of the active shift. */
  shiftDate: string;
  requests: LunchRequest[];
  addRequest: (employeeName: string, lunchTime: string) => Promise<void>;
  approveRequest: (id: string) => Promise<void>;
  rejectRequest: (id: string) => Promise<void>;
  bulkApprove: () => Promise<void>;
  resetSchedule: () => Promise<void>;
  deleteRequest: (id: string) => Promise<void>;
  getSlotCount: (lunchTime: string) => number;
  employees: string[];
  addEmployee: (name: string) => Promise<void>;
  updateEmployee: (oldName: string, newName: string) => Promise<void>;
  deleteEmployee: (name: string) => Promise<void>;
  loading: boolean;
  /** True once employees, settings and today's requests have all loaded. */
  ready: boolean;
  spreadsheetId: string;
  /** Full link to the connected Google Sheet, or '' when none is saved. */
  sheetUrl: string;
  setSpreadsheetId: (id: string) => Promise<void>;
  sheetLanguage: Lang;
  setSheetLanguage: (lang: Lang) => Promise<void>;
  slotsVisible: boolean;
  setSlotsVisible: (visible: boolean) => Promise<void>;
  regenerateSheet: () => Promise<void>;
  maxPerSlot: Record<ShiftName, number>;
  setMaxPerSlot: (shift: ShiftName, value: number) => Promise<void>;
  getMaxPerSlot: (shift: ShiftName) => number;
  resyncShift: (shift: ShiftName) => Promise<number>;
}

type RequestRow = {
  id: string;
  employee_name: string;
  shift: string;
  lunch_time: string;
  status: string;
  date: string;
  created_at: string;
};

const toRequest = (r: RequestRow): LunchRequest => ({
  id: r.id,
  employeeName: r.employee_name,
  shift: r.shift as ShiftName,
  lunchTime: r.lunch_time,
  status: r.status as RequestStatus,
  date: r.date,
  timestamp: r.created_at,
});

const clampCapacity = (n: number) => Math.min(10, Math.max(1, Math.round(n)));

const DEFAULT_CAPACITY: Record<ShiftName, number> = {
  night: DEFAULT_MAX_PER_SLOT, morning: DEFAULT_MAX_PER_SLOT, afternoon: DEFAULT_MAX_PER_SLOT,
};

function resolveSheetId(value: string): string {
  const match = value.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  return match ? match[1] : value.trim();
}

const AppContext = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [activeShift, setActiveShiftLocal] = useState<ShiftName>('morning');
  const [requests, setRequests] = useState<LunchRequest[]>([]);
  const [employees, setEmployees] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [employeesLoaded, setEmployeesLoaded] = useState(false);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [spreadsheetId, setSpreadsheetIdLocal] = useState('');
  const [sheetLanguage, setSheetLanguageLocal] = useState<Lang>('fr');
  const [slotsVisible, setSlotsVisibleLocal] = useState(false);
  const [maxPerSlot, setMaxPerSlotState] = useState<Record<ShiftName, number>>(DEFAULT_CAPACITY);
  // Re-evaluated every 30 s so "today" rolls over at midnight (and the night shift at 08:00)
  // on screens that stay open all day.
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const today = todayYmd(now);
  const tomorrow = addDays(today, 1);
  // Effective date for the currently active shift (night shift = tomorrow after 08:00).
  const shiftDate = getShiftDate(activeShift, now);

  const applySetting = useCallback((key: string, value: string) => {
    if (key === 'active_shift' && isShiftName(value)) setActiveShiftLocal(value);
    else if (key === 'slots_visible') setSlotsVisibleLocal(value === 'true');
    else if (key === 'spreadsheet_id') setSpreadsheetIdLocal(value);
    else if (key === 'sheet_language') setSheetLanguageLocal(value === 'en' ? 'en' : 'fr');
    else if (key.startsWith('max_per_slot_')) {
      const shift = key.replace('max_per_slot_', '');
      const n = parseInt(value, 10);
      if (isShiftName(shift) && !Number.isNaN(n)) {
        setMaxPerSlotState(prev => ({ ...prev, [shift]: clampCapacity(n) }));
      }
    }
  }, []);

  const loadEmployees = useCallback(async () => {
    const { data } = await supabase.from('employees').select('name').order('name');
    if (data) setEmployees(data.map(e => e.name));
    setEmployeesLoaded(true);
  }, []);

  // One query for every setting. RLS hides `spreadsheet_id` from anyone who is not a supervisor.
  const loadSettings = useCallback(async () => {
    const { data } = await supabase.from('app_settings').select('key,value');
    if (data) {
      if (!data.some(row => row.key === 'spreadsheet_id')) setSpreadsheetIdLocal('');
      for (const row of data) applySetting(row.key, row.value);
    }
    setSettingsLoaded(true);
  }, [applySetting]);

  const loadRequests = useCallback(async () => {
    const { data } = await supabase.from('lunch_requests').select('*').in('date', [today, tomorrow]);
    if (data) setRequests(data.map(toRequest));
    setLoading(false);
  }, [today, tomorrow]);

  // Employees
  useEffect(() => {
    void loadEmployees();
    const channel = supabase.channel('employees-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'employees' }, () => { void loadEmployees(); })
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [loadEmployees]);

  // Settings. Reloaded on sign-in/out because supervisors can read more keys than the public.
  useEffect(() => {
    void loadSettings();
    const channel = supabase.channel('settings-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'app_settings' }, (payload) => {
        const row = payload.new as { key?: string; value?: string } | null;
        if (row?.key && typeof row.value === 'string') applySetting(row.key, row.value);
      })
      .subscribe();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') setTimeout(() => { void loadSettings(); }, 0);
    });
    return () => { void supabase.removeChannel(channel); subscription.unsubscribe(); };
  }, [loadSettings, applySetting]);

  // Requests for today AND tomorrow (night-shift records live on tomorrow's date)
  useEffect(() => {
    void loadRequests();
    const inWindow = (date: string) => date === today || date === tomorrow;

    const channel = supabase.channel('requests-changes')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'lunch_requests' }, (payload) => {
        const row = payload.new as RequestRow;
        if (!inWindow(row.date)) return;
        setRequests(prev => (prev.some(p => p.id === row.id) ? prev : [...prev, toRequest(row)]));
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'lunch_requests' }, (payload) => {
        const row = payload.new as RequestRow;
        // Take the whole row, not just the status: renaming an employee updates their requests too.
        setRequests(prev => prev.map(p => (p.id === row.id ? toRequest(row) : p)));
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'lunch_requests' }, (payload) => {
        const row = payload.old as { id?: string };
        setRequests(prev => prev.filter(p => p.id !== row.id));
      })
      .subscribe();

    return () => { void supabase.removeChannel(channel); };
  }, [loadRequests, today, tomorrow]);

  // Phones suspend sockets in the background; refresh everything when the tab is shown again
  // or the connection comes back, so nobody acts on a stale screen.
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState !== 'visible') return;
      setNow(new Date());
      void loadRequests();
      void loadSettings();
      void loadEmployees();
    };
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('online', refresh);
    return () => {
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('online', refresh);
    };
  }, [loadRequests, loadSettings, loadEmployees]);

  const saveSetting = useCallback(async (key: string, value: string) => {
    const { error } = await supabase.from('app_settings').upsert(
      { key, value, updated_at: new Date().toISOString() },
      { onConflict: 'key' },
    );
    if (error) throw new Error(error.message);
  }, []);

  const setActiveShift = useCallback(async (s: ShiftName) => {
    const previous = activeShift;
    setActiveShiftLocal(s);
    try {
      await saveSetting('active_shift', s);
    } catch (e) {
      setActiveShiftLocal(previous);
      throw e;
    }
  }, [activeShift, saveSetting]);

  const addRequest = useCallback(async (employeeName: string, lunchTime: string) => {
    // Night-shift requests made after 08:00 are filed on the next calendar day.
    // The database re-validates everything (name, slot, capacity, duplicates, booking open)
    // and always stores new public requests as "pending".
    const { data, error } = await supabase.from('lunch_requests').insert({
      employee_name: employeeName,
      shift: activeShift,
      lunch_time: lunchTime,
      status: 'pending',
      date: getShiftDate(activeShift),
    }).select('*').single();
    if (error) throw new Error(error.message);
    // Show it immediately even if the realtime event is slow to arrive.
    if (data) setRequests(prev => (prev.some(p => p.id === data.id) ? prev : [...prev, toRequest(data)]));
  }, [activeShift]);

  const invokeSync = useCallback(async (body: Record<string, unknown>) => {
    // Retry once — a transient failure used to silently drop names from the sheet.
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const { error } = await supabase.functions.invoke('sync-to-sheets', {
          body: { spreadsheetId: resolveSheetId(spreadsheetId), ...body },
        });
        if (!error) return true;
        console.error('Sheet sync error:', error);
      } catch (e) {
        console.error('Failed to sync to sheets:', e);
      }
      if (attempt === 0) await new Promise(res => setTimeout(res, 1200));
    }
    return false;
  }, [spreadsheetId]);

  // Replace the sheet's rows for a shift/date with the authoritative approved set from the
  // database, so removals and replacements show up (not just additions).
  const syncShiftFromDb = useCallback(async (shift: ShiftName, date: string) => {
    if (!spreadsheetId) return 0;
    const { data, error } = await supabase
      .from('lunch_requests')
      .select('*')
      .eq('shift', shift)
      .eq('date', date)
      .eq('status', 'approved')
      .order('created_at');
    if (error || !data) throw new SheetSyncError();
    const rows = data.map(r => [r.date, r.shift, r.employee_name, r.lunch_time, 'approved', r.created_at]);
    const synced = await invokeSync({ rows, replace: { shift, dates: [date] } });
    if (!synced) throw new SheetSyncError();
    return rows.length;
  }, [spreadsheetId, invokeSync]);

  const approveRequest = useCallback(async (id: string) => {
    const { data, error } = await supabase
      .from('lunch_requests')
      .update({ status: 'approved' })
      .eq('id', id)
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message || 'Request not found');
    setRequests(prev => prev.map(p => (p.id === data.id ? toRequest(data) : p)));
    await syncShiftFromDb(data.shift as ShiftName, data.date);
  }, [syncShiftFromDb]);

  const bulkApprove = useCallback(async () => {
    const ids = requests
      .filter(r => r.status === 'pending' && r.shift === activeShift && r.date === shiftDate)
      .map(r => r.id);
    if (ids.length === 0) return;

    const { error } = await supabase.from('lunch_requests').update({ status: 'approved' }).in('id', ids);
    if (error) throw new Error(error.message);
    setRequests(prev => prev.map(p => (ids.includes(p.id) ? { ...p, status: 'approved' } : p)));
    await syncShiftFromDb(activeShift, shiftDate);
  }, [requests, activeShift, shiftDate, syncShiftFromDb]);

  const rejectRequest = useCallback(async (id: string) => {
    const { error } = await supabase.from('lunch_requests').update({ status: 'rejected' }).eq('id', id);
    if (error) throw new Error(error.message);
    setRequests(prev => prev.map(p => (p.id === id ? { ...p, status: 'rejected' } : p)));
  }, []);

  const deleteRequest = useCallback(async (id: string) => {
    const { data, error } = await supabase.from('lunch_requests').delete().eq('id', id).select('shift,date,status');
    if (error) throw new Error(error.message);
    setRequests(prev => prev.filter(p => p.id !== id));
    const removed = data?.[0];
    if (removed?.status === 'approved') {
      await syncShiftFromDb(removed.shift as ShiftName, removed.date);
    }
  }, [syncShiftFromDb]);

  const resetSchedule = useCallback(async () => {
    // Wipe both today's day-shifts and tomorrow's night-shift records
    const { error } = await supabase.from('lunch_requests').delete().in('date', [today, tomorrow]);
    if (error) throw new Error(error.message);
    setRequests([]);
    // Keep the sheet in step with the now-empty schedule. A sheet failure must not undo the reset.
    if (spreadsheetId) {
      const synced = await invokeSync({ rows: [], replace: { dates: [today, tomorrow] } });
      if (!synced) throw new SheetSyncError();
    }
  }, [today, tomorrow, spreadsheetId, invokeSync]);

  const setSpreadsheetId = useCallback(async (id: string) => {
    await saveSetting('spreadsheet_id', id);
    setSpreadsheetIdLocal(id);
  }, [saveSetting]);

  const setSheetLanguage = useCallback(async (lang: Lang) => {
    await saveSetting('sheet_language', lang);
    setSheetLanguageLocal(lang);
  }, [saveSetting]);

  const setSlotsVisible = useCallback(async (visible: boolean) => {
    setSlotsVisibleLocal(visible);
    try {
      await saveSetting('slots_visible', String(visible));
    } catch (e) {
      setSlotsVisibleLocal(!visible);
      throw e;
    }
  }, [saveSetting]);

  // Rebuild the sheet from the database: every approved request for today and tomorrow replaces
  // whatever the sheet holds for those dates, so regenerating never creates duplicate rows.
  const regenerateSheet = useCallback(async () => {
    if (!spreadsheetId) throw new NoSheetError();
    const { data, error } = await supabase
      .from('lunch_requests')
      .select('*')
      .in('date', [today, tomorrow])
      .eq('status', 'approved')
      .order('created_at');
    if (error || !data) throw new SheetSyncError();
    const rows = data.map(r => [r.date, r.shift, r.employee_name, r.lunch_time, 'approved', r.created_at]);
    const synced = await invokeSync({ rows, replace: { dates: [today, tomorrow] } });
    if (!synced) throw new SheetSyncError();
  }, [spreadsheetId, today, tomorrow, invokeSync]);

  const resyncShift = useCallback(async (shift: ShiftName) => {
    if (!spreadsheetId) throw new NoSheetError();
    return await syncShiftFromDb(shift, getShiftDate(shift));
  }, [spreadsheetId, syncShiftFromDb]);

  const getSlotCount = useCallback((lunchTime: string) => {
    return requests.filter(r =>
      r.lunchTime === lunchTime &&
      r.shift === activeShift &&
      r.date === shiftDate &&
      (r.status === 'approved' || r.status === 'pending')
    ).length;
  }, [requests, activeShift, shiftDate]);

  // Employee CRUD
  const addEmployee = useCallback(async (name: string) => {
    const { error } = await supabase.from('employees').insert({ name });
    if (error) throw new Error(error.message);
    setEmployees(prev => (prev.includes(name) ? prev : [...prev, name].sort((a, b) => a.localeCompare(b))));
  }, []);

  const updateEmployee = useCallback(async (oldName: string, newName: string) => {
    // A database trigger carries the new name over to the employee's current requests.
    const { error } = await supabase.from('employees').update({ name: newName }).eq('name', oldName);
    if (error) throw new Error(error.message);
    void loadEmployees();
  }, [loadEmployees]);

  const deleteEmployee = useCallback(async (name: string) => {
    const { error } = await supabase.from('employees').delete().eq('name', name);
    if (error) throw new Error(error.message);
    setEmployees(prev => prev.filter(n => n !== name));
  }, []);

  const setMaxPerSlot = useCallback(async (shift: ShiftName, value: number) => {
    const clamped = clampCapacity(value);
    const previous = maxPerSlot[shift];
    setMaxPerSlotState(prev => ({ ...prev, [shift]: clamped }));
    try {
      await saveSetting(`max_per_slot_${shift}`, String(clamped));
    } catch (e) {
      setMaxPerSlotState(prev => ({ ...prev, [shift]: previous }));
      throw e;
    }
  }, [maxPerSlot, saveSetting]);

  const getMaxPerSlot = useCallback((shift: ShiftName) => maxPerSlot[shift] ?? DEFAULT_MAX_PER_SLOT, [maxPerSlot]);

  const sheetUrl = useMemo(() => {
    if (!spreadsheetId) return '';
    return `https://docs.google.com/spreadsheets/d/${resolveSheetId(spreadsheetId)}/`;
  }, [spreadsheetId]);

  return (
    <AppContext.Provider value={{
      activeShift, setActiveShift, shiftDate,
      requests, addRequest, approveRequest, rejectRequest, bulkApprove,
      resetSchedule, deleteRequest, getSlotCount,
      employees, addEmployee, updateEmployee, deleteEmployee,
      loading,
      ready: !loading && employeesLoaded && settingsLoaded,
      spreadsheetId, sheetUrl, setSpreadsheetId,
      sheetLanguage, setSheetLanguage,
      slotsVisible, setSlotsVisible,
      regenerateSheet,
      maxPerSlot, setMaxPerSlot, getMaxPerSlot,
      resyncShift,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
