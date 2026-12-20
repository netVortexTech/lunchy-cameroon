import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { LockKeyhole } from 'lucide-react';
import { toast } from 'sonner';
import { useI18n } from '@/i18n/LanguageContext';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';

export function FirstLoginPasswordDialog() {
  const { changeInitialPassword, signOut } = useAuth();
  const { t } = useI18n();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const result = await changeInitialPassword(password, confirmation);
      if (result.error) setError(t(result.error));
      else toast.success(t('pw.saved'));
    } catch {
      setError(t('pw.saveFailed'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Dialog open>
        <DialogContent className="w-[calc(100%-2rem)] max-w-sm rounded-lg [&>button]:hidden" onEscapeKeyDown={event => event.preventDefault()} onPointerDownOutside={event => event.preventDefault()} onInteractOutside={event => event.preventDefault()}>
          <DialogHeader>
            <div className="flex items-start justify-between gap-3">
              <LockKeyhole className="h-7 w-7 text-primary-ink mb-2" />
              <LanguageSwitcher />
            </div>
            <DialogTitle>{t('pw.title')}</DialogTitle>
            <DialogDescription>{t('pw.body')}</DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="new-password">{t('pw.new')}</Label>
              <Input id="new-password" type="password" autoComplete="new-password" minLength={6} required value={password} onChange={event => setPassword(event.target.value)} disabled={saving} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-password">{t('pw.confirm')}</Label>
              <Input id="confirm-password" type="password" autoComplete="new-password" minLength={6} required value={confirmation} onChange={event => setConfirmation(event.target.value)} disabled={saving} />
            </div>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full" disabled={saving}>{saving ? t('common.saving') : t('pw.save')}</Button>
            <Button type="button" variant="ghost" className="w-full" disabled={saving} onClick={() => void signOut()}>{t('common.signOut')}</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
