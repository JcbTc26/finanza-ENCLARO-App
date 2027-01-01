/*
 * FM-03 budgets. Everything here is derived; nothing is stored.
 *
 * Two figures are kept apart on purpose:
 * - the month's budget: what falls in that month. Weekly and fortnightly lines
 *   have no dates, so they enter at their monthly equivalent;
 * - the recurring average: yearly rate ÷ 12, which is not cash flow.
 * A payment without a month is never placed in one: it counts in the yearly
 * total and is listed as unassigned.
 */
import { monthlyFromAnnual } from '../questionnaire/money';
import {
  kinds,
  type Dataset,
  type Frequency,
  type Kind,
  type Line,
  type MonthRecord,
} from './model';

export const perYear: Record<Frequency, number> = {
  weekly: 52,
  fortnightly: 26,
  monthly: 12,
  quarterly: 4,
  halfYearly: 2,
  yearly: 1,
  pays14: 14,
  once: 1,
};
/** Months between payments, for lines placed by their first payment month. */
const step: Partial<Record<Frequency, number>> = {
  quarterly: 3,
  halfYearly: 6,
  yearly: 12,
};
const everyMonth = (f: Frequency) =>
  f === 'weekly' || f === 'fortnightly' || f === 'monthly';

export const monthOfYear = (month: string) => Number(month.slice(5));
export const yearOf = (month: string) => Number(month.slice(0, 4));
export const monthId = (year: number, month: number) =>
  `${year}-${String(month).padStart(2, '0')}`;
export const monthsOf = (year: number) =>
  Array.from({ length: 12 }, (_, i) => monthId(year, i + 1));
export function addMonths(month: string, count: number): string {
  const total = yearOf(month) * 12 + monthOfYear(month) - 1 + count;
  return monthId(Math.floor(total / 12), (total % 12) + 1);
}

const active = (line: Line, month: string) =>
  month >= line.from && (!line.endsIn || month <= line.endsIn);

/**
 * What the line itself puts in a month, before any adjustment.
 * `undefined`: nothing falls in this month. `null`: something of unknown amount.
 */
export function scheduled(
  line: Line,
  month: string,
): number | null | undefined {
  const { amount, frequency } = line;
  if (frequency === 'once') return line.onceIn === month ? amount : undefined;
  if (!active(line, month)) return undefined;
  if (everyMonth(frequency)) {
    return amount === null
      ? null
      : monthlyFromAnnual(amount * perYear[frequency]);
  }
  if (frequency === 'pays14') {
    const extras =
      line.extraMonths?.filter((m) => m === monthOfYear(month)).length ?? 0;
    return amount === null ? null : amount * (1 + extras);
  }
  const every = step[frequency]!;
  if (line.payMonth === undefined) return undefined;
  return (monthOfYear(month) - line.payMonth + 12) % every === 0
    ? amount
    : undefined;
}

export interface Entry {
  line: Line;
  month: string;
  planned: number | null;
  /** Absent: not confirmed. It is never assumed. */
  actual?: number | undefined;
  adjusted: boolean;
}

const find = (records: MonthRecord[], lineId: string, month: string) =>
  records.find((r) => r.lineId === lineId && r.month === month);

export function entry(
  data: Dataset,
  line: Line,
  month: string,
): Entry | undefined {
  const record = find(data.records, line.id, month);
  const base = scheduled(line, month);
  const adjusted = record?.planned !== undefined;
  if (base === undefined && !record) return undefined;
  return {
    line,
    month,
    planned: adjusted ? record.planned! : base === undefined ? 0 : base,
    actual: record?.actual,
    adjusted,
  };
}

export const entries = (data: Dataset, month: string): Entry[] =>
  data.lines.flatMap((line) => entry(data, line, month) ?? []);

/** A sum of what is known. `incomplete` means it is not the whole figure. */
export interface Sum {
  value: number;
  incomplete: boolean;
}
export type Totals = Record<Kind, Sum> & {
  /** Income − expenses − debt payments. Savings are a use of it. */
  margin: Sum;
};

function totals(items: [Kind, number | null][]): Totals {
  const sums = Object.fromEntries(
    kinds.map((k) => [k, { value: 0, incomplete: false }]),
  ) as Record<Kind, Sum>;
  for (const [kind, value] of items) {
    if (value === null) sums[kind].incomplete = true;
    else sums[kind].value += value;
  }
  const { income, expense, debt } = sums;
  return {
    ...sums,
    margin: {
      value: income.value - expense.value - debt.value,
      incomplete: income.incomplete || expense.incomplete || debt.incomplete,
    },
  };
}

/**
 * What is left after expenses, debt payments and what is put into savings. It is
 * the «available money» the screens show; the margin stays the domain figure.
 */
export const free = ({ margin, saving }: Totals): Sum => ({
  value: margin.value - saving.value,
  incomplete: margin.incomplete || saving.incomplete,
});

export interface CategoryTotal {
  /** Null for expenses without a category. */
  category: string | null;
  planned: Sum;
  /** Only what was recorded; null when nothing was. */
  actual: Sum | null;
}

