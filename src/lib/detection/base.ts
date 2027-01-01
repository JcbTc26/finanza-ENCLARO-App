import { intlTag } from '../i18n/locale';
import { t } from '../i18n';
import type { Perspective } from '../assessment';
import {
  calculate,
  type Calculation,
  type Outcome,
  type View,
} from '../questionnaire/calculations';
import type { Questionnaire } from '../questionnaire/engine';
import {
  formatEuros,
  type MoneyInput,
  type Range,
} from '../questionnaire/money';
import { adultIncome, amount, settledCard } from '../questionnaire/totals';
import type { Instance } from '../questionnaire/types';
import type { Confidence, Finding } from './types';

/**
 * Names the money behind a finding's amount. A problem can carry the amounts of
 * related findings, and an unnamed one reads as the cost of its title (QA-05).
 */
export function impactLabel(finding: {
  rule: string;
  evidence: { label: string }[];
}): string {
  if (finding.rule === 'spending.affordability')
    return t(
      'impact.optional_spending',
      finding.evidence.map((e) => e.label.toLowerCase()).join(', '),
    );
  if (finding.rule.startsWith('subscriptions.'))
    return t('impact.subscriptions');
  if (finding.rule === 'spending.small_recurring')
    return t('impact.small_spending');
  if (finding.rule.startsWith('vehicle.')) return t('impact.vehicle');
  return t('impact.other');
}

export const euros = ({ min, max }: Range) =>
  min === max
    ? formatEuros(min)
    : t('detection.base.entre_y', formatEuros(min), formatEuros(max));
export const money = (cents: number) => formatEuros(cents);
export const percent = (ratio: number) =>
  t('common.percent', Math.round(ratio * 100).toLocaleString(intlTag()));
export const value = (outcome: Outcome) =>
  outcome.status === 'complete' ? outcome.value : null;
export const add = (...ranges: Range[]): Range => ({
  min: ranges.reduce((n, r) => n + r.min, 0),
  max: ranges.reduce((n, r) => n + r.max, 0),
});

/** The figures of one perspective. Null always means "not known". */
export interface Scope {
  perspective: Perspective;
  view: View;
  income: Range | null;
  flow: Range | null;
  essential: Range | null;
  debt: Range | null;
  /** Essential spending plus instalments, a month. */
  committed: Range | null;
  /**
   * The least that has to be paid: the same sum over what is known. Safe for
   * "not even this is covered", never for "this is covered".
   */
  floor: Range | null;
  cash: Range | null;
  /** A card paid in full was left out of the instalments. */
  cardExcluded: boolean;
}

export interface Draft extends Omit<
  Finding,
  | 'id'
  | 'answers'
  | 'calculations'
  | 'evidence'
  | 'missing'
  | 'context'
  | 'changes'
  | 'followUps'
  | 'impact'
  | 'sources'
  | 'severity'
  | 'confidence'
> {
  /** Catalogue ids of the answers it rests on. */
  refs: string[];
  /** Follow-up questions that would sharpen it. */
  ask?: string[];
  /** Built on income and spending totals. */
  figures?: boolean;
  member?: string;
  severity?: Finding['severity'];
  confidence?: Confidence;
  calculations?: string[];
  evidence?: Finding['evidence'];
  missing?: string[];
  context?: string[];
  personal?: string[];
  changes?: string[];
  impact?: Finding['impact'];
  sources?: Finding['sources'];
}

export const PARTIAL_ESSENTIAL = () =>
  t('detection.base.falta_parte_del_gasto_esencial');

export const CARD_EXCLUDED = () => t('detection.base.la_tarjeta_que_se_paga');

/** Short of money in every case the figures allow. */
export const short = (scope: Scope) =>
  scope.flow !== null && scope.flow.max < 0;

export type Emit = (draft: Draft) => void;

export interface Base {
  questionnaire: Questionnaire;
  result: Calculation;
  /** Individual, household or both, as the mode asks. */
  scopes: Scope[];
  /** Where shared costs are declared. */
  main: Scope;
  emit: Emit;
  /** First known answer to a catalogue question. */
  known: (id: string, key?: string) => unknown;
  amount: (id: string, key?: string) => Range | null;
  /** True when the question is part of this run. */
  asked: (id: string) => boolean;
  /** Questions behind what an outcome is missing. */
  gaps: (...outcomes: Outcome[]) => string[];
  monthlyIncome: (adult: Instance) => Range | null;
}

