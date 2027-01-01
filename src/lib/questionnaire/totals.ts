/*
 * Sums of the declared answers. Invariants: unknown or withheld is never zero
 * (it is listed in `missing`), and shared amounts are never split by assumption.
 * See docs/METHODOLOGY.md.
 */
import { t } from '../i18n';
import type { AssessmentMode, Perspective } from '../assessment';
import { allocate, parsePercent, type Share } from './attribution';
import { expenseCategories } from './catalog';
import {
  annualRange,
  monthlyFromAnnual,
  normalizeMoney,
  parseAmount,
  type MoneyInput,
  type Range,
} from './money';
import type { Instance, RawValue } from './types';

/** What the calculations can see: only answers to questions that apply. */
export interface Facts {
  mode: AssessmentMode;
  adults: Instance[];
  dependants: Instance[];
  debts: Instance[];
  assets: Instance[];
  known: (id: string, key?: string) => RawValue | undefined;
  /** True when the question was shown, answered or not. */
  asked: (id: string, key?: string) => boolean;
  /** True when the question was answered "not applicable". */
  notApplicable: (id: string, key?: string) => boolean;
  /** True when the user does not know the datum or will not give it. */
  withheld: (id: string, key?: string) => boolean;
}

/** Totals are ranges over what is known, plus the list of what is not. */
export interface Total extends Range {
  missing: string[];
}

/**
 * Accumulates a range in integer cents. A null amount adds nothing to the sum
 * and is recorded as missing, so the result reads as a known subtotal.
 */
export class Tally {
  min = 0;
  max = 0;
  known = 0;
  readonly missing: string[] = [];
  readonly assumptions = new Set<string>();

  add(range: Range | null, label: string): void {
    if (range) {
      this.min += range.min;
      this.max += range.max;
      this.known += 1;
    } else this.missing.push(label);
  }
  lack(label: string): void {
    this.missing.push(label);
  }
  merge(other: Tally): void {
    this.min += other.min;
    this.max += other.max;
    this.known += other.known;
    this.missing.push(...other.missing);
    for (const note of other.assumptions) this.assumptions.add(note);
  }
  /** For tallies kept in annual cents. */
  monthly(): Total {
    return {
      min: monthlyFromAnnual(this.min),
      max: monthlyFromAnnual(this.max),
      missing: this.missing,
    };
  }
}

export const label = (id: string, key?: string) => (key ? `${id}:${key}` : id);

const money = (facts: Facts, id: string, key?: string) => {
  const value = facts.known(id, key);
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as MoneyInput)
    : null;
};
/** Monthly equivalent, or the value itself for balances. */
export const amount = (facts: Facts, id: string, key?: string) => {
  const input = money(facts, id, key);
  return input ? normalizeMoney(input) : null;
};
/** Annual equivalent of a recurring amount. */
export const annual = (facts: Facts, id: string, key?: string) => {
  const input = money(facts, id, key);
  return input ? annualRange(input) : null;
};

type Reader = typeof amount;

/** Adds a required amount; "not applicable" means there is nothing to add. */
export function addAnswer(
  tally: Tally,
  facts: Facts,
  id: string,
  key?: string,
  read: Reader = annual,
): void {
  if (facts.notApplicable(id, key)) return;
  tally.add(read(facts, id, key), label(id, key));
}

/** Optional amount: skipped adds nothing, withheld leaves the total open. */
export function addOptional(
  tally: Tally,
  facts: Facts,
  id: string,
  key?: string,
  read: Reader = annual,
): void {
  const range = read(facts, id, key);
  if (range) tally.add(range, label(id, key));
  else if (facts.withheld(id, key)) tally.lack(label(id, key));
  else if (facts.asked(id, key)) {
    tally.assumptions.add(t('questionnaire.totals.se_ha_dejado_en_blanco', id));
  }
}

/** The three last months in annual cents, or null if any is missing. */
export function irregularMonths(facts: Facts, key: string): Range[] | null {
  const months = [1, 2, 3].map((n) => amount(facts, `income_month${n}`, key));
  return months.every((m): m is Range => m !== null) ? months : null;
}

