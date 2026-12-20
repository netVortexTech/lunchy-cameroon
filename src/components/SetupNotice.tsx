import { BRAND } from '@/config';
import { useI18n } from '@/i18n/LanguageContext';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';

/** Shown instead of a blank page when the build has no Supabase project configured. */
export function SetupNotice() {
  const { t } = useI18n();
  return (
    <div className="relative min-h-screen bg-background flex items-center justify-center px-4">
      <LanguageSwitcher className="absolute top-4 right-4" />
      <div className="max-w-md w-full bg-card border rounded-2xl p-6 shadow-sm">
        <img src={BRAND.logo} alt={BRAND.name} className="w-16 h-16 mb-4" />
        <h1 className="font-heading text-xl font-bold mb-2">{t('setup.title')}</h1>
        <p className="text-sm text-muted-foreground mb-4">{t('setup.body')}</p>
        <pre className="text-xs bg-muted rounded-lg p-3 overflow-x-auto">
{`VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<anon / publishable key>`}
        </pre>
      </div>
    </div>
  );
}
