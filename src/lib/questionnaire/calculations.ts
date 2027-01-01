import { t } from '../i18n';
import type { Perspective } from '../assessment';
import type { Allocation } from './attribution';
import { monthlyFromAnnual, type Range } from './money';
import {
  addAnswer,
  addOptional,
  adultIncome,
  amount,
  annual,
  categories,
  irregularMonths,
  isShared,
  isSplit,
  label,
  shares,
  Tally,
  tallyExpenses,
  tallyIncome,
  tallyPayments,
  type Facts,
} from './totals';
import type { Instance } from './types';

/*
 * Deterministic calculations. No score, threshold, classification or advice.
 * Only a `complete` outcome has a `value`; a partial one exposes a
 * `knownSubtotal`, so it cannot be read as a total by mistake.
 */
interface Meta {
  coverage: { known: number; required: number };
  missing: string[];
  assumptions: string[];
}
/**
 * A figure with how far it can be trusted. Only `complete` may be read as the
 * value; `knownSubtotal` of a `partial` one is not a total.
 */
export type Outcome = Meta &
  (
    | { status: 'complete'; value: Range }
    | { status: 'partial'; knownSubtotal: Range; reason: string }
    | { status: 'unavailable'; reason: string }
  );

const meta = (tally: Tally): Meta => ({
  coverage: {
    known: tally.known,
    required: tally.known + tally.missing.length,
  },
  missing: tally.missing,
  assumptions: [...tally.assumptions],
});

function outcome(tally: Tally, unit: 'stock' | 'annual'): Outcome {
  const range =
    unit === 'annual'
      ? { min: monthlyFromAnnual(tally.min), max: monthlyFromAnnual(tally.max) }
      : { min: tally.min, max: tally.max };
  if (tally.missing.length === 0) {
    return { ...meta(tally), status: 'complete', value: range };
  }
  return tally.known > 0
    ? {
        ...meta(tally),
        status: 'partial',
        knownSubtotal: range,
        reason: t('questionnaire.calculations.faltan_datos_es_solo_la'),
      }
    : {
        ...meta(tally),
        status: 'unavailable',
        reason: t('questionnaire.calculations.faltan_los_datos'),
      };
}

function unavailable(reason: string, ...from: Meta[]): Outcome {
  return {
    status: 'unavailable',
    reason,
    coverage: {
      known: from.reduce((n, m) => n + m.coverage.known, 0),
      required: from.reduce((n, m) => n + m.coverage.required, 0),
    },
    missing: [...new Set(from.flatMap((m) => m.missing))],
    assumptions: [...new Set(from.flatMap((m) => m.assumptions))],
  };
}

/** Combines complete inputs; any gap makes the result unavailable. */
function derive(
  inputs: Tally[],
  compute: (...ranges: Range[]) => Range | string,
): Outcome {
  const metas = inputs.map(meta);
  if (inputs.some((t) => t.missing.length > 0)) {
    return unavailable(
      t('questionnaire.calculations.faltan_datos_para_calcularlo'),
      ...metas,
    );
  }
  const result = compute(...inputs);
  const base = unavailable('', ...metas);
  return typeof result === 'string'
    ? { ...base, status: 'unavailable', reason: result }
    : {
        status: 'complete',
        value: result,
        coverage: base.coverage,
        missing: [],
        assumptions: base.assumptions,
      };
}

const difference = (a: Range, b: Range): Range => ({
  min: a.min - b.max,
  max: a.max - b.min,
});
/** Rounded half up, for non-negative integers. */
const ratio = (part: number, whole: number, scale: number) =>
  Math.round((part * scale) / whole);

/* ---- Attribution of assets and debts ---- */

type Kind = 'asset' | 'debt';

export interface Item {
  id: string;
  kind: Kind;
  label: string;
  type: string;
  /** Value or outstanding balance of the whole thing, counted once. */
  total: Range | null;
  /** Legal title or liability as declared. */
  owner: string | null;
  /** Economic attribution for shared items. */
  allocation: Allocation | null;
}

function item(facts: Facts, kind: Kind, instance: Instance): Item {
  const owner = facts.known(`${kind}_owner`, instance.key);
  return {
    id: instance.key,
    kind,
    label: instance.label,
    type: instance.type ?? '',
    total: amount(
      facts,
      kind === 'asset' ? 'asset_value' : 'debt_balance',
      instance.key,
    ),
    owner: typeof owner === 'string' ? owner : null,
    allocation: isShared(owner) ? shares(facts, kind, instance) : null,
  };
}

