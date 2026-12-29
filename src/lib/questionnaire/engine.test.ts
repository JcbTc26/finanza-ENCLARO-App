import { describe, expect, it } from 'vitest';
import type { Answer, AssessmentMode } from '../assessment';
import { debtBalance, expenses, income, payments } from './analysis';
import { blocks } from './catalog';
import {
  buildQuestionnaire,
  completeness,
  nextStepId,
  SUMMARY,
  validate,
} from './engine';
import { formatEuros, normalizeMoney, parseAmount, toMonthly } from './money';
import type { Answers, RawValue } from './types';

const k = (value: RawValue): Answer<RawValue> => ({ status: 'known', value });
const eur = (min: string, period?: 'monthly' | 'annual' | 'pays14') =>
  k({ min, ...(period && { period }) });
const month = (min: string) => eur(min, 'monthly');
const unknown: Answer<RawValue> = { status: 'unknown' };
const declined: Answer<RawValue> = { status: 'declined' };
const ids = (mode: AssessmentMode, answers: Answers = {}) =>
  buildQuestionnaire(mode, answers).steps.map((s) => s.id);
const asked = (mode: AssessmentMode, answers: Answers, id: string) =>
  ids(mode, answers).includes(id);
const found = (mode: AssessmentMode, answers: Answers) =>
  buildQuestionnaire(mode, answers).contradictions.map((c) => c.id);

const facts = (mode: AssessmentMode, answers: Answers) =>
  buildQuestionnaire(mode, answers).facts;

const sharedExpenses: Answers = {
  exp_housing: month('800'),
  exp_utilities: month('200'),
  exp_food: month('400'),
  exp_transport: month('100'),
  exp_health: month('0'),
  exp_education: month('0'),
  exp_subscriptions: month('0'),
  exp_leisure: month('0'),
  exp_other: month('0'),
  exp_annual: eur('1200', 'annual'),
};
const salary = (key: string, amount: string): Answers => ({
  [`income_has:${key}`]: k('yes'),
  [`income_regularity:${key}`]: k('regular'),
  [`income_net:${key}`]: month(amount),
});
const couple: Answers = {
  living: k('partner'),
  adults: k('2'),
  dependants: k('0'),
  ...salary('a1', '2000'),
  ...salary('a2', '1000'),
  ...sharedExpenses,
  'exp_personal:a1': month('300'),
  'exp_personal:a2': month('200'),
  exp_contribution: month('900'),
};

describe('money', () => {
  it('reads Spanish amounts and keeps zero valid', () => {
    expect(parseAmount('1.234,56 €')).toBe(123_456);
    expect(parseAmount('1.250')).toBe(125_000);
    expect(parseAmount('12.50')).toBe(1250);
    expect(parseAmount('0')).toBe(0);
    for (const bad of ['', '-5', 'mil', '1,2,3', '12,345']) {
      expect(parseAmount(bad)).toBeNull();
    }
    expect(formatEuros(125_000)).toContain('1.250,00');
  });

  it('converts to monthly without changing the original', () => {
    const input = { min: '1400', period: 'pays14' as const };
    expect(normalizeMoney(input)?.min).toBe(163_333);
    expect(toMonthly(1200, 'annual')).toBe(100);
    expect(input.min).toBe('1400');
    expect(normalizeMoney({ min: '10', max: '5' })).toBeNull();
  });
});

describe('modes and applicability', () => {
  it('asks household questions only when they apply', () => {
    expect(asked('personal', {}, 'adults')).toBe(false);
    expect(asked('household', {}, 'adults')).toBe(true);
    expect(asked('combined', {}, 'adults')).toBe(true);
    expect(asked('personal', couple, 'exp_contribution')).toBe(false);
    expect(asked('household', couple, 'exp_contribution')).toBe(false);
    expect(asked('combined', couple, 'exp_contribution')).toBe(true);
    expect(asked('household', couple, 'exp_personal:a2')).toBe(true);
  });

  it('collects each datum once in combined mode', () => {
    const list = ids('combined', couple);
    expect(new Set(list).size).toBe(list.length);
    expect(list.filter((id) => id.startsWith('exp_food'))).toEqual([
      'exp_food',
    ]);
    expect(list.filter((id) => id.startsWith('income_net'))).toEqual([
      'income_net:a1',
      'income_net:a2',
    ]);
  });

  it('uses anonymous labels', () => {
    const { steps } = buildQuestionnaire('household', {
      adults: k('2'),
      dependants: k('1'),
    });
    const labels = new Set(steps.map((s) => s.instance.label));
    for (const label of ['Adulto A', 'Adulto B', 'Dependiente 1']) {
      expect(labels).toContain(label);
    }
  });

  it('has unique question ids', () => {
    const all = blocks.flatMap((b) => b.questions.map((q) => q.id));
    expect(new Set(all).size).toBe(all.length);
  });
});

