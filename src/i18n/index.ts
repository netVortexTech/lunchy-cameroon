import { en, type TranslationKey } from './en';
import { fr } from './fr';

export type Lang = 'fr' | 'en';
export type { TranslationKey };

export const LANGS: Lang[] = ['fr', 'en'];
export const DEFAULT_LANG: Lang = 'fr';
export const LANG_STORAGE_KEY = 'lunchi_lang';

const DICTS: Record<Lang, Record<TranslationKey, string>> = { en, fr };

/** BCP 47 locale used for dates and numbers. */
export const LOCALES: Record<Lang, string> = { fr: 'fr-CM', en: 'en-GB' };

type Vars = Record<string, string | number>;

/** Keys that have `_one` / `_other` variants, written without the suffix. */
type PluralBase = TranslationKey extends infer K
  ? K extends `${infer Base}_one` ? Base : never
  : never;

export type TKey = Exclude<TranslationKey, `${string}_one` | `${string}_other`> | PluralBase;

/** French treats 0 and 1 as singular; English only 1. */
function pluralSuffix(lang: Lang, count: number): '_one' | '_other' {
  if (lang === 'fr') return count < 2 ? '_one' : '_other';
  return count === 1 ? '_one' : '_other';
}

export function translate(lang: Lang, key: TKey, vars?: Vars): string {
  const dict = DICTS[lang] as Record<string, string>;
  let template = dict[key];
  if (template === undefined && typeof vars?.count === 'number') {
    template = dict[`${key}${pluralSuffix(lang, vars.count)}`];
  }
  if (template === undefined) template = (en as Record<string, string>)[key] ?? key;
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name) => (name in vars ? String(vars[name]) : match));
}

export function detectLang(): Lang {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'fr' || saved === 'en') return saved;
  } catch {
    // Storage can be blocked (private mode); fall through to the browser language.
  }
  const preferred = typeof navigator !== 'undefined' ? navigator.languages ?? [navigator.language] : [];
  for (const tag of preferred) {
    const base = tag?.toLowerCase().split('-')[0];
    if (base === 'fr' || base === 'en') return base;
  }
  return DEFAULT_LANG;
}
