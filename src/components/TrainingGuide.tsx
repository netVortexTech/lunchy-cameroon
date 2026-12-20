import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  ChevronLeft, ChevronRight, GraduationCap, Settings, Link as LinkIcon, Save, RefreshCw,
  CheckCircle2, LayoutDashboard, ClipboardList, Clock, UsersRound, FileSpreadsheet,
  CalendarCheck, Users, Sparkles, ArrowLeft,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useI18n } from '@/i18n/LanguageContext';

type Step = {
  icon: LucideIcon;
  en: { title: string; body: string };
  fr: { title: string; body: string };
};

type Guide = {
  id: string;
  icon: LucideIcon;
  priority?: 1 | 2 | 3;
  en: { title: string; subtitle: string };
  fr: { title: string; subtitle: string };
  steps: Step[];
};

const FIX_SHEETS: Guide = {
  id: 'fix-sheets',
  icon: RefreshCw,
  priority: 3,
  en: { title: 'How to Fix: Lunch Break Not Showing on Google Sheets', subtitle: 'The most common issue — solve it in 5 steps' },
  fr: { title: 'Comment corriger : pause absente de Google Sheets', subtitle: 'Le problème le plus fréquent — résolu en 5 étapes' },
  steps: [
    {
      icon: Settings,
      en: { title: 'Open Settings', body: 'In the Supervisor Dashboard, click Settings in the sidebar (under Requests and Schedule).' },
      fr: { title: 'Ouvrez Paramètres', body: 'Dans le tableau de bord superviseur, cliquez sur Paramètres dans le menu latéral (sous Demandes et Planning).' },
    },
    {
      icon: LinkIcon,
      en: { title: 'Check the Google Sheet link', body: 'Under "Google Sheets Sync", confirm the correct spreadsheet link is pasted in the field. If it is wrong or empty, paste the correct link.' },
      fr: { title: 'Vérifiez le lien de la feuille Google', body: 'Sous « Synchronisation Google Sheets », vérifiez que le bon lien est collé dans le champ. S’il est faux ou vide, collez le bon lien.' },
    },
    {
      icon: Save,
      en: { title: 'Click Save', body: 'Press the Save button on the right of the link field to store it.' },
      fr: { title: 'Cliquez sur Enregistrer', body: 'Appuyez sur le bouton Enregistrer à droite du champ pour conserver le lien.' },
    },
    {
      icon: RefreshCw,
      en: { title: 'Re-sync the shift', body: 'At the top right, click "Re-sync {Shift}" (e.g. Re-sync Night Shift). This pushes all approved lunch breaks for that shift to the sheet again.' },
      fr: { title: 'Resynchronisez l’équipe', body: 'En haut à droite, cliquez sur « Resynchroniser {Équipe} » (par ex. Resynchroniser Équipe de nuit). Toutes les pauses approuvées de cette équipe sont renvoyées vers la feuille.' },
    },
    {
      icon: CheckCircle2,
      en: { title: 'Confirm on the sheet', body: 'Use "Copy Link" in the header to open the sheet and confirm the names appear under the correct shift and date. Night Shift is saved on the next day\'s tab.' },
      fr: { title: 'Vérifiez sur la feuille', body: 'Utilisez « Copier le lien » dans l’en-tête pour ouvrir la feuille et vérifier que les noms apparaissent sous la bonne équipe et la bonne date. L’équipe de nuit est enregistrée dans l’onglet du lendemain.' },
    },
  ],
};

