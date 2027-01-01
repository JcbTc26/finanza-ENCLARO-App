/**
 * I18N-01: the active language. The only thing ENCLARO ever stores is the
 * language the person picks (never the detected one, never anything else).
 * The domain reads it through `t()`; it must never change a figure or a rule.
 */
export const locales = ['es', 'en'] as const;
export type Locale = (typeof locales)[number];

export const STORAGE_KEY = 'enclaro-lang';
export const intlTags: Record<Locale, string> = { es: 'es-ES', en: 'en-GB' };

let current: Locale = 'es';
const listeners = new Set<() => void>();

export const getLocale = () => current;
/** Tag for `Intl` and `toLocaleString`. The currency is always EUR. */
export const intlTag = () => intlTags[current];

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Switches language in memory. Answers are untouched: they are not text. */
export function setLocale(locale: Locale) {
  if (locale === current) return;
  current = locale;
  listeners.forEach((listener) => listener());
}

const asLocale = (tag: string | null | undefined): Locale | null => {
  const base = tag?.toLowerCase().split('-')[0];
  return base === 'es' || base === 'en' ? base : null;
};

/** The saved choice, else the first supported browser language, else Spanish. */
export function detectLocale(
  saved: string | null,
  languages: readonly string[],
): Locale {
  return (
    asLocale(saved) ?? languages.map(asLocale).find((l) => l !== null) ?? 'es'
  );
}

/** Storage can be blocked: the app then simply forgets the choice. */
export function readSaved(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

/** An explicit choice by the person: the only write to storage in the app. */
export function chooseLocale(locale: Locale) {
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    // Nothing to do: the language still changes for this visit.
  }
  setLocale(locale);
}

/** What this browser asks for. Only meaningful in the browser. */
export const preferred = (): Locale =>
  detectLocale(readSaved(), navigator.languages ?? []);
