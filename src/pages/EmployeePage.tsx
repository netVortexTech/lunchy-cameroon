import { useState, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import { SlotGrid } from '@/components/SlotGrid';
import { ScheduleView } from '@/components/ScheduleView';
import { WelcomeParticles } from '@/components/WelcomeParticles';
import { MadeBy } from '@/components/MadeBy';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import { CalendarCheck, Send, Shield, EyeOff, Search, UserRound, Check, Clock, ListChecks, CalendarDays, Hourglass, CircleCheck, Info } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useI18n } from '@/i18n/LanguageContext';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { BRAND } from '@/config';
import { APP_TIMEZONE } from '@/config';
import { bookingErrorKey } from '@/lib/errors';

export default function EmployeePage() {
  const { employees, activeShift, shiftDate, addRequest, requests, slotsVisible, ready } = useApp();
  const { t, locale } = useI18n();
  const shiftLabel = t(`shift.${activeShift}`);

  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [selectedSlot, setSelectedSlot] = useState('');
  const [search, setSearch] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [justSubmitted, setJustSubmitted] = useState(false);

  useEffect(() => {
    document.title = `${t('emp.docTitle')} · ${t('app.name')}`;
  }, [t]);

  // The slot grid is cleared when the supervisor switches shift or closes booking.
  useEffect(() => { setSelectedSlot(''); }, [activeShift, slotsVisible]);

  const todayLabel = new Date().toLocaleDateString(locale, { weekday: 'long', month: 'short', day: 'numeric', timeZone: APP_TIMEZONE });

  // Filter employees based on search input
  const filteredEmployees = employees.filter(name =>
    name.toLowerCase().includes(search.trim().toLowerCase())
  );

  const existingRequest = selectedEmployee
    ? requests.find(
        r =>
          r.employeeName === selectedEmployee &&
          r.shift === activeShift &&
          r.date === shiftDate &&
          r.status !== 'rejected'
      )
    : undefined;
  const hasExisting = !!existingRequest;
  const exactMatch = filteredEmployees.find(n => n.toLowerCase() === search.trim().toLowerCase());

  const steps = [
    { n: 1, label: t('emp.step1'), done: !!selectedEmployee },
    { n: 2, label: t('emp.step2'), done: !!selectedSlot || hasExisting },
    { n: 3, label: t('emp.step3'), done: justSubmitted || hasExisting },
  ];

  const pickEmployee = (name: string) => {
    setSelectedEmployee(name);
    setSearch(name);
    setJustSubmitted(false);
  };

  const handleSubmit = async () => {
    if (submitting) return;
    if (!selectedEmployee || !selectedSlot) {
      toast.error(t('emp.toastSelect'));
      return;
    }

    if (hasExisting) {
      toast.error(t('emp.toastExisting'));
      return;
    }

    setSubmitting(true);
    try {
      await addRequest(selectedEmployee, selectedSlot);
      toast.success(t('emp.toastSent'));
      setJustSubmitted(true);
      setSelectedSlot('');
    } catch (err) {
      toast.error(t(bookingErrorKey(err instanceof Error ? err.message : '')));
      setSelectedSlot('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={`min-h-screen bg-background flex flex-col ${selectedSlot ? 'pb-24 sm:pb-0' : ''}`}>
      <WelcomeParticles area="site" />

      {/* Header */}
      <header className="bg-header text-header-foreground border-b-4 border-primary">
        <div className="max-w-5xl mx-auto px-4 py-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <motion.img
              src={BRAND.logo}
              alt={BRAND.name}
              className="w-10 h-10 sm:w-12 sm:h-12 shrink-0"
              initial={{ rotate: -8, scale: 0.9 }}
              animate={{ rotate: 0, scale: 1 }}
              whileHover={{ rotate: -6, scale: 1.06 }}
              transition={{ type: 'spring', stiffness: 260, damping: 14 }}
            />
            <div className="min-w-0">
              <h1 className="font-heading text-base sm:text-2xl font-bold leading-tight line-clamp-2">{t('app.name')}</h1>
              <p className="text-header-foreground/70 text-xs sm:text-sm flex items-center gap-1.5">
                <CalendarDays className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{todayLabel} • {shiftLabel}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
          <LanguageSwitcher tone="dark" />
          <Link
            to="/admin"
            aria-label={t('app.supervisor')}
            className="group shrink-0 flex items-center gap-2 text-sm font-medium border border-header-foreground/30 rounded-lg px-3 py-2 transition-all hover:border-primary hover:bg-primary hover:text-primary-foreground"
          >
            <Shield className="w-4 h-4 transition-transform group-hover:scale-110" />
            <span className="hidden sm:inline">{t('app.supervisor')}</span>
          </Link>
          </div>
        </div>
      </header>

      <div className="max-w-5xl w-full mx-auto px-4 py-6 flex-1">
        {/* Active shift + booking status */}
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium bg-primary text-primary-foreground shadow-md">
            <CalendarCheck className="w-4 h-4" />
            {shiftLabel}
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium border bg-card">
            <span className="relative flex h-2.5 w-2.5">
              {ready && slotsVisible && <span className="absolute inline-flex h-full w-full rounded-full bg-primary opacity-75 animate-ping" />}
              <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${ready && slotsVisible ? 'bg-primary' : 'bg-muted-foreground/40'}`} />
            </span>
            {!ready ? t('emp.checking') : slotsVisible ? t('emp.open') : t('emp.closed')}
          </div>
          <button
            type="button"
            onClick={() => document.getElementById('todays-schedule')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border bg-card transition-colors hover:border-primary active:scale-95"
          >
            <ListChecks className="w-3.5 h-3.5" />
            {t('emp.todaysSchedule')}
          </button>
        </div>

        <div className="grid lg:grid-cols-3 gap-6 items-start">
          {/* LEFT SIDE */}
          <div className="lg:col-span-2 space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-card rounded-2xl border p-5 sm:p-6 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <h2 className="font-heading font-semibold text-lg flex items-center gap-2">
                  <CalendarCheck className="w-5 h-5 text-primary-ink" />
                  {t('emp.bookTitle')}
                </h2>

                {/* Steps */}
                <ol className="flex items-center gap-2 text-xs" aria-label={t('emp.steps')}>
                  {steps.map((s, i) => (
                    <li key={s.n} className="flex items-center gap-2">
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center font-bold transition-colors ${
                          s.done ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        {s.done ? <Check className="w-3.5 h-3.5" /> : s.n}
                      </span>
                      <span className={`hidden sm:inline ${s.done ? 'font-medium text-foreground' : 'text-muted-foreground'}`}>{s.label}</span>
                      {i < steps.length - 1 && <span className="w-4 sm:w-6 h-px bg-border" />}
                    </li>
                  ))}
                </ol>
              </div>

              {/* NAME INPUT (AUTOCOMPLETE) */}
              <div className="mb-5">
                <label htmlFor="employee-search" className="block text-sm font-medium text-muted-foreground mb-2">
                  {t('emp.yourName')}
                </label>

                <div className="relative w-full sm:max-w-xs">
                  <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="employee-search"
                    placeholder={ready ? t('emp.typeName') : t('emp.loadingNames')}
                    value={search}
                    autoComplete="off"
                    className={`pl-9 ${search && !selectedEmployee && filteredEmployees.length === 0 ? 'border-destructive focus-visible:ring-destructive' : ''}`}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setSelectedEmployee('');
                      setJustSubmitted(false);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !selectedEmployee) {
                        const only = filteredEmployees.length === 1 ? filteredEmployees[0] : exactMatch;
                        if (only) pickEmployee(only);
                      }
                    }}
                    disabled={!ready}
                    aria-invalid={!!search && !selectedEmployee && filteredEmployees.length === 0}
                    aria-describedby="employee-search-hint"
                  />

                  {search && !selectedEmployee && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="absolute z-50 w-full mt-1 bg-card border rounded-lg shadow-lg max-h-56 overflow-y-auto py-1"
                    >
                      {filteredEmployees.length > 0 ? (
                        filteredEmployees.map(name => (
                          <button
                            type="button"
                            key={name}
                            onClick={() => pickEmployee(name)}
                            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-left hover:bg-accent focus:bg-accent focus:outline-none transition-colors"
                          >
                            <UserRound className="w-4 h-4 text-muted-foreground" />
                            {name}
                          </button>
                        ))
                      ) : (
                        <div className="px-3 py-2 text-sm text-muted-foreground">
                          {t('emp.noMatch', { query: search.trim() })}
                        </div>
                      )}
                    </motion.div>
                  )}
                </div>

                {!selectedEmployee && (
                  <p id="employee-search-hint" className="mt-2 text-xs text-muted-foreground flex items-center gap-1">
                    <Info className="w-3.5 h-3.5" />
                    {t('emp.nameHint')}
                  </p>
                )}

                {/* Selected indicator */}
                {selectedEmployee && (
                  <motion.p
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="inline-flex items-center gap-1.5 mt-3 px-2.5 py-1 rounded-full bg-slot-available-bg text-xs"
                  >
                    <Check className="w-3.5 h-3.5 text-slot-available" />
                    <span className="text-muted-foreground">{t('emp.selected')}</span>
                    <span className="font-medium text-foreground">{selectedEmployee}</span>
                  </motion.p>
                )}
              </div>

              {/* Existing request status */}
              {existingRequest && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  role="status"
                  className={`mb-4 p-3 rounded-lg border text-sm flex items-start gap-2.5 ${
                    existingRequest.status === 'approved'
                      ? 'bg-slot-available-bg border-slot-available/30'
                      : 'bg-slot-pending-bg border-slot-pending/20'
                  }`}
                >
                  {existingRequest.status === 'approved' ? (
                    <CircleCheck className="w-5 h-5 text-slot-available shrink-0" />
                  ) : (
                    <Hourglass className="w-5 h-5 text-slot-pending shrink-0" />
                  )}
                  <div>
                    <p className="font-medium text-foreground">
                      {existingRequest.status === 'approved' ? t('emp.confirmed') : justSubmitted ? t('emp.requestSent') : t('emp.waiting')}
                    </p>
                    <p className="text-muted-foreground">
                      {existingRequest.lunchTime} • {existingRequest.status === 'approved' ? t('emp.approvedBy') : t('emp.willAppear')} {t('emp.oneSlot')}
                    </p>
                  </div>
                </motion.div>
              )}

              {/* SLOT GRID */}
              {!ready ? (
                <div className="mb-5 grid grid-cols-2 sm:grid-cols-3 gap-3" aria-busy="true" aria-label={t('emp.loadingSlots')}>
                  {[0, 1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-[74px] rounded-xl" />)}
                </div>
              ) : slotsVisible ? (
                <div className="mb-5">
                  <label className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground mb-3">
                    <Clock className="w-4 h-4" />
                    {t('emp.availableSlots')}
                  </label>
                  {!selectedEmployee && (
                    <p className="-mt-1.5 mb-3 text-xs text-muted-foreground">{t('emp.selectNameFirst')}</p>
                  )}

                  <SlotGrid
                    selected={selectedSlot}
                    onSelect={(range) => setSelectedSlot(range)}
                    disabled={!selectedEmployee || !!hasExisting}
                  />
                </div>
              ) : (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="mb-5 flex flex-col items-center justify-center py-10 px-4 rounded-xl border-2 border-dashed border-muted-foreground/20 bg-muted/30"
                >
                  <EyeOff className="w-8 h-8 text-muted-foreground/50 mb-3" />
                  <p className="font-heading font-semibold text-foreground mb-1">
                    {t('emp.notAvailableTitle')}
                  </p>
                  <p className="text-sm text-muted-foreground text-center">
                    {t('emp.notAvailableBody')}
                  </p>
                </motion.div>
              )}

              {/* SUBMIT */}
              {selectedSlot && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="hidden sm:flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-primary/10 border border-primary/40"
                >
                  <div>
                    <p className="text-sm text-muted-foreground">{t('emp.selectedSlot')}</p>
                    <p className="font-heading font-semibold text-foreground">
                      {selectedSlot}
                    </p>
                  </div>

                  <Button onClick={handleSubmit} loading={submitting} className="gap-2 shadow-md hover:-translate-y-0.5">
                    {!submitting && <Send className="w-4 h-4" />}
                    {submitting ? t('emp.sending') : t('emp.submitRequest')}
                  </Button>
                </motion.div>
              )}
            </motion.div>
          </div>

          {/* RIGHT SIDE */}
          <div id="todays-schedule" className="scroll-mt-4 lg:sticky lg:top-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-card rounded-2xl border p-5 shadow-sm"
            >
              <h2 className="font-heading font-semibold text-lg mb-4 flex items-center gap-2">
                <ListChecks className="w-5 h-5 text-primary-ink" />
                {t('emp.todaysSchedule')}
              </h2>

              <ScheduleView />
            </motion.div>
          </div>
        </div>
      </div>

      {/* Submit bar — phones */}
      <AnimatePresence>
        {selectedSlot && (
          <motion.div
            initial={{ y: 120 }}
            animate={{ y: 0 }}
            exit={{ y: 120 }}
            transition={{ type: 'spring', stiffness: 400, damping: 36 }}
            className="sm:hidden fixed inset-x-0 bottom-0 z-40 border-t-4 border-primary bg-header text-header-foreground px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] flex items-center justify-between gap-3 shadow-[0_-8px_24px_-12px_rgba(0,0,0,0.4)]"
          >
            <div className="min-w-0">
              <p className="text-[11px] text-header-foreground/70">{t('emp.selectedSlot')}</p>
              <p className="font-heading font-semibold truncate">{selectedSlot}</p>
            </div>
            <Button onClick={handleSubmit} loading={submitting} className="h-11 px-5 gap-2 shrink-0">
              {!submitting && <Send className="w-4 h-4" />}
              {submitting ? t('emp.sending') : t('emp.submit')}
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="border-t bg-card/60">
        <div className="max-w-5xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <div className="flex flex-col gap-1.5">
            <span className="flex items-center gap-2">
              <img src={BRAND.logo} alt="" className="w-5 h-5" />
              {BRAND.name} • {t('app.name')}
            </span>
            <MadeBy />
          </div>
          <span>{t('emp.needHelp')}</span>
        </div>
      </footer>
    </div>
  );
}
