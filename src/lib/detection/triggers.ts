import type { Perspective } from '../assessment';
import { calculate } from '../questionnaire/calculations';
import {
  amount,
  income,
  tallyPayments,
  type Facts,
} from '../questionnaire/totals';
import { screening } from './sources';

/** A line of investigation. Each one has its own follow-up questions. */
export type Topic =
  | 'housing'
  | 'vehicle'
  | 'small'
  | 'subscriptions'
  | 'card'
  | 'buffer'
  | 'season';

/** The household view when there is one: that is where costs are declared. */
export const mainPerspective = (facts: Facts): Perspective =>
  facts.mode === 'personal' ? 'individual' : 'household';

export const mortgagePayments = (
  facts: Facts,
  perspective = mainPerspective(facts),
) =>
  tallyPayments(
    { ...facts, debts: facts.debts.filter((d) => d.type === 'mortgage') },
    perspective,
  ).monthly();

/**
 * What is worth asking about. Only essential answers are read, so a follow-up
 * answer can never make further questions appear before the one on screen.
 */
export function investigations(
  facts: Facts,
  strain: boolean,
): ReadonlySet<Topic> {
  const topics = new Set<Topic>();
  const perspective = mainPerspective(facts);
  if (strain) {
    topics.add('vehicle').add('small').add('card').add('housing');
  }

  const earned = income(facts, perspective);
  const rent = amount(facts, 'exp_housing');
  const mortgage = mortgagePayments(facts);
  const housing = Math.max(rent?.min ?? 0, mortgage.min);
  if (
    earned.missing.length === 0 &&
    housing > screening.housingEffort * earned.max
  ) {
    topics.add('housing');
  }

  if ((amount(facts, 'exp_subscriptions')?.max ?? 0) > 0) {
    topics.add('subscriptions');
  }

  const view = calculate(facts)[perspective]!;
  const { availableCash, essentialExpenses, debtService } = view;
  if (
    availableCash.status === 'complete' &&
    essentialExpenses.status === 'complete' &&
    debtService.status === 'complete' &&
    availableCash.value.max <
      screening.bufferMonths *
        (essentialExpenses.value.min + debtService.value.min)
  ) {
    topics.add('buffer');
  }

  if (
    facts.adults.some(
      (a) =>
        facts.known('income_regularity', a.key) === 'irregular' ||
        ['temporary', 'self'].includes(
          facts.known('employment', a.key) as string,
        ),
    )
  ) {
    topics.add('season');
  }
  return topics;
}