/** Expenses only, largest first. Amounts are never split between categories. */
export function byCategory(
  items: { line: Line; planned: number | null; actual?: number | undefined }[],
): CategoryTotal[] {
  const groups = new Map<string | null, CategoryTotal>();
  for (const { line, planned, actual } of items) {
    if (line.kind !== 'expense') continue;
    const category = line.category || null;
    const group = groups.get(category) ?? {
      category,
      planned: { value: 0, incomplete: false },
      actual: null,
    };
    groups.set(category, group);
    if (planned === null) group.planned.incomplete = true;
    else group.planned.value += planned;
    if (actual !== undefined) {
      group.actual ??= { value: 0, incomplete: false };
      group.actual.value += actual;
    }
  }
  for (const group of groups.values()) {
    const partial = items.some(
      (i) =>
        i.line.kind === 'expense' &&
        (i.line.category || null) === group.category &&
        i.actual === undefined,
    );
    if (group.actual) group.actual.incomplete = partial;
  }
  return [...groups.values()].sort((a, b) => b.planned.value - a.planned.value);
}

export interface MonthBudget {
  month: string;
  entries: Entry[];
  planned: Totals;
  /** Sum of confirmed figures only. */
  actual: Totals;
  /** True when every entry of the month has its actual figure. */
  confirmed: boolean;
}

export function monthBudget(data: Dataset, month: string): MonthBudget {
  const list = entries(data, month);
  return {
    month,
    entries: list,
    planned: totals(list.map((e) => [e.line.kind, e.planned])),
    actual: totals(list.map((e) => [e.line.kind, e.actual ?? null])),
    confirmed: list.length > 0 && list.every((e) => e.actual !== undefined),
  };
}

export interface Unassigned {
  line: Line;
  /** For the whole year; null when the amount is unknown. */
  amount: number | null;
}

/**
 * Payments of a year that have no month. A recurring one counts its whole year
 * if the line is active at any time in it: which months would fall before or
 * after is unknown.
 */
export function unassigned(data: Dataset, year: number): Unassigned[] {
  return data.lines.flatMap((line) => {
    const { frequency, amount } = line;
    let times = 0;
    if (frequency === 'once') {
      times = !line.onceIn && yearOf(line.from) === year ? 1 : 0;
    } else if (monthsOf(year).some((m) => active(line, m))) {
      if (step[frequency] && line.payMonth === undefined) {
        times = perYear[frequency];
      }
      if (frequency === 'pays14') times = 2 - (line.extraMonths?.length ?? 0);
    }
    return times
      ? [{ line, amount: amount === null ? null : amount * times }]
      : [];
  });
}

/**
 * Exact yearly cents of one line: lines paid every month are computed from the
 * yearly amount and rounded once, so twelve rounded months do not drift.
 */
function lineYear(data: Dataset, line: Line, year: number): (number | null)[] {
  const list = monthsOf(year).flatMap((m) => entry(data, line, m) ?? []);
  if (!everyMonth(line.frequency)) return list.map((e) => e.planned);
  const regular = list.filter((e) => !e.adjusted);
  const others = list.filter((e) => e.adjusted).map((e) => e.planned);
  if (!regular.length) return others;
  const own =
    line.amount === null
      ? null
      : Math.round(
          (line.amount *
            perYear[line.frequency] *
            regular.filter((e) => scheduled(line, e.month) !== undefined)
              .length) /
            12,
        );
  return [own, ...others];
}

export interface YearBudget {
  year: number;
  months: MonthBudget[];
  unassigned: Unassigned[];
  /** Includes the unassigned payments. */
  total: Totals;
  /** The same yearly figures per line, for the category breakdown. */
  lines: { line: Line; planned: number | null }[];
}

export function yearBudget(data: Dataset, year: number): YearBudget {
  const loose = unassigned(data, year);
  const lines = data.lines.flatMap((line) =>
    [
      ...lineYear(data, line, year),
      ...loose.filter((u) => u.line === line).map((u) => u.amount),
    ].map((planned) => ({ line, planned })),
  );
  return {
    year,
    months: monthsOf(year).map((m) => monthBudget(data, m)),
    unassigned: loose,
    total: totals(lines.map((l) => [l.line.kind, l.planned])),
    lines,
  };
}

/** Yearly rate ÷ 12 of the recurring lines active in a month. Not cash flow. */
export function recurringAverage(data: Dataset, month: string): Totals {
  return totals(
    data.lines
      .filter((l) => l.frequency !== 'once' && active(l, month))
      .map((l) => [
        l.kind,
        l.amount === null
          ? null
          : monthlyFromAnnual(l.amount * perYear[l.frequency]),
      ]),
  );
}

/**
 * For a yearly expense with a month: how much to set aside each month until it,
 * rounded up so the amount is reached.
 */
export function setAside(line: Line, month: string): number | null {
  if (
    line.kind !== 'expense' ||
    line.frequency !== 'yearly' ||
    line.payMonth === undefined ||
    line.amount === null ||
    (line.endsIn && line.endsIn < month)
  ) {
    return null;
  }
  const left = (line.payMonth - monthOfYear(month) + 12) % 12 || 1;
  return Math.ceil(line.amount / left);
}