/** Adds the economic value of one item to a perspective's tally. */
function attribute(
  tally: Tally,
  facts: Facts,
  it: Item,
  perspective: Perspective,
): void {
  const asked = facts.asked(`${it.kind}_owner`, it.id);
  if (!it.total) {
    tally.lack(
      label(it.kind === 'asset' ? 'asset_value' : 'debt_balance', it.id),
    );
    return;
  }
  const mine = perspective === 'individual';
  if (!asked) {
    tally.assumptions.add(
      t('questionnaire.calculations.se_atribuye_solo_a_quien', it.label),
    );
    tally.add(it.total, it.id);
  } else if (it.owner === null) {
    tally.lack(label(`${it.kind}_owner`, it.id));
  } else if (!isShared(it.owner)) {
    if (!mine || it.owner === 'a1') tally.add(it.total, it.id);
  } else if (it.allocation?.error) {
    tally.lack(`invalid_shares:${it.id}`);
  } else if (!mine && it.owner === 'shared') {
    // Shared inside the household: all of it belongs to the household.
    tally.add(it.total, it.id);
  } else {
    const people = mine ? facts.adults.slice(0, 1) : facts.adults;
    for (const adult of people) {
      tally.add(
        it.allocation?.members[adult.key] ?? null,
        label(`${it.kind}_part`, `${it.id}.${adult.key}`),
      );
    }
  }
}

/** Legal exposure: a jointly liable person can be asked for all of it. */
function exposure(facts: Facts, debts: Item[], perspective: Perspective) {
  const tally = new Tally();
  if (!Array.isArray(facts.known('debt_types'))) tally.lack('debt_types');
  for (const debt of debts) {
    if (!debt.total) {
      tally.lack(label('debt_balance', debt.id));
      continue;
    }
    if (!facts.asked('debt_owner', debt.id)) tally.add(debt.total, debt.id);
    else if (debt.owner === null) tally.lack(label('debt_owner', debt.id));
    else if (perspective === 'household') tally.add(debt.total, debt.id);
    else if (debt.owner === 'a1') tally.add(debt.total, debt.id);
    else if (isShared(debt.owner)) {
      if (!facts.asked('debt_liable', debt.id)) {
        tally.add(debt.total, debt.id);
      } else {
        const liable = facts.known('debt_liable', debt.id);
        if (!Array.isArray(liable)) {
          tally.lack(label('debt_liable', debt.id));
        } else if (liable.includes('a1')) tally.add(debt.total, debt.id);
      }
    }
  }
  return outcome(tally, 'stock');
}

/* ---- Income ---- */

export interface IncomeDetail {
  member: string;
  /** Declared regular income. Unavailable for irregular income. */
  current: Outcome;
  /** Mean of the last three months. A description, not a forecast. */
  averageThreeMonths: Outcome;
  /** Monthly equivalent of the last twelve months, if given. */
  averageTwelveMonths: Outcome;
  expected: Outcome;
  sustainable: Outcome;
}

function incomeDetail(facts: Facts, adult: Instance): IncomeDetail {
  const none = (reason: string) => unavailable(reason);
  const key = adult.key;
  const regular = facts.known('income_regularity', key) === 'regular';
  const current = new Tally();
  if (regular) addAnswer(current, facts, 'income_net', key);

  const months = irregularMonths(facts, key);
  const average = new Tally();
  if (months) {
    // Three months × 4 is an exact annual figure.
    average.add(
      {
        min: months.reduce((n, m) => n + m.min, 0) * 4,
        max: months.reduce((n, m) => n + m.max, 0) * 4,
      },
      '',
    );
    average.assumptions.add(
      t('questionnaire.calculations.media_de_tres_meses_no'),
    );
  }
  const year = amount(facts, 'income_year', key);
  const twelve = new Tally();
  if (year) twelve.add(year, '');

  const change = facts.known('income_change', key);
  const changing = change === 'up' || change === 'down';
  const next = new Tally();
  if (changing) addAnswer(next, facts, 'income_expected', key);
  const expected =
    change === 'same' && regular
      ? outcome(current, 'annual')
      : changing
        ? outcome(next, 'annual')
        : none(t('questionnaire.calculations.no_se_puede_saber_cuanto'));
  return {
    member: key,
    current: regular
      ? outcome(current, 'annual')
      : none(t('questionnaire.calculations.no_hay_un_importe_regular')),
    averageThreeMonths: months
      ? outcome(average, 'annual')
      : none(t('questionnaire.calculations.no_hay_tres_meses_completos')),
    averageTwelveMonths: year
      ? outcome(twelve, 'annual')
      : none(t('questionnaire.calculations.no_se_han_dado_los')),
    expected,
    sustainable: none(
      t('questionnaire.calculations.no_hay_un_criterio_aprobado'),
    ),
  };
}