const GUIDES: Guide[] = [
  {
    id: 'quick-start',
    icon: Sparkles,
    priority: 3,
    en: { title: 'Supervisor Quick Start', subtitle: 'Start here — what this dashboard does' },
    fr: { title: 'Démarrage rapide du superviseur', subtitle: 'Commencez ici — à quoi sert ce tableau de bord' },
    steps: [
      {
        icon: Sparkles,
        en: { title: 'Welcome to the Supervisor Dashboard', body: 'Here you can manage staff requests, switch between shifts, monitor today\'s bookings, control slot capacity, and keep Google Sheets synchronized.' },
        fr: { title: 'Bienvenue sur le tableau de bord superviseur', body: 'Ici, vous gérez les demandes du personnel, changez d’équipe, suivez les réservations du jour, contrôlez la capacité des créneaux et gardez Google Sheets synchronisé.' },
      },
      {
        icon: LayoutDashboard,
        en: { title: 'The daily routine', body: 'Every day you will: read the numbers at the top, approve requests, confirm the right shift is selected, then check Google Sheets is up to date.' },
        fr: { title: 'La routine quotidienne', body: 'Chaque jour : lisez les chiffres en haut, approuvez les demandes, vérifiez que la bonne équipe est sélectionnée, puis contrôlez que Google Sheets est à jour.' },
      },
    ],
  },
  {
    id: 'dashboard-numbers',
    icon: LayoutDashboard,
    priority: 3,
    en: { title: 'Understanding Your Dashboard', subtitle: 'What the four numbers mean' },
    fr: { title: 'Comprendre votre tableau de bord', subtitle: 'Ce que signifient les quatre chiffres' },
    steps: [
      {
        icon: LayoutDashboard,
        en: { title: 'The four cards', body: 'Pending = requests waiting for your action. Approved = requests you already approved. Total Today = all requests for the day. Active Shift = the shift you are currently managing.' },
        fr: { title: 'Les quatre cartes', body: 'En attente = demandes qui attendent votre décision. Approuvées = demandes déjà approuvées. Total du jour = toutes les demandes de la journée. Équipe active = l’équipe que vous gérez en ce moment.' },
      },
      {
        icon: Clock,
        en: { title: 'They follow the shift', body: 'These numbers always describe the selected shift and its date — switch shift and they update.' },
        fr: { title: 'Ils suivent l’équipe', body: 'Ces chiffres décrivent toujours l’équipe sélectionnée et sa date — changez d’équipe et ils se mettent à jour.' },
      },
    ],
  },
  {
    id: 'approve',
    icon: ClipboardList,
    priority: 3,
    en: { title: 'How to Approve Staff Requests', subtitle: 'The most important daily task' },
    fr: { title: 'Comment approuver les demandes du personnel', subtitle: 'La tâche quotidienne la plus importante' },
    steps: [
      {
        icon: ClipboardList,
        en: { title: 'Open Requests', body: 'Click Requests in the sidebar. The badge next to it shows how many are still pending.' },
        fr: { title: 'Ouvrez Demandes', body: 'Cliquez sur Demandes dans le menu latéral. Le badge à côté indique combien sont encore en attente.' },
      },
      {
        icon: CheckCircle2,
        en: { title: 'Approve or reject each request', body: 'Review the name and the time slot, then Approve if the slot suits operations, or Reject if it does not. A rejected employee can pick another slot.' },
        fr: { title: 'Approuvez ou refusez chaque demande', body: 'Vérifiez le nom et le créneau, puis approuvez si le créneau convient à l’activité, ou refusez sinon. Un employé refusé peut choisir un autre créneau.' },
      },
      {
        icon: CheckCircle2,
        en: { title: 'Use Approve All when appropriate', body: 'The "Approve All (n)" button approves every pending request for the selected shift at once. Use it only after a quick review.' },
        fr: { title: 'Utilisez Tout approuver à bon escient', body: 'Le bouton « Tout approuver (n) » approuve d’un coup toutes les demandes en attente de l’équipe sélectionnée. Utilisez-le après une vérification rapide.' },
      },
      {
        icon: FileSpreadsheet,
        en: { title: 'What happens after approval', body: 'Approved breaks move to Schedule and are pushed to Google Sheets automatically under the correct shift and date.' },
        fr: { title: 'Ce qui se passe après l’approbation', body: 'Les pauses approuvées passent dans Planning et sont envoyées automatiquement vers Google Sheets, sous la bonne équipe et la bonne date.' },
      },
    ],
  },
  {
    id: 'shifts',
    icon: Clock,
    priority: 3,
    en: { title: 'How to Switch Shifts', subtitle: 'Night → Morning → Afternoon' },
    fr: { title: 'Comment changer d’équipe', subtitle: 'Nuit → Matin → Après-midi' },
    steps: [
      {
        icon: Clock,
        en: { title: 'Pick the shift you are managing', body: 'Use the Night Shift / Morning Shift / Afternoon Shift buttons at the top left.' },
        fr: { title: 'Choisissez l’équipe que vous gérez', body: 'Utilisez les boutons Équipe de nuit / Équipe du matin / Équipe de l’après-midi en haut à gauche.' },
      },
      {
        icon: CalendarCheck,
        en: { title: 'The selected shift controls everything', body: 'Requests, Schedule, stats, Approve All and Re-sync all apply only to the selected shift. Night Shift is recorded on the following day\'s sheet.' },
        fr: { title: 'L’équipe sélectionnée contrôle tout', body: 'Demandes, Planning, statistiques, Tout approuver et Resynchroniser ne concernent que l’équipe sélectionnée. L’équipe de nuit est enregistrée sur la feuille du lendemain.' },
      },
    ],
  },
  FIX_SHEETS,
  {
    id: 'resync',
    icon: RefreshCw,
    priority: 2,
    en: { title: 'How to Re-sync Google Sheets', subtitle: 'When data looks missing or outdated' },
    fr: { title: 'Comment resynchroniser Google Sheets', subtitle: 'Quand des données semblent manquantes ou anciennes' },
    steps: [
      {
        icon: RefreshCw,
        en: { title: 'Select the shift, then Re-sync', body: 'Choose the shift at the top, then click "Re-sync {Shift}". It re-sends every approved break for that shift to the sheet.' },
        fr: { title: 'Sélectionnez l’équipe, puis resynchronisez', body: 'Choisissez l’équipe en haut, puis cliquez sur « Resynchroniser {Équipe} ». Toutes les pauses approuvées de cette équipe sont renvoyées vers la feuille.' },
      },
      {
        icon: CheckCircle2,
        en: { title: 'Safe to press anytime', body: 'Re-syncing never creates duplicates — it rewrites the shift block. Use it whenever the sheet looks incomplete or outdated.' },
        fr: { title: 'Sans risque, à tout moment', body: 'La resynchronisation ne crée jamais de doublons — elle réécrit le bloc de l’équipe. Utilisez-la dès que la feuille semble incomplète ou ancienne.' },
      },
    ],
  },
  {
    id: 'capacity',
    icon: UsersRound,
    priority: 2,
    en: { title: 'How to Change Slot Capacity', subtitle: 'People allowed per 30-minute slot' },
    fr: { title: 'Comment modifier la capacité des créneaux', subtitle: 'Personnes autorisées par créneau de 30 minutes' },
    steps: [
      {
        icon: Settings,
        en: { title: 'Go to Settings → Slot Capacity', body: 'Open Settings in the sidebar and find the Slot Capacity card listing Night, Morning and Afternoon.' },
        fr: { title: 'Allez dans Paramètres → Capacité des créneaux', body: 'Ouvrez Paramètres dans le menu latéral et repérez la carte Capacité des créneaux avec Nuit, Matin et Après-midi.' },
      },
      {
        icon: UsersRound,
        en: { title: 'Use + / − to set the number', body: 'The number is the maximum people allowed in one 30-minute slot for that shift (1–10).' },
        fr: { title: 'Utilisez + / − pour régler le nombre', body: 'Le nombre est le maximum de personnes autorisées dans un créneau de 30 minutes pour cette équipe (1–10).' },
      },
      {
        icon: CheckCircle2,
        en: { title: 'Important', body: 'Changing capacity affects new bookings only. Existing approved bookings stay, even if a slot is now over the new limit.' },
        fr: { title: 'Important', body: 'Le changement de capacité ne concerne que les nouvelles réservations. Les réservations déjà approuvées restent, même si un créneau dépasse la nouvelle limite.' },
      },
    ],
  },
  {
    id: 'connect-sheets',
    icon: FileSpreadsheet,
    priority: 1,
    en: { title: 'How to Connect Google Sheets', subtitle: 'One-time setup' },
    fr: { title: 'Comment connecter Google Sheets', subtitle: 'Configuration unique' },
    steps: [
      {
        icon: LinkIcon,
        en: { title: 'Paste the sheet link', body: 'In Settings → Google Sheets Sync, paste the Google Sheet link (or its ID) into the field.' },
        fr: { title: 'Collez le lien de la feuille', body: 'Dans Paramètres → Synchronisation Google Sheets, collez le lien de la feuille Google (ou son identifiant) dans le champ.' },
      },
      {
        icon: Save,
        en: { title: 'Click Save', body: 'Press Save to store it. All future syncs use this sheet.' },
        fr: { title: 'Cliquez sur Enregistrer', body: 'Appuyez sur Enregistrer. Toutes les synchronisations futures utiliseront cette feuille.' },
      },
      {
        icon: Users,
        en: { title: 'Share the sheet', body: 'The sheet must be shared with the service account with edit access, otherwise syncing fails.' },
        fr: { title: 'Partagez la feuille', body: 'La feuille doit être partagée avec le compte de service en tant qu’éditeur, sinon la synchronisation échoue.' },
      },
      {
        icon: RefreshCw,
        en: { title: 'Regenerate Sheet if needed', body: 'Use "Regenerate Sheet" to rebuild the tabs, headings and colours when the layout looks broken or after changing the sheet language.' },
        fr: { title: 'Régénérez la feuille si nécessaire', body: 'Utilisez « Régénérer la feuille » pour reconstruire les onglets, les titres et les couleurs lorsque la mise en page semble cassée ou après avoir changé la langue de la feuille.' },
      },
    ],
  },
  {
    id: 'schedule',
    icon: CalendarCheck,
    en: { title: 'How to Check the Schedule', subtitle: 'Optional guide' },
    fr: { title: 'Comment consulter le planning', subtitle: 'Guide facultatif' },
    steps: [
      {
        icon: CalendarCheck,
        en: { title: 'Open Schedule', body: 'Schedule (in the sidebar) shows today\'s confirmed lunch breaks for the selected shift, grouped by time slot.' },
        fr: { title: 'Ouvrez Planning', body: 'Planning (dans le menu latéral) affiche les pauses déjeuner confirmées du jour pour l’équipe sélectionnée, regroupées par créneau.' },
      },
      {
        icon: Users,
        en: { title: 'Free a slot when needed', body: 'As a supervisor you can remove a person from a slot. The slot becomes free again and the employee can choose another time.' },
        fr: { title: 'Libérez un créneau si besoin', body: 'En tant que superviseur, vous pouvez retirer une personne d’un créneau. Le créneau redevient libre et l’employé peut choisir un autre horaire.' },
      },
    ],
  },
  {
    id: 'team',
    icon: Users,
    en: { title: 'How to Manage the Team', subtitle: 'Optional guide' },
    fr: { title: 'Comment gérer l’équipe', subtitle: 'Guide facultatif' },
    steps: [
      {
        icon: Users,
        en: { title: 'Supervisors', body: 'In Team (in the sidebar) you can approve or revoke supervisor access, and see who is online or offline.' },
        fr: { title: 'Superviseurs', body: 'Dans Équipe (menu latéral), vous pouvez approuver ou révoquer l’accès superviseur et voir qui est en ligne ou hors ligne.' },
      },
      {
        icon: Users,
        en: { title: 'Employees', body: 'Add or remove employees from the roster. Only people on the roster appear in the employee booking page.' },
        fr: { title: 'Employés', body: 'Ajoutez ou retirez des employés de la liste. Seules les personnes de la liste apparaissent sur la page de réservation.' },
      },
    ],
  },
  {
    id: 'copy-link',
    icon: LinkIcon,
    en: { title: 'How to Share the Sheet Link', subtitle: 'Optional guide' },
    fr: { title: 'Comment partager le lien de la feuille', subtitle: 'Guide facultatif' },
    steps: [
      {
        icon: LinkIcon,
        en: { title: 'Copy Link', body: 'The "Copy Link" button in the header copies the link of the Google Sheet saved in Settings, so you can open or share it quickly.' },
        fr: { title: 'Copier le lien', body: 'Le bouton « Copier le lien » dans l’en-tête copie le lien de la feuille Google enregistrée dans Paramètres, pour l’ouvrir ou le partager rapidement.' },
      },
    ],
  },
];

