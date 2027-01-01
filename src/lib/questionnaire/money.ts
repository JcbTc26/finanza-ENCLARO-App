/** Amounts are integer euro cents. The text the user typed is kept apart. */
export const periods = {
  weekly: { label: 'a la semana', perYear: 52 },
  fortnightly: { label: 'cada dos semanas', perYear: 26 },
  monthly: { label: 'al mes', perYear: 12 },
  pays14: { label: 'por paga (14 al año)', perYear: 14 },
  quarterly: { label: 'al trimestre', perYear: 4 },
  annual: { label: 'al año', perYear: 1 },
  semiannual: { label: 'cada seis meses', perYear: 2 },
  /** Any other number of payments a year, given in `timesPerYear`. */
  custom: { label: 'por paga (otro número al año)', perYear: 0 },
} as const;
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

const euros = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  useGrouping: 'always',
});
export const formatEuros = (cents: number) => euros.format(cents / 100);

const wholeEuros = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  useGrouping: 'always',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});
/** Headline figures: no ",00", and the cents stay whenever there are any. */
export const formatSummary = (cents: number) =>
  cents % 100 === 0 ? wholeEuros.format(cents / 100) : formatEuros(cents);

export function describeMoney(input: MoneyInput): string {
  const show = (text: string) => {
    const cents = parseAmount(text);
    return cents === null ? text : formatEuros(cents);
  };
  const amount =
    input.max === undefined
      ? show(input.min)
      : `entre ${show(input.min)} y ${show(input.max)}`;
  if (input.period === 'custom') {
    return `${amount} por paga, ${input.timesPerYear} al año`;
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