describe('branches', () => {
  it('skips debt detail without debt', () => {
    const list = ids('personal', { debt_types: k(['none']) });
    expect(list.filter((id) => id.startsWith('debt_balance'))).toEqual([]);
    expect(list).not.toContain('credit_compare');
  });

  it('asks about a credit card balance, payment and settlement', () => {
    const list = ids('personal', { debt_types: k(['credit_card']) });
    for (const id of ['debt_balance', 'debt_payment', 'card_payment']) {
      expect(list).toContain(`${id}:credit_card-1`);
    }
    expect(
      asked(
        'personal',
        { debt_types: k(['mortgage']) },
        'card_payment:mortgage-1',
      ),
    ).toBe(false);
  });

  it('follows credit used for essentials', () => {
    expect(asked('personal', {}, 'credit_amount')).toBe(false);
    const answers = { credit_essentials: k('monthly') };
    expect(asked('personal', answers, 'credit_amount')).toBe(true);
    expect(asked('personal', answers, 'credit_cause')).toBe(true);
  });

  it('asks three months for irregular income and uses their range', () => {
    const answers: Answers = {
      'income_has:a1': k('yes'),
      'income_regularity:a1': k('irregular'),
      'income_month1:a1': eur('0'),
      'income_month2:a1': eur('900'),
      'income_month3:a1': eur('1500'),
    };
    expect(asked('personal', answers, 'income_month3:a1')).toBe(true);
    expect(asked('personal', answers, 'income_net:a1')).toBe(false);
    expect(income(facts('personal', answers), 'individual')).toEqual({
      min: 0,
      max: 150_000,
      missing: [],
    });
  });

  it('asks about dependants and care costs only when there are some', () => {
    expect(asked('personal', { dependants: k('0') }, 'dependant_duties')).toBe(
      false,
    );
    expect(asked('personal', { dependants: k('2') }, 'dependant_duties')).toBe(
      true,
    );
    expect(asked('personal', { dependants: k('2') }, 'exp_care')).toBe(true);
  });

  it('investigates a single earner only when it is confirmed', () => {
    const base: Answers = { adults: k('2'), 'income_has:a1': k('yes') };
    expect(
      asked(
        'household',
        { ...base, 'income_has:a2': k('no') },
        'earner_backup',
      ),
    ).toBe(true);
    expect(
      asked(
        'household',
        { ...base, 'income_has:a2': unknown },
        'earner_backup',
      ),
    ).toBe(false);
  });

  it('ignores answers from branches that no longer apply', () => {
    const answers: Answers = {
      debt_types: k(['none']),
      'debt_balance:credit_card-1': eur('900'),
    };
    const { active } = buildQuestionnaire('personal', answers);
    expect(active['debt_balance:credit_card-1']).toBeUndefined();
  });
});

describe('aggregation', () => {
  it('adds household income and expenses without equal splits', () => {
    const all = facts('combined', couple);
    expect(income(all, 'individual').min).toBe(200_000);
    expect(income(all, 'household').min).toBe(300_000);
    // 1.500 compartidos + 100 de anuales + 300 y 200 personales
    expect(expenses(all, 'household').min).toBe(210_000);
    // Lo propio más lo que aporta, nunca la mitad del total
    expect(expenses(all, 'individual').min).toBe(120_000);
  });

  const loan: Answers = {
    ...couple,
    debt_types: k(['personal_loan', 'credit_card']),
    'debt_balance:personal_loan-1': eur('6000'),
    'debt_payment:personal_loan-1': month('200'),
    'debt_owner:personal_loan-1': k('shared'),
    'debt_payer:personal_loan-1': k('shared_home'),
    'debt_balance:credit_card-1': eur('500'),
    'debt_payment:credit_card-1': month('50'),
    'debt_owner:credit_card-1': k('a2'),
    'debt_payer:credit_card-1': k('a2'),
  };

  it('keeps shared and individual debts apart', () => {
    const all = facts('combined', loan);
    expect(payments(all, 'household').min).toBe(25_000);
    expect(debtBalance(all).min).toBe(650_000);
    // Your part of the shared loan is unknown until you give it.
    expect(payments(all, 'individual')).toMatchObject({
      min: 0,
      missing: ['debt_share:personal_loan-1'],
    });
    const shared = facts('combined', {
      ...loan,
      'debt_share:personal_loan-1': month('120'),
    });
    expect(payments(shared, 'individual').min).toBe(12_000);
  });

  it('does not guess who pays a debt', () => {
    const answers = { ...loan, 'debt_payer:credit_card-1': unknown };
    expect(
      payments(facts('combined', answers), 'individual').missing,
    ).toContain('debt_payer:credit_card-1');
  });

  it('never treats unknown or declined as zero', () => {
    for (const answer of [unknown, declined]) {
      const answers = { ...couple, 'income_net:a2': answer };
      const total = income(facts('household', answers), 'household');
      expect(total.missing).toContain('income_net:a2');
    }
    expect(payments(facts('personal', {}), 'individual').missing).toContain(
      'debt_types',
    );
  });
});

