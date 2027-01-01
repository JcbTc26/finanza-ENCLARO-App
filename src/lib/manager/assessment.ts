/*
 * Optional reuse of the current assessment (FM-02). It only proposes lines: the
 * person sees and selects each one before anything is stored.
 *
 * Invariants: unknown answers produce nothing; a range is left for the person
 * to turn into a figure; no payment month is guessed; the optional name and
 * habit answers are never read. Debt payments come from the assessment's own
 * rule, so a card paid in full is not counted twice.
 */
import { t } from '../i18n';
import type { Perspective } from '../assessment';
import { expenseCategories } from '../questionnaire/catalog';
import {
  paymentsPerYear,
  parseAmount,
  type MoneyInput,
  type Range,
} from '../questionnaire/money';
import {
  categories,
  irregularMonths,
  isSplit,
  tallyPayments,
  type Facts,
} from '../questionnaire/totals';
import { limits, type Frequency, type Kind, type Line } from './model';

export interface Proposal {
  id: string;
  kind: Kind;
  concept: string;
  /** Null when the person has to choose within `range`. */
  amount: number | null;
  range?: Range;
  frequency: Frequency;
  /** Only for the assessment's expense categories. */
  category?: string;
}

const frequencyOf: Record<string, Frequency> = {
  weekly: 'weekly',
  fortnightly: 'fortnightly',
  monthly: 'monthly',
  quarterly: 'quarterly',
  semiannual: 'halfYearly',
  annual: 'yearly',
};

/** A declared amount with its own periodicity. */
function declared(
  id: string,
  kind: Kind,
  concept: string,
  value: unknown,
): Proposal[] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return [];
  const input = value as MoneyInput;
  const min = parseAmount(input.min);
  const max = input.max === undefined ? min : parseAmount(input.max);
  if (min === null || max === null || max < min) return [];
  let frequency =
    input.period === 'pays14' && kind === 'income'
      ? 'pays14'
      : frequencyOf[input.period ?? 'monthly'];
  let scale = 1;
  // Other numbers of payments a year are kept exact as one yearly figure.
  if (!frequency) {
    const times = paymentsPerYear(input);
    if (!times) return [];
    frequency = 'yearly';
    scale = times;
  }
  const range = { min: min * scale, max: max * scale };
  return max === 0
    ? []
    : [
        {
          id,
          kind,
          concept,
          frequency,
          amount: range.min === range.max ? range.min : null,
          ...(range.min !== range.max && { range }),
        },
      ];
}

const categoryName = (id: string) => {
  const name = String(
    expenseCategories.find(([key]) => key === id)?.[1] ?? id,
  ).split(' (')[0]!;
  return name.charAt(0).toUpperCase() + name.slice(1);
};

/**
 * Id of the line a proposal creates. Proposal ids do not depend on the
 * language, so a renamed or translated line is still recognised. Debt keys
 * only mean something within one assessment, so debt ids are made unique.
 */
export const lineId = (p: Proposal) =>
  p.kind === 'debt'
    ? `import:${p.id}:${crypto.randomUUID()}`.slice(0, 64)
    : `import:${p.id}`.slice(0, 64);

const normal = (text: string) => text.trim().toLocaleLowerCase('es');

/**
 * Whether copying this proposal would duplicate a line still in force: the same
 * kind and concept, or the line an earlier copy created. An ended line does not
 * count. A debt is only recognised after a language change if its amount is the
 * same.
 */
export function isImported(
  lines: readonly Line[],
  p: Proposal,
  month: string,
): boolean {
  return lines.some((line) => {
    if (line.endsIn && line.endsIn < month) return false;
    if (line.kind !== p.kind) return false;
    if (normal(line.concept) === normal(p.concept)) return true;
    return p.kind === 'debt'
      ? line.id.startsWith(`import:${p.id}:`) && line.amount === p.amount
      : line.id === lineId(p);
  });
}

export function proposals(facts: Facts, perspective: Perspective): Proposal[] {
  const own = perspective === 'individual' && isSplit(facts);
  const list: Proposal[] = [];
  const people =
    perspective === 'individual' ? facts.adults.slice(0, 1) : facts.adults;

  for (const adult of people) {
    const who = adult.self ? '' : ` (${adult.label})`;
    const concept = t('manager.import.income') + who;
    if (facts.known('income_has', adult.key) !== 'yes') continue;
    if (facts.known('income_regularity', adult.key) === 'irregular') {
      const months = irregularMonths(facts, adult.key);
      if (months) {
        const range = {
          min: Math.min(...months.map((m) => m.min)),
          max: Math.max(...months.map((m) => m.max)),
        };
        list.push({
          id: `income:${adult.key}`,
          kind: 'income',
          concept,
          frequency: 'monthly',
          amount: range.min === range.max ? range.min : null,
          ...(range.min !== range.max && { range }),
        });
      }
    } else {
      list.push(
        ...declared(
          `income:${adult.key}`,
          'income',
          concept,
          facts.known('income_net', adult.key),
        ),
      );
    }
    list.push(
      ...declared(
        `extra:${adult.key}`,
        'income',
        t('manager.import.extra') + who,
        facts.known('income_extra', adult.key),
      ),
    );
  }

  const personal = (key: string, label: string) =>
    declared(
      `personal:${key}`,
      'expense',
      label,
      facts.known('exp_personal', key),
    );
  if (own) {
    list.push(...personal('a1', t('manager.import.own')));
    list.push(
      ...declared(
        'contribution',
        'expense',
        t('manager.import.contribution'),
        facts.known('exp_contribution'),
      ),
    );
  } else {
    for (const id of categories(facts)) {
      const name = categoryName(id);
      list.push(
        ...declared(`exp:${id}`, 'expense', name, facts.known(`exp_${id}`)).map(
          (p) => ({ ...p, category: name.slice(0, limits.category) }),
        ),
      );
    }
    list.push(
      ...declared(
        'annual',
        'expense',
        t('manager.import.annual'),
        facts.known('exp_annual'),
      ),
    );
    if (isSplit(facts)) {
      for (const adult of facts.adults) {
        list.push(
          ...personal(
            adult.key,
            adult.self
              ? t('manager.import.own')
              : t('manager.import.own_of', adult.label),
          ),
        );
      }
    }
  }

  for (const debt of facts.debts) {
    const paid = tallyPayments({ ...facts, debts: [debt] }, perspective);
    const { min, max } = paid.monthly();
    // `debt_types` is about the whole list, not this debt.
    const unknown = paid.missing.some((m) => m !== 'debt_types');
    if (unknown || max === 0) continue;
    list.push({
      id: `debt:${debt.key}`,
      kind: 'debt',
      concept: debt.label,
      frequency: 'monthly',
      amount: min === max ? min : null,
      ...(min !== max && { range: { min, max } }),
    });
  }
  return list;
}