/** Largest single person's part of household income, in basis points. */
function concentration(facts: Facts): Outcome {
  const total = tallyIncome(facts, 'household');
  return derive([total], () => {
    if (total.min <= 0)
      return t('questionnaire.calculations.no_hay_ingresos_con_los');
    const parts = facts.adults.map((a) => {
      const own = adultIncome(facts, a);
      return {
        min: ratio(own.min, own.min + (total.max - own.max), 10_000),
        max: ratio(own.max, own.max + (total.min - own.min), 10_000),
      };
    });
    return {
      min: Math.max(...parts.map((p) => p.min)),
      max: Math.max(...parts.map((p) => p.max)),
    };
  });
}

/* ---- Expenses ---- */

function classified(facts: Facts, perspective: Perspective) {
  const essential = new Tally();
  const other = new Tally();
  const chosen = facts.known('exp_essential');
  if (perspective === 'individual' && isSplit(facts)) {
    essential.lack('contribution_not_classified');
    other.lack('contribution_not_classified');
  } else if (!Array.isArray(chosen)) {
    essential.lack('exp_essential');
    other.lack('exp_essential');
  } else {
    for (const id of categories(facts)) {
      const target = (chosen as string[]).includes(id) ? essential : other;
      addAnswer(target, facts, `exp_${id}`);
    }
    for (const tally of [essential, other]) {
      tally.assumptions.add(
        t('questionnaire.calculations.los_gastos_anuales_o_imprevistos'),
      );
    }
    if (isSplit(facts)) {
      for (const { key } of facts.adults) {
        const all = annual(facts, 'exp_personal', key);
        const part = annual(facts, 'exp_personal_essential', key);
        if (all && part && part.min > all.max) {
          // More essential than spent: neither figure can be used.
          essential.lack(label('invalid_essential', key));
          other.lack(label('invalid_essential', key));
          continue;
        }
        essential.add(part, label('exp_personal_essential', key));
        other.add(
          all && part
            ? {
                min: Math.max(0, all.min - part.max),
                max: all.max - part.min,
              }
            : null,
          label('exp_personal', key),
        );
      }
    }
  }
  return { essential, other };
}

/* ---- Liquidity and net worth ---- */

function cashTallies(facts: Facts, perspective: Perspective) {
  const own = perspective === 'individual' && isSplit(facts);
  const held = new Tally();
  addAnswer(held, facts, own ? 'cash_own' : 'cash', undefined, amount);

  const restricted = new Tally();
  const answer = facts.known('restricted');
  if (answer === 'yes') {
    addAnswer(
      restricted,
      facts,
      own ? 'restricted_own' : 'restricted_amount',
      undefined,
      amount,
    );
  } else if (answer !== 'no') restricted.lack('restricted');

  // Joint money is reported apart and never attributed to one person.
  const joint = new Tally();
  if (perspective === 'individual') {
    addOptional(joint, facts, 'cash_joint', undefined, amount);
  }
  return { held, restricted, joint };
}

/**
 * Results for one perspective. Money is integer cents: monthly for flows,
 * as-is for balances. Ratios and coverage use the units noted below.
 */
export interface View {
  income: Outcome;
  expenses: Outcome;
  essentialExpenses: Outcome;
  nonEssentialExpenses: Outcome;
  /** Monthly equivalent of annual and irregular spending. */
  irregularExpenses: Outcome;
  debtService: Outcome;
  /** Income − expenses − debt instalments. */
  cashFlow: Outcome;
  /** Basis points of income. */
  debtServiceRatio: Outcome;
  debtExposure: Outcome;
  debtBalance: Outcome;
  availableCash: Outcome;
  restrictedCash: Outcome;
  jointCash: Outcome;
  termDeposits: Outcome;
  /** Hundredths of a month of essential expenses covered. */
  essentialCoverage: Outcome;
  essentialAndDebtCoverage: Outcome;
  assets: Outcome;
  liabilities: Outcome;
  netWorth: Outcome;
}

/**
 * Ratios and differences are ranges: the low end pairs the least favourable
 * figures and the high end the most favourable ones.
 */