/** One adult's income, annual cents. */
export function adultIncome(facts: Facts, adult: Instance): Tally {
  const tally = new Tally();
  const has = facts.known('income_has', adult.key);
  if (has === 'no') return tally;
  if (has !== 'yes') {
    tally.lack(label('income_has', adult.key));
    return tally;
  }
  const regularity = facts.known('income_regularity', adult.key);
  if (regularity === 'regular') {
    addAnswer(tally, facts, 'income_net', adult.key);
  } else if (regularity === 'irregular') {
    const months = irregularMonths(facts, adult.key);
    if (!months) tally.lack(label('income_month', adult.key));
    else {
      // The observed range, not an average presented as certain.
      tally.add(
        {
          min: Math.min(...months.map((m) => m.min)) * 12,
          max: Math.max(...months.map((m) => m.max)) * 12,
        },
        '',
      );
      tally.assumptions.add(
        t('questionnaire.totals.ingreso_irregular_intervalo_entre_el'),
      );
    }
  } else tally.lack(label('income_regularity', adult.key));
  addOptional(tally, facts, 'income_extra', adult.key);
  return tally;
}

/**
 * Annual cents. The individual view counts only the respondent (the first
 * adult); dependants' income belongs to the household alone.
 */
export function tallyIncome(facts: Facts, perspective: Perspective): Tally {
  const tally = new Tally();
  const people =
    perspective === 'individual' ? facts.adults.slice(0, 1) : facts.adults;
  for (const adult of people) tally.merge(adultIncome(facts, adult));
  if (perspective === 'household') {
    for (const person of facts.dependants) {
      addOptional(tally, facts, 'dependant_income', person.key);
    }
  }
  return tally;
}

/** True when the respondent's figures and the home's differ. */
export const isSplit = (facts: Facts) =>
  facts.mode !== 'personal' && facts.adults.length > 1;

export const categories = (facts: Facts) =>
  expenseCategories
    .map(([id]) => id)
    .filter((id) => id !== 'care' || facts.dependants.length > 0);

export function sharedExpenses(facts: Facts): Tally {
  const tally = new Tally();
  for (const id of categories(facts)) addAnswer(tally, facts, `exp_${id}`);
  addAnswer(tally, facts, 'exp_annual');
  return tally;
}

/**
 * Annual cents. Invariant: the contribution to common costs counts in the
 * individual view only; in the household view it would count the money twice.
 */
export function tallyExpenses(facts: Facts, perspective: Perspective): Tally {
  if (perspective === 'individual' && isSplit(facts)) {
    const tally = new Tally();
    addAnswer(tally, facts, 'exp_personal', 'a1');
    // The contribution is the individual's share of common spending. In the
    // household view it is an internal transfer and is never added.
    addAnswer(tally, facts, 'exp_contribution');
    return tally;
  }
  const tally = sharedExpenses(facts);
  if (isSplit(facts)) {
    for (const adult of facts.adults) {
      addAnswer(tally, facts, 'exp_personal', adult.key);
    }
  }
  return tally;
}

export const isShared = (owner: unknown) =>
  owner === 'shared' || owner === 'shared_outside';

function debtsUnknown(facts: Facts, tally: Tally): void {
  if (!Array.isArray(facts.known('debt_types'))) tally.lack('debt_types');
}

/**
 * A card paid in full each month settles purchases that are already in the
 * spending: it is not a further payment. Anything else is kept: a card not
 * described, paid in part, or behind.
 */
export const settledCard = (facts: Facts, debt: Instance) =>
  facts.known('card_payment', debt.key) === 'full' &&
  facts.known('debt_arrears', debt.key) !== 'yes';

