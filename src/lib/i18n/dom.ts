/**
 * Language of the static pages. They are built in Spanish; elements marked
 * with `data-i18n` (text), `data-i18n-attr` ("attribute:id;…") or `data-euros`
 * (cents) are rewritten here. `data-lang` buttons are the selector.
 */
import { messages, type MessageId } from '.';
import {
  chooseLocale,
  getLocale,
  intlTags,
  locales,
  preferred,
  setLocale,
  subscribe,
  type Locale,
} from './locale';

const each = (selector: string, apply: (node: HTMLElement) => void) =>
  document.querySelectorAll<HTMLElement>(selector).forEach(apply);

function applyStatic(locale: Locale) {
  const text = (id: string) => messages[locale][id as MessageId];
  document.documentElement.lang = locale;
  each('[data-i18n]', (node) => {
    node.textContent = text(node.dataset.i18n!);
  });
  each('[data-i18n-attr]', (node) => {
    for (const pair of node.dataset.i18nAttr!.split(';')) {
      const [attribute, id] = pair.split(':');
      node.setAttribute(attribute!, text(id!));
    }
  });
  const euros = new Intl.NumberFormat(intlTags[locale], {
    style: 'currency',
    currency: 'EUR',
    useGrouping: 'always',
  });
  each('[data-euros]', (node) => {
    node.textContent = euros.format(Number(node.dataset.euros) / 100);
  });
  each('[data-lang]', (node) => {
    node.setAttribute('aria-pressed', String(node.dataset.lang === locale));
  });
}

// A page with its own address per language keeps that language (SEO-01).
const fixed = document.documentElement.dataset.fixedLang as Locale | undefined;
const first = fixed ?? preferred();
applyStatic(first);
subscribe(() => applyStatic(getLocale()));
// A page with a React island switches once the island has hydrated, so that
// its first render still matches the built markup (see `useLocale`).
if (!document.querySelector('astro-island')) setLocale(first);

for (const locale of locales) {
  each(`[data-lang="${locale}"]`, (button) => {
    button.addEventListener('click', () => {
      chooseLocale(locale);
      // Also covers choosing the language already held in memory.
      applyStatic(locale);
    });
  });
}
