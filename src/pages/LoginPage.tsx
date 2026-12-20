import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { LogIn, Home, Mail, Lock, ClipboardList, CalendarCheck, FileSpreadsheet, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { MadeBy } from '@/components/MadeBy';
import { useI18n } from '@/i18n/LanguageContext';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { BRAND } from '@/config';
import type { TKey } from '@/i18n';

const FEATURES: { icon: typeof ClipboardList; text: TKey }[] = [
  { icon: ClipboardList, text: 'login.feature1' },
  { icon: CalendarCheck, text: 'login.feature2' },
  { icon: FileSpreadsheet, text: 'login.feature3' },
];

export default function LoginPage() {
  const { signIn, signUp, user, isAdmin, loading } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: TKey; password?: TKey }>({});

  useEffect(() => {
    document.title = `${t(isSignUp ? 'login.docTitleSignUp' : 'login.docTitleSignIn')} · ${t('app.name')}`;
  }, [isSignUp, t]);

  // Already signed in as a supervisor: go straight to the dashboard.
  useEffect(() => {
    if (!loading && user && isAdmin) navigate('/admin', { replace: true });
  }, [loading, user, isAdmin, navigate]);

  const validate = () => {
    const next: { email?: TKey; password?: TKey } = {};
    if (!email.trim()) next.email = 'login.errEmailRequired';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'login.errEmailInvalid';
    if (!password) next.password = 'login.errPasswordRequired';
    else if (password.length < 6) next.password = 'login.errPasswordShort';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !validate()) return;
    setSubmitting(true);

    try {
      if (isSignUp) {
        const { error } = await signUp(email.trim(), password);
        if (error) {
          toast.error(t(error));
        } else {
          toast.success(t('login.created'));
          setPassword('');
          setIsSignUp(false);
        }
      } else {
        const { error } = await signIn(email.trim(), password);
        if (error) {
          toast.error(t(error));
        } else {
          toast.success(t('login.signedIn'));
          navigate('/admin');
        }
      }
    } catch {
      toast.error(t('err.network'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-background lg:grid lg:grid-cols-2">
      {/* Brand panel (desktop) */}
      <div className="hidden lg:flex relative overflow-hidden bg-header text-header-foreground p-12 flex-col justify-between border-r-4 border-primary">
        <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-primary/10 blur-3xl" aria-hidden="true" />
        <div className="absolute -bottom-32 -left-20 w-96 h-96 rounded-full bg-primary/10 blur-3xl" aria-hidden="true" />

        <div className="relative flex items-center gap-3">
          <img src={BRAND.logo} alt={BRAND.name} className="w-12 h-12" />
          <span className="font-heading font-bold text-lg">{t('app.name')}</span>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="relative max-w-md"
        >
          <h2 className="font-heading text-4xl font-bold leading-tight">
            {t('login.heroA')} <span className="text-primary">{t('login.heroB')}</span>
          </h2>
          <ul className="mt-8 space-y-4">
            {FEATURES.map(({ icon: Icon, text }, i) => (
              <motion.li
                key={text}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 + i * 0.08 }}
                className="flex items-center gap-3 text-header-foreground/85"
              >
                <span className="w-9 h-9 rounded-lg bg-primary/15 text-primary flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </span>
                {t(text)}
              </motion.li>
            ))}
          </ul>
        </motion.div>

        <div className="relative space-y-2">
          <p className="text-xs text-header-foreground/50">{t('login.supervisorsOnly')}</p>
          <MadeBy tone="dark" />
        </div>
      </div>

      <MadeBy className="lg:hidden absolute bottom-3 left-4" />
      <LanguageSwitcher className="absolute top-4 right-4 z-10" />

      {/* Form */}
      <div className="flex items-center justify-center px-4 py-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-sm"
        >
          <div className="text-center mb-8">
            <img src={BRAND.logo} alt={BRAND.name} className="w-24 h-24 mx-auto mb-4 lg:hidden" />
            <h1 className="font-heading text-2xl font-bold text-foreground">
              {t(isSignUp ? 'login.titleSignUp' : 'login.titleSignIn')}
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              {t(isSignUp ? 'login.subSignUp' : 'login.subSignIn')}
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="bg-card rounded-2xl border p-6 shadow-lg shadow-foreground/5 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">{t('login.email')}</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder={t('login.emailPlaceholder')}
                  value={email}
                  onChange={e => { setEmail(e.target.value); if (errors.email) setErrors(p => ({ ...p, email: undefined })); }}
                  aria-invalid={!!errors.email}
                  aria-describedby={errors.email ? 'email-error' : undefined}
                  className={`pl-9 ${errors.email ? 'border-destructive focus-visible:ring-destructive' : ''}`}
                  required
                />
              </div>
              {errors.email && (
                <p id="email-error" className="text-xs text-destructive flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  {t(errors.email)}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">{t('login.password')}</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isSignUp ? 'new-password' : 'current-password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={e => { setPassword(e.target.value); if (errors.password) setErrors(p => ({ ...p, password: undefined })); }}
                  aria-invalid={!!errors.password}
                  aria-describedby={errors.password ? 'password-error' : undefined}
                  className={`pl-9 pr-10 ${errors.password ? 'border-destructive focus-visible:ring-destructive' : ''}`}
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(v => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                  aria-label={t(showPassword ? 'login.hidePassword' : 'login.showPassword')}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password ? (
                <p id="password-error" className="text-xs text-destructive flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  {t(errors.password)}
                </p>
              ) : isSignUp ? (
                <p className="text-xs text-muted-foreground">{t('login.min6')}</p>
              ) : null}
            </div>
            <Button type="submit" className="w-full gap-2 shadow-md hover:-translate-y-0.5" loading={submitting}>
              {!submitting && <LogIn className="w-4 h-4" />}
              {t(submitting ? (isSignUp ? 'login.creating' : 'login.signingIn') : isSignUp ? 'login.createAccount' : 'login.signIn')}
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              {t(isSignUp ? 'login.haveAccount' : 'login.noAccount')}{' '}
              <button
                type="button"
                className="text-primary-ink hover:underline font-medium"
                onClick={() => { setIsSignUp(!isSignUp); setErrors({}); }}
              >
                {t(isSignUp ? 'login.signInLink' : 'login.signUpLink')}
              </button>
            </p>
          </form>

          <div className="text-center mt-4">
            <Button variant="ghost" size="sm" asChild className="gap-2 text-muted-foreground hover:text-foreground">
              <Link to="/">
                <Home className="w-4 h-4" />
                {t('common.backToEmployeePage')}
              </Link>
            </Button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
