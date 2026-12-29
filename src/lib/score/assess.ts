import { createBase, type Scope } from '../detection/base';
import type { Finding } from '../detection/types';
import type { Calculation } from '../questionnaire/calculations';
import type { Questionnaire } from '../questionnaire/engine';
import type { Range } from '../questionnaire/money';
import { isDeclared } from '../diagnosis/context';
import { distressSignal } from '../diagnosis/upcoming';
import { PARAMS, scoreFrom, type Score, type ScoreInputs } from './score';

/*
 * P06.2: reads the existing pipeline. It changes none of it, and reads no
 * habit, preference or perception: only figures and reported facts.
 */
export interface ScoreSource {
  questionnaire: Questionnaire;
  calculation: Calculation;
  findings: Finding[];
}

export interface TracedScore extends Score {
  /** Calculations and answers it rests on. */
  refs: string[];
}

const REFS = [
  'income_',
  'exp_',
  'debt_payment',
  'debt_arrears',
  'other_overdue',
  'cash',
  'restricted',
  'season_',
  'upcoming',
  'distress',
];

export function inputsFor(source: ScoreSource, scope: Scope): ScoreInputs {
  const { questionnaire, calculation, findings } = source;
  const base = createBase(questionnaire, []);
  const { facts } = questionnaire;
  const { perspective } = scope;
  const people =
    perspective === 'individual' ? facts.adults.slice(0, 1) : facts.adults;
  const doubts = new Set<string>();
  const blocked: string[] = [];

  let typical = scope.income;
  let lowest: Range | null = scope.income;
  let varies = false;
  let unknownLow = false;
  for (const adult of people) {
    const observed = base.monthlyIncome(adult);
    const irregular =
      base.known('income_regularity', adult.key) === 'irregular';
    const season = base.known('season_low', adult.key) === 'yes';
    const drop = base.known('income_change', adult.key) === 'down';
    if (!irregular && !season && !drop) continue;
    varies = true;
    if (!observed || !typical || !lowest) continue;
    const average = calculation.incomes.find(
      (i) => i.member === adult.key,
    )?.averageThreeMonths;
    if (irregular && average?.status === 'complete') {
      typical = {
        min: typical.min - observed.min + average.value.min,
        max: typical.max - observed.max + average.value.max,
      };
      doubts.add('irregular_income');
    }
    const lows = [
      ...(season ? [base.amount('season_income', adult.key)] : []),
      ...(drop ? [base.amount('income_expected', adult.key)] : []),
    ];
    if (lows.some((l) => l === null)) unknownLow = true;
    const worst = [observed, ...lows.flatMap((l) => l ?? [])];
    lowest = {
      min: lowest.min - observed.min + Math.min(...worst.map((w) => w.min)),
      max: lowest.max - observed.max + Math.min(...worst.map((w) => w.max)),
    };
  }

  const view = calculation[perspective]!;
  const out =
    view.expenses.status === 'complete' &&
    view.debtService.status === 'complete'
      ? {
          min: view.expenses.value.min + view.debtService.value.min,
          max: view.expenses.value.max + view.debtService.value.max,
        }
      : null;
  // A card whose payment is not described stays counted: it may repeat spending.
  const unclear = facts.debts.some(
    (d) => d.type === 'credit_card' && !base.known('card_payment', d.key),
  );
  if (unclear) doubts.add('card_unknown');
  // Asked of the main perspective only; without it the cushion is overstated.
  const upcoming =
    perspective === base.main.perspective
      ? (base.amount('upcoming') ?? 'unknown')
      : null;
  const figures = [typical, out, scope.cash];
  if (figures.some((r) => r && r.min !== r.max)) doubts.add('ranges');

  // Doubts about declared resilience never touch the figures (D3).
  const contradicted = questionnaire.unresolved.some(
    (c) =>
      !isDeclared(c.id) &&
      (c.perspective === perspective || c.perspective === 'data'),
  );
  if (contradicted) blocked.push('inconsistent_figures');
  const cover = base.known('deficit_cover');
  if (Array.isArray(cover) && cover.includes('estimate')) {
    blocked.push('inconsistent_figures');
  }

  const late =
    findings.some(
      (f) =>
        f.perspective === perspective &&
        (f.rule === 'debt.arrears' || f.rule === 'debt.overdue_bills') &&
        (f.status === 'problem' || f.status === 'warning'),
    ) ||
    (Array.isArray(cover) && cover.includes('unpaid'));
  const answered = [
    base.known('other_overdue'),
    ...facts.debts.map((d) => base.known('debt_arrears', d.key)),
  ].every((a) => a === 'yes' || a === 'no');

  return {
    perspective,
    income: typical,
    outgoings: out,
    instalments: scope.debt,
    committed: scope.committed,
    cash: scope.cash,
    lowestIncome: !varies ? null : unknownLow || !lowest ? 'unknown' : lowest,
    upcoming,
    arrears: late ? true : answered ? false : null,
    distress: distressSignal(questionnaire)?.perspective === perspective,
    doubts: [...doubts],
    blocked: [...new Set(blocked)],
  };
}

/** One score per perspective: a person and a home are never merged. */
export function scoreAssessment(
  source: ScoreSource,
  params = PARAMS,
): TracedScore[] {
  const { questionnaire } = source;
  const several = questionnaire.facts.adults.length > 1;
  return createBase(questionnaire, []).scopes.map((scope) => {
    const result = scoreFrom(inputsFor(source, scope), params);
    return {
      ...result,
      // Said for every home with several adults, whatever their figures: a
      // warning that depended on them would reveal them.
      limitations:
        scope.perspective === 'household' && several
          ? [...result.limitations, 'members_not_assessed' as const]
          : result.limitations,
      refs: [
        ...[
          'income',
          'expenses',
          'debtService',
          'essentialExpenses',
          'availableCash',
        ].map((n) => `calc:${scope.perspective}.${n}`),
        ...Object.keys(questionnaire.active)
          .filter((id) => REFS.some((r) => id.startsWith(r)))
          .map((id) => `answer:${id}`),
      ],
    };
  });
}
