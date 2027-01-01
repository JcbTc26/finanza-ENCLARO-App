import { t, type MessageId } from '../../lib/i18n';
import { localDecimal } from '../../lib/i18n/decimal';
import { intlTag } from '../../lib/i18n/locale';
import { free, type MonthBudget, type Sum } from '../../lib/manager/budget';
import type { Frequency, Kind } from '../../lib/manager/model';
import { formatSummary, parseAmount } from '../../lib/questionnaire/money';

export const kindLabel = (kind: Kind) =>
  t(`manager.kind.${kind}` satisfies MessageId);
export const kindPlural = (kind: Kind) =>
  t(`manager.kinds.${kind}` satisfies MessageId);
export const frequencyLabel = (frequency: Frequency) =>
  t(`manager.frequency.${frequency}` satisfies MessageId);

const format = (month: string, options: Intl.DateTimeFormatOptions) => {
  const [year, number] = month.split('-').map(Number);
  const text = new Date(year!, number! - 1, 1).toLocaleDateString(
    intlTag(),
    options,
  );
  return text.charAt(0).toUpperCase() + text.slice(1);
};
export const monthLabel = (month: string) =>
  format(month, { month: 'long', year: 'numeric' });
export const monthName = (number: number) =>
  format(`2000-${String(number).padStart(2, '0')}`, { month: 'long' });

/** `AAAA-MM` of today, for the domain, which never reads the clock. */
export function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export const money = (cents: number | null) =>
  cents === null ? t('manager.unknown') : formatSummary(cents);
/** A total with something unknown in it says so, and is never shown as exact. */
export const sum = ({ value, incomplete }: Sum) =>
  incomplete
    ? t('manager.incomplete', formatSummary(value))
    : formatSummary(value);

/** The real figure of a month, or why there is none yet. Never a partial sum. */
export function realStatus(month: MonthBudget) {
  if (month.confirmed) {
    return t('manager.real.closed', sum(free(month.actual)));
  }
  const recorded = month.entries.filter((e) => e.actual !== undefined).length;
  return recorded
    ? t('manager.real.partial', recorded, month.entries.length)
    : t('manager.real.none');
}

/** What is typed, in the language's decimals, to cents; null if unreadable. */
export const readAmount = (text: string) => parseAmount(localDecimal(text));
export const writeAmount = (cents: number | null | undefined) =>
  cents === null || cents === undefined
    ? ''
    : localDecimal((cents / 100).toFixed(2).replace('.', ',')).replace(
        /[.,]00$/,
        '',
      );
