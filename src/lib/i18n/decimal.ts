/**
 * Amounts are stored and parsed in the es-ES form ("1.250,50"), whatever the
 * language, so calculations and drafts never change. English input and output
 * only swap the two separators. The swap is its own inverse, so switching
 * language half way through can never turn 1.250 € into 1,25 €.
 */
import { getLocale } from './locale';

export const localDecimal = (text: string): string =>
  getLocale() === 'en'
    ? text.replace(/[.,]/g, (c) => (c === '.' ? ',' : '.'))
    : text;
