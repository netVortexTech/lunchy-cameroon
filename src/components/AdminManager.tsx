import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { toast } from 'sonner';
import { ShieldCheck, ShieldX, Trash2, Download, Hourglass, RefreshCw, AlertCircle, UserRound } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { downloadXlsx } from '@/lib/excel';
import { useI18n } from '@/i18n/LanguageContext';

interface UserWithRole {
  id: string;
  email: string;
  created_at: string;
  isAdmin: boolean;
  /** Owner account: cannot be revoked or deleted from the app. */
  isProtected: boolean;
}

type Confirm = { kind: 'revoke' | 'delete'; user: UserWithRole } | null;

export function AdminManager() {
  const { user, onlineIds } = useAuth();
  const { t, locale } = useI18n();
  const [users, setUsers] = useState<UserWithRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [acting, setActing] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<Confirm>(null);

  const fetchUsers = useCallback(async () => {
    const { data: allUsers, error } = await supabase.rpc('get_all_users');
    if (error) {
      setLoadError(true);
      setLoading(false);
      return;
    }

    setUsers(
      (allUsers || [])
        .map(u => ({
          id: u.id,
          email: u.email,
          created_at: u.created_at,
          isAdmin: u.is_admin,
          isProtected: u.is_protected,
        }))
        // Accounts waiting for approval first, then alphabetical.
        .sort((a, b) => Number(a.isAdmin) - Number(b.isAdmin) || a.email.localeCompare(b.email))
    );
    setLoadError(false);
    setLoading(false);
  }, []);

  useEffect(() => {
    void fetchUsers();

    // `user_roles` is deliberately not broadcast over Realtime (it would leak who is an admin),
    // so the list is refreshed when the tab regains focus and once a minute while it is open.
    const refresh = () => { if (document.visibilityState === 'visible') void fetchUsers(); };
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    const timer = setInterval(refresh, 60_000);

    return () => {
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
      clearInterval(timer);
    };
  }, [fetchUsers]);

  // A supervisor coming online or going offline is a good moment to refresh too
  // (a newly approved colleague usually signs in right away).
  const onlineCount = onlineIds.size;
  useEffect(() => { void fetchUsers(); }, [onlineCount, fetchUsers]);

  const retry = () => {
    setLoading(true);
    setLoadError(false);
    fetchUsers();
  };

  const grantAdmin = async (target: UserWithRole) => {
    if (acting) return;
    setActing(target.id);
    const { error } = await supabase.from('user_roles').insert({ user_id: target.id, role: 'admin', granted_by: user?.id });
    if (error) {
      toast.error(t('am.grantFail', { email: target.email }));
    } else {
      toast.success(t('am.granted', { email: target.email }));
      setUsers(prev => prev.map(u => u.id === target.id ? { ...u, isAdmin: true } : u));
    }
    setActing(null);
  };

  const revokeAdmin = async (target: UserWithRole) => {
    setActing(target.id);
    const { error } = await supabase.from('user_roles').delete().eq('user_id', target.id).eq('role', 'admin');
    setActing(null);
    if (error) {
      toast.error(error.message.includes('last supervisor') ? t('am.lastAdmin') : t('am.revokeFail', { email: target.email }));
      throw error;
    }
    toast.success(t('am.revoked', { email: target.email }));
    setUsers(prev => prev.map(u => u.id === target.id ? { ...u, isAdmin: false } : u));
  };

  const deleteUser = async (target: UserWithRole) => {
    setActing(target.id);
    const { error } = await supabase.rpc('delete_user', { _user_id: target.id });
    setActing(null);
    if (error) {
      toast.error(error.message.includes('last supervisor') ? t('am.lastAdmin') : t('am.deleteFail', { email: target.email }));
      throw error;
    }
    setUsers(prev => prev.filter(u => u.id !== target.id));
    toast.success(t('am.deleted', { email: target.email }));
  };

  const handleDownload = async () => {
    try {
      await downloadXlsx('supervisors.xlsx', t('am.sheetName'), users.map(u => ({
        [t('am.colName')]: u.email.split('@')[0].replace(/[._-]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
        [t('am.colEmail')]: u.email,
        [t('am.colStatus')]: u.isAdmin ? t('am.supervisor') : t('am.pending'),
        [t('am.colSignedUp')]: new Date(u.created_at).toLocaleDateString(locale),
      })));
      toast.success(t('am.downloaded'));
    } catch {
      toast.error(t('err.network'));
    }
  };

  if (loading) {
    return (
      <div className="space-y-2" aria-busy="true" aria-label={t('am.loading')}>
        {[0, 1, 2].map(i => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex flex-col items-center text-center gap-2 py-6 rounded-xl border border-destructive/30 bg-destructive/5">
        <AlertCircle className="w-6 h-6 text-destructive" />
        <p className="text-sm font-medium">{t('am.loadErrTitle')}</p>
        <p className="text-xs text-muted-foreground">{t('am.loadErrBody')}</p>
        <Button size="sm" variant="outline" className="gap-1.5 mt-1" onClick={retry}>
          <RefreshCw className="w-3.5 h-3.5" /> {t('common.tryAgain')}
        </Button>
      </div>
    );
  }

  if (users.length === 0) {
    return <p className="text-sm text-muted-foreground text-center py-4">{t('am.empty')}</p>;
  }

  return (
    <div className="space-y-2">
      <ConfirmDialog
        open={!!confirm}
        onOpenChange={open => { if (!open) setConfirm(null); }}
        title={t(confirm?.kind === 'delete' ? 'am.deleteTitle' : 'am.revokeTitle')}
        description={
          confirm?.kind === 'delete'
            ? t('am.deleteBody', { email: confirm.user.email })
            : t('am.revokeBody', { email: confirm?.user.email ?? '' })
        }
        confirmLabel={t(confirm?.kind === 'delete' ? 'am.deleteConfirm' : 'am.revokeConfirm')}
        onConfirm={() => (confirm?.kind === 'delete' ? deleteUser(confirm.user) : confirm ? revokeAdmin(confirm.user) : undefined)}
      />

      <div className="flex justify-end">
        <Button size="sm" variant="outline" className="gap-1.5" onClick={handleDownload}>
          <Download className="w-3.5 h-3.5" /> {t('common.downloadExcel')}
        </Button>
      </div>
      {users.map(u => {
        const online = onlineIds.has(u.id);
        const isMe = u.id === user?.id;
        return (
          <div
            key={u.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-background px-4 py-3 transition-colors hover:border-primary/40"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative shrink-0">
                <span className="w-9 h-9 rounded-full bg-muted flex items-center justify-center text-muted-foreground">
                  <UserRound className="w-4 h-4" />
                </span>
                <span
                  className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-background ${online ? 'bg-primary' : 'bg-muted-foreground/40'}`}
                  aria-hidden
                />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{u.email}</p>
                <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                  {u.isAdmin ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slot-available-bg text-slot-available px-2 py-0.5 text-[11px] font-medium">
                      <ShieldCheck className="w-3 h-3" /> {t('am.supervisor')}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slot-warning-bg text-slot-warning px-2 py-0.5 text-[11px] font-medium">
                      <Hourglass className="w-3 h-3" /> {t('am.pending')}
                    </span>
                  )}
                  <span className={`text-[11px] ${online ? 'text-primary-ink font-medium' : 'text-muted-foreground'}`}>
                    {online ? t('am.online') : t('am.offline')}
                  </span>
                </div>
              </div>
            </div>
            <div className="shrink-0 w-full sm:w-auto flex justify-end">
              {isMe ? (
                <span className="text-xs text-muted-foreground italic">{t('am.you')}</span>
              ) : u.isProtected ? null : (
                <div className="flex items-center gap-1.5">
                  {u.isAdmin ? (
                    <Button
                      size="sm"
                      variant="destructive"
                      className="gap-1.5"
                      disabled={!!acting}
                      onClick={() => setConfirm({ kind: 'revoke', user: u })}
                    >
                      <ShieldX className="w-3.5 h-3.5" />
                      {t('am.revoke')}
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      className="gap-1.5"
                      loading={acting === u.id}
                      disabled={!!acting}
                      onClick={() => grantAdmin(u)}
                    >
                      {acting !== u.id && <ShieldCheck className="w-3.5 h-3.5" />}
                      {t('common.approve')}
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1.5 border-destructive/50 text-destructive hover:bg-destructive/10 hover:text-destructive"
                    disabled={!!acting}
                    onClick={() => setConfirm({ kind: 'delete', user: u })}
                    aria-label={t('am.deleteAria', { email: u.email })}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