const base = (id: string) => id.split(':')[0]!;

function scope(
  questionnaire: Questionnaire,
  result: Calculation,
  perspective: Perspective,
): Scope {
  const { facts } = questionnaire;
  const view = result[perspective]!;
  const essential = value(view.essentialExpenses);
  const debt = value(view.debtService);
  const atLeast = (o: Outcome) =>
    o.status === 'partial' ? o.knownSubtotal : value(o);
  const essentialFloor = atLeast(view.essentialExpenses);
  return {
    perspective,
    view,
    income: value(view.income),
    flow: value(view.cashFlow),
    essential,
    debt,
    committed: essential && debt ? add(essential, debt) : null,
    floor: essentialFloor
      ? add(essentialFloor, atLeast(view.debtService) ?? { min: 0, max: 0 })
      : null,
    cash: value(view.availableCash),
    cardExcluded: facts.debts.some((d) => settledCard(facts, d)),
  };
}

/**
 * Keeps severity apart from confidence, and never lets doubtful data appear as
 * a confirmed problem.
 */
function guard(questionnaire: Questionnaire, draft: Draft): Finding {
  const { steps, active, unresolved } = questionnaire;
  const { refs, ask = [], figures, member, ...rest } = draft;
  const answers = Object.keys(active).filter(
    (id) => refs.includes(base(id)) && active[id]!.status === 'known',
  );
  const doubtful = unresolved.some((c) =>
    c.id.startsWith('deficit_') ? figures : refs.includes(base(c.fix)),
  );
  const interval = answers.some((id) => {
    const v = active[id]!;
    const input = v.status === 'known' ? (v.value as MoneyInput) : null;
    return input?.max !== undefined && input.max !== input.min;
  });
  const irregular =
    figures && answers.some((id) => base(id).startsWith('income_month'));

  let confidence = rest.confidence ?? 'high';
  if (confidence === 'high' && (interval || irregular)) confidence = 'medium';
  if (doubtful) confidence = 'low';
  const status =
    rest.status === 'problem' && confidence === 'low' ? 'warning' : rest.status;
  const scored = status === 'problem' || status === 'warning';

  return {
    calculations: [],
    evidence: [],
    missing: [],
    changes: [],
    impact: null,
    sources: [],
    ...rest,
    id: [rest.rule, rest.perspective, member].filter(Boolean).join(':'),
    status,
    severity: scored ? (rest.severity ?? 'moderate') : null,
    confidence,
    context: [
      ...(rest.context ?? []),
      ...(doubtful ? [t('detection.base.hay_datos_que_no_coinciden')] : []),
    ],
    answers,
    followUps: steps
      .filter((s) => ask.includes(s.question.id) && !active[s.id])
      .map((s) => s.id),
  };
}

/**
 * Shared reading of one assessment for every rule. All findings must go
 * through `emit`, which applies the confidence guard: doubtful data can never
 * appear as a confirmed problem.
 */
export function createBase(questionnaire: Questionnaire, out: Finding[]): Base {
  const { facts, steps } = questionnaire;
  const result = calculate(facts);
  // With a single adult both perspectives are the same figures.
  const perspectives: Perspective[] =
    facts.mode === 'personal'
      ? ['individual']
      : facts.mode === 'household'
        ? ['household']
        : facts.adults.length > 1
          ? ['individual', 'household']
          : ['individual'];
  const scopes = perspectives.map((p) => scope(questionnaire, result, p));
  return {
    questionnaire,
    result,
    scopes,
    main: scopes.at(-1)!,
    emit: (draft) => out.push(guard(questionnaire, draft)),
    known: facts.known,
    amount: (id, key) => amount(facts, id, key),
    asked: (id) => steps.some((s) => s.question.id === id),
    gaps: (...outcomes) => [
      ...new Set(
        outcomes
          .flatMap((o) => o.missing)
          .flatMap((m) => {
            const id = m.replace(/^income_month(?=:|$)/, 'income_month1');
            return steps.find((s) => s.id === id)?.text ?? [];
          }),
      ),
    ],
    monthlyIncome: (adult) => {
      const total = adultIncome(facts, adult).monthly();
      return total.missing.length ? null : { min: total.min, max: total.max };
    },
  };
}