describe('consistency checks', () => {
  const poor: Answers = { ...couple, ...salary('a1', '500') };

  it('asks how a certain deficit is covered', () => {
    expect(found('household', poor)).toContain('deficit_household');
    expect(ids('household', poor)).toContain('deficit_cover');
    expect(found('household', couple)).toEqual([]);
  });

  it('does not flag a deficit while income is uncertain', () => {
    for (const answers of [
      { ...poor, 'income_net:a2': unknown },
      { ...poor, 'income_extra:a1': declined },
    ]) {
      expect(found('household', answers)).toEqual([]);
    }
  });

  it('keeps an unreliable mark until the figures are explained', () => {
    const answers = { ...couple, saving_monthly: month('2000') };
    const first = buildQuestionnaire('household', answers);
    const [issue] = first.unresolved;
    expect(issue?.id).toBe('saving_household');
    const explained = {
      ...answers,
      clarify_saving_household: k(['explained', issue!.signature]),
    };
    expect(buildQuestionnaire('household', explained).unresolved).toEqual([]);
    // Changing a compared figure expires the explanation.
    const changed = { ...explained, saving_monthly: month('2500') };
    expect(buildQuestionnaire('household', changed).unresolved).toHaveLength(1);
  });

  it.each<[string, Answers, string]>([
    [
      'payment above balance',
      {
        debt_types: k(['deferred']),
        'debt_balance:deferred-1': eur('20'),
        'debt_payment:deferred-1': month('50'),
      },
      'overpayment_deferred-1',
    ],
    [
      'balance without payment or arrears',
      {
        debt_types: k(['deferred']),
        'debt_balance:deferred-1': eur('200'),
        'debt_payment:deferred-1': month('0'),
        'debt_arrears:deferred-1': k('no'),
      },
      'nopayment_deferred-1',
    ],
    [
      'reserve above cash',
      { cash: eur('100'), reserve: eur('500') },
      'reserve',
    ],
    [
      'credit for essentials without debts',
      { debt_types: k(['none']), credit_essentials: k('monthly') },
      'credit_without_debt',
    ],
  ])('detects %s', (_, answers, id) => {
    expect(found('personal', answers)).toContain(id);
  });

  it('checks the contribution against shared expenses', () => {
    const answers = { ...couple, exp_contribution: month('1900') };
    expect(found('combined', answers)).toContain('contribution_shared');
  });
});

describe('navigation, validation and completion', () => {
  it('moves forward, and after an edit only to unseen steps', () => {
    const { steps } = buildQuestionnaire('personal', {});
    const all = new Set(steps.map((s) => s.id));
    expect(nextStepId(steps, 'living', new Set(), false)).toBe('dependants');
    expect(nextStepId(steps, 'living', all, true)).toBe(SUMMARY);
    // A correction that opens a branch goes to the new question.
    const edited = buildQuestionnaire('personal', {
      debt_types: k(['mortgage']),
    }).steps;
    const seen = new Set(
      buildQuestionnaire('personal', {}).steps.map((s) => s.id),
    );
    expect(nextStepId(edited, 'debt_types', seen, true)).toBe(
      'debt_count_mortgage',
    );
  });

  it('validates answers', () => {
    const step = (id: string) =>
      buildQuestionnaire('household', {
        debt_types: k(['mortgage']),
      }).steps.find((s) => s.id === id)!;
    expect(validate(step('adults'), k('0'))).not.toBeNull();
    expect(validate(step('adults'), k('2'))).toBeNull();
    expect(validate(step('exp_food'), undefined)).not.toBeNull();
    expect(validate(step('exp_food'), month('0'))).toBeNull();
    expect(validate(step('exp_food'), month('-1'))).not.toBeNull();
    expect(validate(step('debt_rate:mortgage-1'), undefined)).toBeNull();
    expect(
      validate(step('debt_types'), k(['none', 'mortgage'])),
    ).not.toBeNull();
    expect(validate(step('adults'), unknown)).not.toBeNull();
  });

  it.each(['personal', 'household', 'combined'] as const)(
    'can be completed in %s mode without giving any amount',
    (mode) => {
      const answers: Record<string, Answer<RawValue>> = {};
      let current: string = ids(mode)[0]!;
      for (let i = 0; current !== SUMMARY && i < 500; i++) {
        const { steps } = buildQuestionnaire(mode, answers);
        const step = steps.find((s) => s.id === current)!;
        const { type, allow, min = 0, required } = step.question;
        const answer = allow?.includes('unknown')
          ? unknown
          : allow?.includes('declined')
            ? declined
            : type === 'count'
              ? k(String(min))
              : undefined;
        expect(required && validate(step, answer)).toBeFalsy();
        if (answer) answers[current] = answer;
        const after = buildQuestionnaire(mode, answers).steps;
        current = nextStepId(after, current, new Set(), false);
      }
      expect(current).toBe(SUMMARY);
      const result = completeness(buildQuestionnaire(mode, answers));
      expect(result.gaps.length).toBeGreaterThan(0);
      expect(result.gaps.every((gap) => gap.impact)).toBe(true);
    },
  );
});
