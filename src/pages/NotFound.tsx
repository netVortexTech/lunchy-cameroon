import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import { Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MadeBy } from "@/components/MadeBy";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useI18n } from "@/i18n/LanguageContext";
import { BRAND } from "@/config";

const NotFound = () => {
  const location = useLocation();
  const { t } = useI18n();

  useEffect(() => {
    document.title = `${t('nf.title')} · ${t('app.name')}`;
  }, [t]);

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-muted px-4">
      <div className="text-center max-w-sm">
        <img src={BRAND.logo} alt={BRAND.name} className="w-24 h-24 mx-auto mb-4" />
        <h1 className="mb-2 text-4xl font-bold">404</h1>
        <p className="mb-1 text-xl text-foreground">{t('nf.title')}</p>
        <p className="mb-6 text-sm text-muted-foreground">
          {t('nf.bodyA')} <span className="font-mono break-all">{location.pathname}</span> {t('nf.bodyB')}
        </p>
        <Button asChild className="gap-2">
          <Link to="/">
            <Home className="w-4 h-4" />
            {t('nf.cta')}
          </Link>
        </Button>
      </div>
      <MadeBy className="absolute bottom-4 left-4" />
      <LanguageSwitcher className="absolute top-4 right-4" />
    </div>
  );
};

export default NotFound;
