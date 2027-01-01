import { useEffect, useSyncExternalStore } from 'react';
import {
  getLocale,
  preferred,
  setLocale,
  subscribe,
  type Locale,
} from './locale';

/**
 * Re-renders on a language change. The island root calls it once: everything
 * below is recomputed from the answers, so nothing is lost or left behind.
 * Components that keep formed sentences in state must use it too.
 */
export function useLocale(): Locale {
  const locale = useSyncExternalStore(subscribe, getLocale, (): Locale => 'es');
  useEffect(() => setLocale(preferred()), []);
  return locale;
}

/** For components below the root: the same value, without choosing it. */
export const useCurrentLocale = (): Locale =>
  useSyncExternalStore(subscribe, getLocale, (): Locale => 'es');
