import { useApp, SheetSyncError, NoSheetError } from '@/context/AppContext';
import { useI18n } from '@/i18n/LanguageContext';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { BRAND, APP_TIMEZONE } from '@/config';
import type { TKey, Lang } from '@/i18n';
import { LANGS } from '@/i18n';
import { useAuth } from '@/context/AuthContext';
import { ShiftSelector } from '@/components/ShiftSelector';
import { PendingRequests } from '@/components/PendingRequests';
import { ScheduleView } from '@/components/ScheduleView';
import { EmployeeManager } from '@/components/EmployeeManager';
import { AdminManager } from '@/components/AdminManager';
import { WelcomeParticles } from '@/components/WelcomeParticles';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { MadeBy } from '@/components/MadeBy';
import { Skeleton } from '@/components/ui/skeleton';
import { SHIFT_NAMES } from '@/lib/shifts';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { toast } from 'sonner';
import { AnimatePresence, motion } from 'framer-motion';
import {
  RotateCcw, ClipboardList, CalendarCheck, Link as LinkIcon, FileSpreadsheet, LogOut, CheckCheck, Users, Eye, EyeOff,
  Home, ShieldCheck, RefreshCw, UsersRound, Minus, Plus, GraduationCap, Settings, Menu, Hourglass, CircleCheck,
  ListChecks, Sun, Moon, Sunset, Clock, ChevronRight, AlertCircle, Save,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ShiftName } from '@/types/lunch';
import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { TourDialog, useTrainingGuide } from '@/components/TrainingGuide';

type Section = 'requests' | 'schedule' | 'settings' | 'team';

const SECTIONS: { id: Section; label: TKey; description: TKey; icon: LucideIcon }[] = [
  { id: 'requests', label: 'admin.sec.requests', description: 'admin.sec.requestsDesc', icon: ClipboardList },
  { id: 'schedule', label: 'admin.sec.schedule', description: 'admin.sec.scheduleDesc', icon: CalendarCheck },
  { id: 'settings', label: 'admin.sec.settings', description: 'admin.sec.settingsDesc', icon: Settings },
  { id: 'team', label: 'admin.sec.team', description: 'admin.sec.teamDesc', icon: Users },
];

const SHIFT_ICONS: Partial<Record<ShiftName, LucideIcon>> = { night: Moon, morning: Sun, afternoon: Sunset };

function sectionFromHash(hash: string): Section {
  const id = hash.replace('#', '');
  return SECTIONS.some(s => s.id === id) ? (id as Section) : 'requests';
}

type SidebarProps = {
  idPrefix: string;
  section: Section;
  pendingCount: number;
  onSelect: (s: Section) => void;
  onStartTour: () => void;
  onSignOut: () => void;
};