/** Monthly debt service actually paid, which is not the same as liability. */
export function tallyPayments(facts: Facts, perspective: Perspective): Tally {
  const tally = new Tally();
  debtsUnknown(facts, tally);
  for (const debt of facts.debts) {
    if (settledCard(facts, debt)) {
      tally.assumptions.add(
        t('questionnaire.totals.se_paga_entera_cada_mes', debt.label),
      );
      continue;
    }
    const full = () => addAnswer(tally, facts, 'debt_payment', debt.key);
    if (!facts.asked('debt_payer', debt.key)) {
      tally.assumptions.add(
        t('questionnaire.totals.se_considera_que_la_paga', debt.label),
      );
      full();
      continue;
    }
    const payer = facts.known('debt_payer', debt.key);
    const split = payer === 'shared_home' || payer === 'shared_outside';
    if (payer === undefined) tally.lack(label('debt_payer', debt.key));
    else if (perspective === 'individual') {
      if (payer === 'a1') full();
      else if (split) addAnswer(tally, facts, 'debt_share', debt.key);
    } else if (payer === 'shared_outside') {
      // Only what people in the household pay.
      for (const adult of facts.adults) {
        if (adult.self) addAnswer(tally, facts, 'debt_share', debt.key);
        else {
          addAnswer(tally, facts, 'debt_pays', `${debt.key}.${adult.key}`);
        }
      }
    } else if (payer !== 'outside') full();
  }
  return tally;
}

export const income = (facts: Facts, perspective: Perspective): Total =>
  tallyIncome(facts, perspective).monthly();
export const expenses = (facts: Facts, perspective: Perspective): Total =>
  tallyExpenses(facts, perspective).monthly();
export const payments = (facts: Facts, perspective: Perspective): Total =>
  tallyPayments(facts, perspective).monthly();

/** Every registered balance, once, whoever owes it. */
export function debtBalance(facts: Facts): Total {
  const tally = new Tally();
  debtsUnknown(facts, tally);
  for (const debt of facts.debts) {
    addAnswer(tally, facts, 'debt_balance', debt.key, amount);
  }
  return { min: tally.min, max: tally.max, missing: tally.missing };
}

function shareOf(facts: Facts, kind: 'asset' | 'debt', key: string): Share {
  const basis = facts.known(`${kind}_part_basis`, key);
  if (basis === 'percent') {
    const raw = facts.known(`${kind}_part_pct`, key);
    const bp = typeof raw === 'string' ? parsePercent(raw) : null;
    if (bp !== null) return { kind: 'percent', bp };
  }
  if (basis === 'amount') {
    const input = money(facts, `${kind}_part_amount`, key);
    const cents = input ? parseAmount(input.min) : null;
    if (cents !== null) return { kind: 'amount', cents };
  }
  return { kind: 'unknown' };
}

/** Economic attribution of one shared asset or debt. */
export function shares(facts: Facts, kind: 'asset' | 'debt', item: Instance) {
  const total = amount(
    facts,
    kind === 'asset' ? 'asset_value' : 'debt_balance',
    item.key,
  );
  if (!total) return null;
  return allocate(
    total,
    Object.fromEntries(
      facts.adults.map((a) => [
        a.key,
        shareOf(facts, kind, `${item.key}.${a.key}`),
      ]),
    ),
  );
}

/**
 * Monthly equivalent of the expenses that are not paid every month: the yearly
 * figure and any amount given by quarter, half-year or year. Unknown amounts
 * add nothing.
 */
export function lumpyExpenses(
  facts: Facts,
  perspective: Perspective,
): { min: number; max: number } {
  const own = perspective === 'individual' && isSplit(facts);
  const answers: [string, string?][] = own
    ? [['exp_personal', 'a1'], ['exp_contribution']]
    : [
        ...categories(facts).map((id): [string] => [`exp_${id}`]),
        ['exp_annual'],
        ...(isSplit(facts)
          ? facts.adults.map((a): [string, string] => ['exp_personal', a.key])
          : []),
      ];
  const total = { min: 0, max: 0 };
  for (const [id, key] of answers) {
    const period = money(facts, id, key)?.period ?? '';
    const lumpy =
      id === 'exp_annual' ||
      ['quarterly', 'semiannual', 'annual'].includes(period);
    const value = lumpy ? amount(facts, id, key) : null;
    total.min += value?.min ?? 0;
    total.max += value?.max ?? 0;
  }
  return total;
}