function StepViewer({
  guide,
  onDone,
  onBack,
  footer,
}: {
  guide: Guide;
  onDone: () => void;
  onBack?: () => void;
  footer?: React.ReactNode;
}) {
  const { t, lang } = useI18n();
  const [step, setStep] = useState(0);
  useEffect(() => { setStep(0); }, [guide.id]);

  const s = guide.steps[step];
  const other = lang === 'fr' ? 'en' : 'fr';
  const Icon = s.icon;

  return (
    <div className="space-y-4">
      <div>
        {onBack && (
          <button type="button" onClick={onBack} className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 mb-2">
            <ArrowLeft className="w-3.5 h-3.5" />{t('tour.allGuides')}
          </button>
        )}
        <h2 className="font-heading text-lg font-bold leading-snug">{guide[lang].title}</h2>
        <p className="text-sm text-muted-foreground" lang={other}>{guide[other].title}</p>
      </div>

      <div className="flex items-center gap-1.5">
        {guide.steps.map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setStep(i)}
            className={`h-1.5 flex-1 rounded-full transition-colors ${i <= step ? 'bg-primary' : 'bg-muted'}`}
            aria-label={t('tour.stepAria', { n: i + 1 })}
          />
        ))}
      </div>

      <div className="rounded-xl border bg-card p-4 space-y-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary-ink flex items-center justify-center shrink-0">
            <Icon className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">{t('tour.stepOf', { n: step + 1, total: guide.steps.length })}</p>
            <p className="font-semibold text-foreground">{s[lang].title}</p>
          </div>
        </div>
        <p className="text-sm text-foreground/90">{s[lang].body}</p>
        <p className="text-sm text-muted-foreground border-t pt-3" lang={other}>
          <span className="font-medium text-foreground/80">{s[other].title}{other === 'fr' ? ' : ' : ': '}</span>{s[other].body}
        </p>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">{footer}</div>
        <div className="flex items-center gap-2 shrink-0">
          <Button variant="outline" size="sm" disabled={step === 0} onClick={() => setStep(v => v - 1)}>
            <ChevronLeft className="w-4 h-4 mr-1" />{t('common.back')}
          </Button>
          {step < guide.steps.length - 1 ? (
            <Button size="sm" onClick={() => setStep(v => v + 1)}>
              {t('common.next')}<ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          ) : (
            <Button size="sm" onClick={onDone}>
              <GraduationCap className="w-4 h-4 mr-1" />{t('common.done')}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}


/** Start Tour: menu of all guides. */
export function TourDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { t, lang } = useI18n();
  const [activeId, setActiveId] = useState<string | null>(null);
  useEffect(() => { if (open) setActiveId(null); }, [open]);

  const active = GUIDES.find(g => g.id === activeId) || null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto" aria-describedby={undefined}>
        <DialogTitle className="sr-only">{t('tour.title')}</DialogTitle>
        {active ? (
          <StepViewer guide={active} onDone={() => onOpenChange(false)} onBack={() => setActiveId(null)} />
        ) : (
          <div className="space-y-4">
            <div>
              <h2 className="font-heading text-lg font-bold leading-snug">{t('tour.title')}</h2>
              <p className="text-sm text-muted-foreground">{t('tour.subtitle')}</p>
            </div>
            <div className="space-y-2">
              {GUIDES.map(g => {
                const Icon = g.icon;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setActiveId(g.id)}
                    className="w-full text-left flex items-center gap-3 rounded-xl border bg-card p-3 hover:bg-muted/60 transition-colors"
                  >
                    <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary-ink flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold leading-snug">{g[lang].title}</p>
                      <p className="text-xs text-muted-foreground truncate">{g[lang].subtitle}</p>
                    </div>
                    {g.priority === 3 && (
                      <span className="text-[10px] font-bold text-primary-ink bg-primary/10 px-1.5 py-0.5 rounded-full shrink-0">
                        {t('tour.key')}
                      </span>
                    )}
                    <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function useTrainingGuide() {
  const [tourOpen, setTourOpen] = useState(false);
  return { tourOpen, setTourOpen, start: () => setTourOpen(true) };
}
