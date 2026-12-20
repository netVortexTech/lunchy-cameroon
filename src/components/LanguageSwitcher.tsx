import { useI18n } from '@/i18n/LanguageContext';
import { LANGS } from '@/i18n';
import { cn } from '@/lib/utils';

type Props = {
  /** "dark" for charcoal surfaces (headers, sidebar), "light" for cards and pages. */
  tone?: 'light' | 'dark';
  className?: string;
};

/** FR | EN toggle. The choice is remembered on the device. */
export function LanguageSwitcher({ tone = 'light', className }: Props) {
  const { lang, setLang, t } = useI18n();

  return (
    <div
      role="group"
      aria-label={t('lang.switch')}
      className={cn(
        'inline-flex shrink-0 items-center rounded-lg border p-0.5 text-xs font-semibold',
        tone === 'dark' ? 'border-header-foreground/30' : 'border-border bg-card',
        className,
      )}
    >
      {LANGS.map(code => {
        const active = code === lang;
        return (
          <button
            key={code}
            type="button"
            lang={code}
            onClick={() => setLang(code)}
            aria-pressed={active}
            title={t(`lang.${code}`)}
            className={cn(
              'min-w-[2.25rem] rounded-md px-2 py-1.5 uppercase transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
              active
                ? 'bg-primary text-primary-foreground'
                : tone === 'dark'
                  ? 'text-header-foreground/70 hover:text-header-foreground'
                  : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {code}
          </button>
        );
      })}
    </div>
  );
}