function view(facts: Facts, items: Item[], perspective: Perspective): View {
  const inc = tallyIncome(facts, perspective);
  const exp = tallyExpenses(facts, perspective);
  const pay = tallyPayments(facts, perspective);
  const { essential, other } = classified(facts, perspective);
  const { held, restricted, joint } = cashTallies(facts, perspective);
  const debts = items.filter((i) => i.kind === 'debt');
  const assetItems = items.filter((i) => i.kind === 'asset');

  const irregular = new Tally();
  if (perspective === 'household' || !isSplit(facts)) {
    addAnswer(irregular, facts, 'exp_annual');
  } else irregular.lack('contribution_not_classified');

  const balance = new Tally();
  if (!Array.isArray(facts.known('debt_types'))) balance.lack('debt_types');
  for (const debt of debts) attribute(balance, facts, debt, perspective);

  const deposits = new Tally();
  const assets = new Tally();
  assets.merge(held);
  if (!Array.isArray(facts.known('asset_types'))) {
    assets.lack('asset_types');
    deposits.lack('asset_types');
  }
  for (const asset of assetItems) {
    attribute(assets, facts, asset, perspective);
    if (asset.type === 'term_deposit') {
      attribute(deposits, facts, asset, perspective);
    }
  }
  if (joint.max > 0 || joint.missing.length) {
    assets.lack('cash_joint_attribution');
  }

  const liabilities = new Tally();
  liabilities.merge(balance);
  const otherId =
    perspective === 'individual' && isSplit(facts)
      ? 'other_liabilities_own'
      : 'other_liabilities';
  // "Nothing else owed" for the household means nothing owed by anyone.
  const nothing = amount(facts, 'other_liabilities')?.max === 0;
  if (!nothing) addAnswer(liabilities, facts, otherId, undefined, amount);

  const excess = t('questionnaire.calculations.lo_no_disponible_supera_el');
  const available = () =>
    derive([held, restricted], (h, r) => {
      if (r!.min > h!.max) return excess;
      const value = difference(h!, r!);
      return { min: Math.max(0, value.min), max: Math.max(0, value.max) };
    });
  const coverage = (withDebt: boolean) => {
    const need = withDebt ? [essential, pay] : [essential];
    return derive([held, restricted, ...need], (h, r, e, p) => {
      const low = e!.min + (p?.min ?? 0);
      const high = e!.max + (p?.max ?? 0);
      if (r!.min > h!.max) return excess;
      if (low <= 0)
        return t('questionnaire.calculations.no_hay_gasto_esencial_que');
      const cash = difference(h!, r!);
      // Needs are annual cents: ×12 gives months, ×100 keeps hundredths.
      return {
        min: ratio(Math.max(0, cash.min), high, 1200),
        max: ratio(Math.max(0, cash.max), low, 1200),
      };
    });
  };

  return {
    income: outcome(inc, 'annual'),
    expenses: outcome(exp, 'annual'),
    essentialExpenses: outcome(essential, 'annual'),
    nonEssentialExpenses: outcome(other, 'annual'),
    irregularExpenses: outcome(irregular, 'annual'),
    debtService: outcome(pay, 'annual'),
    cashFlow: derive([inc, exp, pay], (i, e, p) => {
      const out = { min: e!.min + p!.min, max: e!.max + p!.max };
      const flow = difference(i!, out);
      return {
        min: monthlyFromAnnual(flow.min),
        max: monthlyFromAnnual(flow.max),
      };
    }),
    debtServiceRatio: derive([inc, pay], (i, p) =>
      i!.min > 0
        ? {
            min: ratio(p!.min, i!.max, 10_000),
            max: ratio(p!.max, i!.min, 10_000),
          }
        : t('questionnaire.calculations.sin_ingresos_seguros_no_hay'),
    ),
    debtExposure: exposure(facts, debts, perspective),
    debtBalance: outcome(balance, 'stock'),
    availableCash: available(),
    restrictedCash: outcome(restricted, 'stock'),
    jointCash: outcome(joint, 'stock'),
    termDeposits: outcome(deposits, 'stock'),
    essentialCoverage: coverage(false),
    essentialAndDebtCoverage: coverage(true),
    assets: outcome(assets, 'stock'),
    liabilities: outcome(liabilities, 'stock'),
    netWorth: derive([assets, liabilities], (a, l) => difference(a!, l!)),
  };
}

export interface Calculation {
  individual: View | null;
  household: (View & { incomeConcentration: Outcome }) | null;
  incomes: IncomeDetail[];
  /** Each asset and debt once, with who it is attributed to. */
  items: Item[];
  /** Null when the number of dependants is not known. */
  dependants: number | null;
}

/** P02 entry point. Rules: docs/METHODOLOGY.md. */
export function calculate(facts: Facts): Calculation {
  const items = [
    ...facts.assets.map((a) => item(facts, 'asset', a)),
    ...facts.debts.map((d) => item(facts, 'debt', d)),
  ];
  return {
    individual:
      facts.mode === 'household' ? null : view(facts, items, 'individual'),
    household:
      facts.mode === 'personal'
        ? null
        : {
            ...view(facts, items, 'household'),
            incomeConcentration: concentration(facts),
          },
    incomes: facts.adults.map((a) => incomeDetail(facts, a)),
    items,
    dependants:
      typeof facts.known('dependants') === 'string'
        ? facts.dependants.length
        : null,
  };
}
