import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { DEFAULT_LANG, LANG_STORAGE_KEY, LOCALES, detectLang, translate, type Lang, type TKey } from './index';

type Vars = Record<string, string | number>;

interface LanguageState {
  lang: Lang;
  locale: string;
  setLang: (lang: Lang) => void;
  t: (key: TKey, vars?: Vars) => string;
}

const LanguageContext = createContext<LanguageState | null>(null);

export function LanguageProvider({ children, initial }: { children: ReactNode; initial?: Lang }) {
  const [lang, setLangState] = useState<Lang>(() => initial ?? detectLang());

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // Ignore: the choice still applies for this visit.
    }
  }, []);

  const value = useMemo<LanguageState>(() => ({
    lang,
    locale: LOCALES[lang],
    setLang,
    t: (key, vars) => translate(lang, key, vars),
  }), [lang, setLang]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useI18n(): LanguageState {
  const ctx = useContext(LanguageContext);
  if (ctx) return ctx;
  // Fallback keeps isolated components (and tests) working without a provider.
  return {
    lang: DEFAULT_LANG,
    locale: LOCALES[DEFAULT_LANG],
    setLang: () => undefined,
    t: (key, vars) => translate(DEFAULT_LANG, key, vars),
  };
}