function SidebarContent({ idPrefix, section, pendingCount, onSelect, onStartTour, onSignOut }: SidebarProps) {
  const { t } = useI18n();
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-5 py-5 border-b border-header-foreground/10">
        <img src={BRAND.logo} alt={BRAND.name} className="w-11 h-11 shrink-0" />
        <div className="min-w-0">
          <p className="font-heading font-bold leading-tight">{t('app.supervisor')}</p>
          <p className="text-xs text-header-foreground/60">{t('app.name')}</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label={t('admin.navAria')}>
        <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-header-foreground/40">{t('admin.manage')}</p>
        {SECTIONS.map(s => {
          const Icon = s.icon;
          const active = s.id === section;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => onSelect(s.id)}
              aria-current={active ? 'page' : undefined}
              className={`group relative w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                active ? 'text-primary-foreground' : 'text-header-foreground/75 hover:text-header-foreground hover:bg-header-foreground/5'
              }`}
            >
              {active && (
                <motion.span
                  layoutId={`${idPrefix}-active-section`}
                  className="absolute inset-0 rounded-xl bg-primary shadow-[0_0_0_1px_hsl(var(--primary)/0.4),0_8px_20px_-8px_hsl(var(--primary)/0.6)]"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                />
              )}
              <Icon className="relative w-4 h-4 shrink-0 transition-transform group-hover:scale-110" />
              <span className="relative flex-1 text-left">{t(s.label)}</span>
              {s.id === 'requests' && pendingCount > 0 && (
                <span
                  className={`relative min-w-[1.25rem] h-5 px-1.5 rounded-full text-[11px] font-bold flex items-center justify-center ${
                    active ? 'bg-header text-header-foreground' : 'bg-primary text-primary-foreground'
                  }`}
                >
                  {pendingCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="px-3 py-4 space-y-1 border-t border-header-foreground/10">
        <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-header-foreground/40">{t('admin.quickActions')}</p>
        <button
          type="button"
          onClick={onStartTour}
          className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-header-foreground/75 hover:text-header-foreground hover:bg-header-foreground/5 transition-colors"
        >
          <GraduationCap className="w-4 h-4" />
          {t('admin.startTour')}
        </button>
        <Link
          to="/"
          className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-header-foreground/75 hover:text-header-foreground hover:bg-header-foreground/5 transition-colors"
        >
          <Home className="w-4 h-4" />
          {t('common.employeePage')}
        </Link>
        <button
          type="button"
          onClick={onSignOut}
          className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-header-foreground/75 hover:text-header-foreground hover:bg-destructive/80 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          {t('common.signOut')}
        </button>
        <div className="px-3 pt-3 flex flex-col items-start gap-3">
          <LanguageSwitcher tone="dark" />
          <MadeBy tone="dark" />
        </div>
      </div>
    </div>
  );
}

export default function AdminPage() {
  const { activeShift, shiftDate, resetSchedule, requests, spreadsheetId, sheetUrl, setSpreadsheetId, sheetLanguage, setSheetLanguage, bulkApprove, slotsVisible, setSlotsVisible, regenerateSheet, maxPerSlot, setMaxPerSlot, resyncShift, ready } = useApp();
  const { t, locale } = useI18n();
  const shiftLabel = t(`shift.${activeShift}`);
  const { signOut } = useAuth();
  const training = useTrainingGuide();
  const [sheetInput, setSheetInput] = useState(spreadsheetId);
  const [regenerating, setRegenerating] = useState(false);
  const [resyncing, setResyncing] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  // The section lives in the URL hash, so the phone/browser Back button moves between sections.
  const section = sectionFromHash(location.hash);
  const [menuOpen, setMenuOpen] = useState(false);
  const [approving, setApproving] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [savingSheet, setSavingSheet] = useState(false);
  const [sheetError, setSheetError] = useState<string | null>(null);
  const [capacityBusy, setCapacityBusy] = useState<ShiftName | null>(null);
  const [togglingSlots, setTogglingSlots] = useState(false);

  useEffect(() => { setSheetInput(spreadsheetId); }, [spreadsheetId]);

  const todayRequests = requests.filter(r => r.date === shiftDate && r.shift === activeShift);
  const pendingCount = todayRequests.filter(r => r.status === 'pending').length;
  const approvedCount = todayRequests.filter(r => r.status === 'approved').length;
  const current = SECTIONS.find(s => s.id === section) ?? SECTIONS[0];
  const CurrentIcon = current.icon;

  useEffect(() => {
    document.title = `${t(current.label)} · ${t('app.dashboard')}`;
  }, [current.label, t]);

  const selectSection = (next: Section) => {
    setMenuOpen(false);
    if (next !== section) navigate({ hash: `#${next}` });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const startTour = () => {
    setMenuOpen(false);
    training.start();
  };

  const confirmReset = async () => {
    try {
      await resetSchedule();
      toast.success(t('admin.resetOk'));
    } catch (e) {
      if (e instanceof SheetSyncError) {
        // The schedule was cleared; only the sheet is behind.
        toast.warning(`${t('admin.resetOk')} ${t('admin.resyncFail')}`);
        return;
      }
      toast.error(t('admin.resetFail'));
      throw e;
    }
  };

  const handleBulkApprove = async () => {
    if (approving) return;
    if (pendingCount === 0) {
      toast.info(t('admin.noPending'));
      return;
    }
    const count = pendingCount;
    setApproving(true);
    try {
      await bulkApprove();
      toast.success(t('admin.approvedN', { count }));
    } catch (e) {
      if (e instanceof SheetSyncError) {
        toast.warning(t('admin.approvedNoSync', { summary: t('admin.approvedN', { count }) }));
      } else {
        toast.error(t('admin.approveAllFail'));
      }
    } finally {
      setApproving(false);
    }
  };

  const toggleSlots = async (checked: boolean) => {
    if (togglingSlots) return;
    setTogglingSlots(true);
    try {
      await setSlotsVisible(checked);
      toast.success(t(checked ? 'admin.slotsOn' : 'admin.slotsOff'));
    } catch {
      toast.error(t('admin.slotsFail'));
    } finally {
      setTogglingSlots(false);
    }
  };

  const saveSheet = async () => {
    if (savingSheet) return;
    const value = sheetInput.trim();
    if (!value) {
      setSheetError(t('admin.sheetErrEmpty'));
      return;
    }
    const looksValid = /\/spreadsheets\/d\/[a-zA-Z0-9-_]+/.test(value) || /^[a-zA-Z0-9-_]{20,}$/.test(value);
    if (!looksValid) {
      setSheetError(t('admin.sheetErrInvalid'));
      return;
    }
    setSheetError(null);
    setSavingSheet(true);
    try {
      await setSpreadsheetId(value);
      toast.success(t('admin.sheetSaved'));
    } catch {
      toast.error(t('admin.sheetSaveFail'));
    } finally {
      setSavingSheet(false);
    }
  };

  const handleCopyLink = async () => {
    // The link saved in Settings, not a fixed one.
    if (!sheetUrl) {
      toast.info(t('admin.copyNone'));
      return;
    }
    try {
      await navigator.clipboard.writeText(sheetUrl);
      toast.success(t('admin.copyOk'));
    } catch {
      toast.error(t('admin.copyFail'));
    }
  };

  const handleResync = async () => {
    if (resyncing) return;
    setResyncing(true);
    try {
      const n = await resyncShift(activeShift);
      toast.success(n > 0 ? t('admin.resynced', { count: n, shift: shiftLabel }) : t('admin.resyncNothing'));
    } catch (e) {
      toast.error(t(e instanceof NoSheetError ? 'admin.noSheet' : 'admin.resyncFail'));
    } finally {
      setResyncing(false);
    }
  };

  const handleRegenerate = async () => {
    if (regenerating) return;
    setRegenerating(true);
    try {
      await regenerateSheet();
      toast.success(t('admin.regenOk'));
    } catch (e) {
      toast.error(t(e instanceof NoSheetError ? 'admin.noSheet' : 'admin.regenFail'));
    } finally {
      setRegenerating(false);
    }
  };

  const changeSheetLanguage = async (next: Lang) => {
    if (next === sheetLanguage) return;
    try {
      await setSheetLanguage(next);
      toast.success(t('admin.sheetLangSaved'));
    } catch {
      toast.error(t('admin.sheetSaveFail'));
    }
  };

  const stats = [
    { label: t('admin.statPending'), value: pendingCount, icon: Hourglass, tone: 'text-slot-pending', iconBg: 'bg-slot-pending-bg' },
    { label: t('admin.statApproved'), value: approvedCount, icon: CircleCheck, tone: 'text-slot-available', iconBg: 'bg-slot-available-bg' },
    { label: t('admin.statTotal'), value: todayRequests.length, icon: ListChecks, tone: 'text-foreground', iconBg: 'bg-muted' },
    { label: t('admin.statShift'), value: t(`shift.short.${activeShift}`), icon: SHIFT_ICONS[activeShift] ?? Clock, tone: 'text-primary-ink', iconBg: 'bg-primary/15' },
  ];

  const todayLabel = new Date().toLocaleDateString(locale, { weekday: 'long', month: 'short', day: 'numeric', timeZone: APP_TIMEZONE });

  return (
    <div className="min-h-screen bg-background lg:flex">
      <WelcomeParticles area="admin" />
      <TourDialog open={training.tourOpen} onOpenChange={training.setTourOpen} />
      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title={t('admin.resetTitle')}
        description={t('admin.resetBody')}
        confirmLabel={t('admin.resetConfirm')}
        onConfirm={confirmReset}
      />

      {/* Sidebar — desktop */}
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0 bg-header text-header-foreground border-r-4 border-primary">
        <SidebarContent
          idPrefix="desktop"
          section={section}
          pendingCount={pendingCount}
          onSelect={selectSection}
          onStartTour={startTour}
          onSignOut={() => signOut()}
        />
      </aside>

      {/* Sidebar — mobile drawer */}
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="w-72 p-0 bg-header text-header-foreground border-r-4 border-primary">
          <SheetTitle className="sr-only">{t('admin.navTitle')}</SheetTitle>
          <SidebarContent
            idPrefix="mobile"
            section={section}
            pendingCount={pendingCount}
            onSelect={selectSection}
            onStartTour={startTour}
            onSignOut={() => signOut()}
          />
        </SheetContent>
      </Sheet>

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Header */}
        <header className="sticky top-0 z-30 bg-background/85 backdrop-blur-md border-b">
          <div className="px-4 lg:px-8 h-16 flex items-center gap-3">
            <Button variant="ghost" size="icon" className="lg:hidden -ml-2" onClick={() => setMenuOpen(true)} aria-label={t('admin.openMenu')}>
              <Menu className="w-5 h-5" />
            </Button>
            <img src={BRAND.logo} alt={BRAND.name} className="w-9 h-9 shrink-0 lg:hidden" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="hidden sm:inline">{t('app.dashboard')}</span>
                <ChevronRight className="hidden sm:block w-3 h-3" />
                <span className="font-medium text-foreground">{t(current.label)}</span>
              </div>
              <p className="text-xs text-muted-foreground truncate">
                {shiftLabel} • {todayLabel}
              </p>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <LanguageSwitcher className="lg:hidden" />
              <Button size="sm" variant="outline" className="h-9 gap-1.5" onClick={handleCopyLink} aria-label={t('admin.copyLink')}>
                <LinkIcon className="w-4 h-4" />
                <span className="hidden sm:inline">{t('admin.copyLink')}</span>
              </Button>
            </div>
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl px-4 lg:px-8 pt-6 pb-28 lg:pb-6 space-y-6">
          {/* Page title */}
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-header text-primary flex items-center justify-center shadow-sm">
              <CurrentIcon className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-heading text-2xl font-bold leading-tight">{t(current.label)}</h1>
              <p className="text-sm text-muted-foreground">{t(current.description)}</p>
            </div>
          </div>

          {/* Controls Bar */}
          <div className="flex items-center justify-between flex-wrap gap-3 rounded-2xl border bg-card p-3 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full sm:w-auto">
              <ShiftSelector />
              <div className="flex items-center gap-2 bg-background border rounded-lg px-3 py-2">
                {slotsVisible ? <Eye className="w-4 h-4 text-slot-available" /> : <EyeOff className="w-4 h-4 text-muted-foreground" />}
                <span className="text-xs font-medium">{t('admin.slots')}</span>
                <Switch
                  checked={slotsVisible}
                  disabled={togglingSlots || !ready}
                  onCheckedChange={toggleSlots}
                  aria-label={t('admin.slotsAria')}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 w-full sm:flex sm:flex-wrap sm:w-auto">
              <Button size="sm" onClick={handleBulkApprove} loading={approving} disabled={pendingCount === 0} className="col-span-2 h-10 sm:h-9 gap-1.5">
                {!approving && <CheckCheck className="w-4 h-4" />}
                {approving ? t('admin.approving') : t('admin.approveAll', { count: pendingCount })}
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={resyncing}
                className="h-10 sm:h-9 gap-1.5"
                onClick={handleResync}
              >
                <RefreshCw className={`w-4 h-4 ${resyncing ? 'animate-spin' : ''}`} />
                {resyncing ? t('admin.resyncing') : (
                  <>
                    <span className="sm:hidden">{t('admin.resync')}</span>
                    <span className="hidden sm:inline">{t('admin.resyncShift', { shift: shiftLabel })}</span>
                  </>
                )}
              </Button>
              <Button variant="destructive" size="sm" onClick={() => setResetOpen(true)} className="h-10 sm:h-9 gap-1.5">
                <RotateCcw className="w-4 h-4" />
                {t('admin.reset')}
              </Button>
            </div>
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
            {stats.map((stat, i) => {
              const Icon = stat.icon;
              return (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <Card className="h-full shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                    <CardContent className="p-4 flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${stat.iconBg}`}>
                        <Icon className={`w-5 h-5 ${stat.tone}`} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">{stat.label}</p>
                        {ready ? (
                          <p className={`font-heading font-bold text-xl truncate ${stat.tone}`}>{stat.value}</p>
                        ) : (
                          <Skeleton className="h-6 w-12 mt-1" />
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>

          {/* Section content */}
          <AnimatePresence mode="wait">
            <motion.div
              key={section}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="space-y-4"
            >
              {section === 'requests' && (
                <Card className="shadow-sm">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <ClipboardList className="w-5 h-5 text-slot-pending" />
                      {t('admin.pendingTitle')}
                    </CardTitle>
                    <CardDescription>{t('admin.pendingDesc')}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <PendingRequests />
                  </CardContent>
                </Card>
              )}

              {section === 'schedule' && (
                <Card className="shadow-sm">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <CalendarCheck className="w-5 h-5 text-slot-available" />
                      {t('admin.scheduleTitle')}
                    </CardTitle>
                    <CardDescription>{t('admin.scheduleDesc')}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ScheduleView allowDelete />
                  </CardContent>
                </Card>
              )}

              {section === 'settings' && (
                <div className="grid gap-4 xl:grid-cols-2 items-start">
                  <Card className="shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg flex items-center gap-2">
                        <UsersRound className="w-5 h-5 text-primary-ink" />
                        {t('admin.capTitle')}
                      </CardTitle>
                      <CardDescription>
                        {t('admin.capDesc')}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {SHIFT_NAMES.map(shift => {
                        const label = t(`shift.${shift}`);
                        const value = maxPerSlot[shift];
                        const ShiftIcon = SHIFT_ICONS[shift] ?? Clock;
                        const busy = capacityBusy === shift;
                        const update = async (next: number) => {
                          const clamped = Math.min(10, Math.max(1, next));
                          if (clamped === value || capacityBusy) return;
                          setCapacityBusy(shift);
                          try {
                            await setMaxPerSlot(shift, clamped);
                            toast.success(t('admin.capSet', { shift: label, count: clamped }));
                          } catch {
                            toast.error(t('admin.capFail'));
                          } finally {
                            setCapacityBusy(null);
                          }
                        };
                        return (
                          <div key={shift} className="flex items-center justify-between gap-3 p-3 rounded-lg border bg-background transition-colors hover:border-primary/50">
                            <span className="text-sm font-medium flex items-center gap-2">
                              <ShiftIcon className="w-4 h-4 text-muted-foreground" />
                              {label}
                            </span>
                            <div className="flex items-center gap-2">
                              <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => update(value - 1)} disabled={value <= 1 || busy} aria-label={t('admin.capDec', { shift: label })}>
                                <Minus className="w-3.5 h-3.5" />
                              </Button>
                              <Input
                                type="number"
                                min={1}
                                max={10}
                                value={value}
                                onChange={e => update(parseInt(e.target.value, 10) || 1)}
                                disabled={busy}
                                aria-label={label}
                                className="w-16 h-8 text-center text-sm"
                              />
                              <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => update(value + 1)} disabled={value >= 10 || busy} aria-label={t('admin.capInc', { shift: label })}>
                                <Plus className="w-3.5 h-3.5" />
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </CardContent>
                  </Card>

                  <Card className="shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg flex items-center gap-2">
                        <FileSpreadsheet className="w-5 h-5 text-primary-ink" />
                        {t('admin.sheetTitle')}
                      </CardTitle>
                      <CardDescription>
                        {t('admin.sheetDesc')}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <div className="flex gap-2">
                          <Input
                            placeholder={t('admin.sheetPlaceholder')}
                            value={sheetInput}
                            onChange={e => { setSheetInput(e.target.value); if (sheetError) setSheetError(null); }}
                            onKeyDown={e => e.key === 'Enter' && saveSheet()}
                            aria-invalid={!!sheetError}
                            aria-describedby={sheetError ? 'sheet-error' : undefined}
                            className={`text-sm ${sheetError ? 'border-destructive focus-visible:ring-destructive' : ''}`}
                          />
                          <Button size="sm" className="h-10 gap-1.5" loading={savingSheet} onClick={saveSheet}>
                            {!savingSheet && <Save className="w-4 h-4" />}
                            {savingSheet ? t('common.saving') : t('common.save')}
                          </Button>
                        </div>
                        {sheetError && (
                          <p id="sheet-error" className="mt-1.5 text-xs text-destructive flex items-start gap-1">
                            <AlertCircle className="w-3.5 h-3.5 mt-px shrink-0" />
                            {sheetError}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-background p-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium">{t('admin.sheetLang')}</p>
                          <p className="text-xs text-muted-foreground">{t('admin.sheetLangDesc')}</p>
                        </div>
                        <div className="inline-flex rounded-lg border p-0.5 text-xs font-semibold" role="group" aria-label={t('admin.sheetLang')}>
                          {LANGS.map(code => (
                            <button
                              key={code}
                              type="button"
                              aria-pressed={sheetLanguage === code}
                              onClick={() => changeSheetLanguage(code)}
                              className={`rounded-md px-3 py-1.5 transition-colors ${sheetLanguage === code ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                            >
                              {t(`lang.${code}`)}
                            </button>
                          ))}
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={!spreadsheetId || regenerating}
                        className="gap-1.5"
                        onClick={handleRegenerate}
                      >
                        <RefreshCw className={`w-4 h-4 ${regenerating ? 'animate-spin' : ''}`} />
                        {regenerating ? t('admin.regenerating') : t('admin.regenerate')}
                      </Button>
                    </CardContent>
                  </Card>
                </div>
              )}

              {section === 'team' && (
                <>
                  <Card className="shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg flex items-center gap-2">
                        <ShieldCheck className="w-5 h-5 text-primary-ink" />
                        {t('admin.supTitle')}
                      </CardTitle>
                      <CardDescription>{t('admin.supDesc')}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <AdminManager />
                    </CardContent>
                  </Card>

                  <Card className="shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Users className="w-5 h-5 text-primary-ink" />
                        {t('admin.empTitle')}
                      </CardTitle>
                      <CardDescription>{t('admin.empDesc')}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <EmployeeManager />
                    </CardContent>
                  </Card>
                </>
              )}
            </motion.div>
          </AnimatePresence>

          <MadeBy className="lg:hidden pt-2" />
        </main>

        {/* Bottom navigation — phones and tablets */}
        <nav
          className="lg:hidden fixed inset-x-0 bottom-0 z-40 bg-header text-header-foreground border-t-4 border-primary pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-12px_rgba(0,0,0,0.4)]"
          aria-label={t('admin.navAria')}
        >
          <div className="grid grid-cols-4">
            {SECTIONS.map(s => {
              const Icon = s.icon;
              const active = s.id === section;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => selectSection(s.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex flex-col items-center justify-center gap-1 py-2 min-h-[56px] text-[11px] font-medium transition-colors active:scale-95 ${
                    active ? 'text-primary' : 'text-header-foreground/70 hover:text-header-foreground'
                  }`}
                >
                  <span className="relative flex items-center justify-center w-12 h-7 rounded-full">
                    {active && (
                      <motion.span
                        layoutId="bottom-nav-active"
                        className="absolute inset-0 rounded-full bg-primary/20"
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      />
                    )}
                    <Icon className="relative w-5 h-5" />
                    {s.id === 'requests' && pendingCount > 0 && (
                      <span className="absolute -top-1 right-0.5 min-w-[1.1rem] h-[1.1rem] px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center">
                        {pendingCount}
                      </span>
                    )}
                  </span>
                  <span className="max-w-full truncate px-1">{t(s.label)}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
