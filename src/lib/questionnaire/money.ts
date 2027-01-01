import { intlTag } from '../i18n/locale';
import { localised, msg, t } from '../i18n';
/** Amounts are integer euro cents. The text the user typed is kept apart. */
export const periods = localised({
  weekly: { label: msg('questionnaire.money.a_la_semana'), perYear: 52 },
  fortnightly: {
    label: msg('questionnaire.money.cada_dos_semanas'),
    perYear: 26,
  },
  monthly: { label: msg('questionnaire.money.al_mes'), perYear: 12 },
  pays14: { label: msg('questionnaire.money.por_paga_14_al_ano'), perYear: 14 },
  quarterly: { label: msg('questionnaire.money.al_trimestre'), perYear: 4 },
  annual: { label: msg('questionnaire.money.al_ano'), perYear: 1 },
  semiannual: { label: msg('questionnaire.money.cada_seis_meses'), perYear: 2 },
  /** Any other number of payments a year, given in `timesPerYear`. */
  custom: {
    label: msg('questionnaire.money.por_paga_otro_numero_al'),
    perYear: 0,
  },
} as const);
export type Period = keyof typeof periods;

/** `period` is absent for balances and values, which are not recurring. */
export interface MoneyInput {
  min: string;
  max?: string;
  period?: Period;
  timesPerYear?: string;
  /**
   * How a total was added up, kept only to edit it again. Calculations read
   * the total above and never these, so nothing is counted twice.
   */
  parts?: MoneyPart[];
}

export interface MoneyPart {
  id: string;
  min: string;
  max?: string;
  period: Period;
}

/** Payments a year, or null when the period is not usable. */
export function paymentsPerYear(input: MoneyInput): number | null {
  if (!input.period) return null;
  if (input.period !== 'custom') return periods[input.period]?.perYear ?? null;
  const times = input.timesPerYear ?? '';
  return /^\d{1,3}$/.test(times) && +times >= 1 && +times <= 366
    ? +times
    : null;
}

export const MAX_CENTS = 100_000_000_000; // 1.000 millones de euros

/** es-ES: "1.250,50". A lone dot before 1-2 digits is read as decimal. */
export function parseAmount(text: string): number | null {
  let value = text.replace(/[€\s]/g, '');
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(value)) {
    value = value.replaceAll('.', '');
  }
  if (!/^\d+([.,]\d{1,2})?$/.test(value)) return null;
  const cents = Math.round(Number(value.replace(',', '.')) * 100);
  return cents <= MAX_CENTS ? cents : null;
}

/**
 * Monthly equivalent, rounded to the cent. Not valid for `custom`, whose
 * `perYear` here is a placeholder.
 */
export function toMonthly(cents: number, period: Period = 'monthly'): number {
  return Math.round((cents * periods[period].perYear) / 12);
}

export interface Range {
  min: number;
  max: number;
}

/** Exact integer annual cents of a recurring amount. */
export function annualRange(input: MoneyInput): Range | null {
  const range = bounds(input);
  const times = paymentsPerYear(
    input.period ? input : { ...input, period: 'monthly' },
  );
  return range && times
    ? { min: range.min * times, max: range.max * times }
    : null;
}

/** Twelfths rounded half away from zero. */
export const monthlyFromAnnual = (cents: number) =>
  Math.sign(cents) * Math.round(Math.abs(cents) / 12);

function bounds(input: MoneyInput): Range | null {
  const min = parseAmount(input.min);
  const max = input.max === undefined ? min : parseAmount(input.max);
  return min === null || max === null || max < min ? null : { min, max };
}

/** Normalised view of an amount: monthly when periodic, as typed otherwise. */
export function normalizeMoney(input: MoneyInput): Range | null {
  if (!input.period) return bounds(input);
  const year = annualRange(input);
  return year
    ? { min: monthlyFromAnnual(year.min), max: monthlyFromAnnual(year.max) }
    : null;
}

/**
 * I18N-01: figures follow the language ("1.250,50 €" or "€1,250.50"); the
 * currency is always the euro. Formatting never feeds back into calculations.
 */
const formatter = (whole: boolean) => {
  const cache = new Map<string, Intl.NumberFormat>();
  return (value: number) => {
    let format = cache.get(intlTag());
    if (!format) {
      format = new Intl.NumberFormat(intlTag(), {
        style: 'currency',
        currency: 'EUR',
        useGrouping: 'always',
        ...(whole && { minimumFractionDigits: 0, maximumFractionDigits: 0 }),
      });
      cache.set(intlTag(), format);
    }
    return format.format(value);
  };
};
const euros = formatter(false);
export const formatEuros = (cents: number) => euros(cents / 100);

const wholeEuros = formatter(true);
/** Headline figures: no ",00", and the cents stay whenever there are any. */
export const formatSummary = (cents: number) =>
  cents % 100 === 0 ? wholeEuros(cents / 100) : formatEuros(cents);

/** The amount as the user stated it, with its own periodicity. */
export function describeMoney(input: MoneyInput): string {
  const show = (text: string) => {
    const cents = parseAmount(text);
    return cents === null ? text : formatEuros(cents);
  };
  const amount =
    input.max === undefined
      ? show(input.min)
      : t('questionnaire.money.entre_y', show(input.min), show(input.max));
  if (input.period === 'custom') {
    return t('questionnaire.money.por_paga_al_ano', amount, input.timesPerYear);
  }
  return input.period ? `${amount} ${periods[input.period].label}` : amount;
}

/** Comma decimals and no grouping: exactly what `parseAmount` reads. */
const asText = (cents: number) => (cents / 100).toFixed(2).replace('.', ',');

/**
 * Adds up a breakdown. A part left blank is unknown, never zero: then there is
 * no `total`, only the lower bound of what is known.
 */
export function sumParts(parts: MoneyPart[]) {
  const annual = { min: 0, max: 0 };
  const missing: string[] = [];
  for (const part of parts) {
    const year = annualRange(part);
    if (year) {
      annual.min += year.min;
      annual.max += year.max;
    } else missing.push(part.id);
  }
  if (missing.length || !parts.length) {
    return { annual, missing, total: null };
  }
  // One shared periodicity is kept; a mix is stated by the year.
  const first = parts[0]!.period;
  const period = parts.every((p) => p.period === first) ? first : 'annual';
  const times = periods[period].perYear;
  const total: MoneyInput = {
    min: asText(annual.min / times),
    ...(parts.some((p) => p.max !== undefined) && {
      max: asText(annual.max / times),
    }),
    period,
  };
  return { annual, missing, total };
}
