import type { Questionnaire } from '../questionnaire/engine';
import { createBase } from './base';
import { budget } from './budget';
import { housing, smallSpending, subscriptions, vehicle } from './costs';
import { debt, liquidity } from './debt';
import { household, income } from './people';
import { spending } from './spending';
import type { Confidence, Finding, Severity, Status } from './types';

const statuses: Status[] = ['problem', 'warning', 'insufficient', 'context'];
const severities: (Severity | null)[] = ['critical', 'high', 'moderate', null];
const confidences: Confidence[] = ['high', 'medium', 'low'];

/**
 * Order between findings of equal status and severity: essential spending,
 * missed payments, negative margin, lack of cash, then size of the effect and
 * how soon it bites. Anything unlisted goes last.
 */
export const order = [
  'budget.essentials_uncovered',
  'housing.compromises_essentials',
  'debt.arrears',
  'debt.overdue_bills',
  'budget.deficit',
  'liquidity.cannot_cover_shortfall',
  'household.individual_vulnerability',
  'debt.credit_for_essentials',
  'debt.revolving',
  'income.low_period',
  'income.expected_drop',
  'liquidity.low_buffer',
  'debt.high_burden',
  'household.single_income_dependency',
  'vehicle.compromises_budget',
  'housing.high_effort',
  'budget.possible_deficit',
  'debt.cash_advance',
  'household.member_shortfall',
  'budget.no_saving',
  'subscriptions.unused_or_duplicate',
  'spending.small_recurring',
  'spending.affordability',
];
const place = (rule: string) => {
  const at = order.indexOf(rule);
  return at < 0 ? order.length : at;
};

/**
 * Deterministic detection over one set of answers. It reads P02 results and the
 * declared facts; it scores nothing and recommends nothing.
 */
export function detect(questionnaire: Questionnaire): Finding[] {
  const found: Finding[] = [];
  const base = createBase(questionnaire, found);
  for (const rule of [
    budget,
    debt,
    liquidity,
    housing,
    vehicle,
    smallSpending,
    subscriptions,
    income,
    household,
  ]) {
    rule(base);
  }
  // Last: affordability is read from everything found before it.
  spending(base, found);
  return found.sort(
    (a, b) =>
      statuses.indexOf(a.status) - statuses.indexOf(b.status) ||
      severities.indexOf(a.severity) - severities.indexOf(b.severity) ||
      place(a.rule) - place(b.rule) ||
      confidences.indexOf(a.confidence) - confidences.indexOf(b.confidence),
  );
}
