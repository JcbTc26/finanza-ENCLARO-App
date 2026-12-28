import { describe, expect, it } from 'vitest';
import type { Answer, AssessmentMode } from '../assessment';
import { allocate, parsePercent } from './attribution';
import type { Outcome } from './calculations';
import { buildQuestionnaire, calculateAssessment, validate } from './engine';
import { annualRange, normalizeMoney, type Period } from './money';
import type { Answers, RawValue } from './types';

/* Expected figures were worked out by hand, in cents. */

const k = (value: RawValue): Answer<RawValue> => ({ status: 'known', value });
const eur = (min: string) => k({ min });
const month = (min: string) => k({ min, period: 'monthly' });
const unknown: Answer<RawValue> = { status: 'unknown' };
const declined: Answer<RawValue> = { status: 'declined' };
const notMine: Answer<RawValue> = { status: 'not_applicable' };
const exact = (euros: number) => ({
  min: Math.round(euros * 100),
  max: Math.round(euros * 100),
});
const value = (o: Outcome | undefined) =>
  o?.status === 'complete' ? o.value : o?.status;

const salary = (key: string, amount: string, period: Period = 'monthly') => ({
  [`income_has:${key}`]: k('yes'),
  [`income_regularity:${key}`]: k('regular'),
  [`income_net:${key}`]: k({ min: amount, period }),
  [`income_change:${key}`]: k('same'),
});

const spending: Answers = {
  exp_housing: month('800'),
  exp_utilities: month('200'),
  exp_food: month('400'),
  exp_transport: month('100'),
  exp_health: month('0'),
  exp_education: month('0'),
  exp_subscriptions: month('0'),
  exp_leisure: month('0'),
  exp_other: month('0'),
  exp_annual: k({ min: '1200', period: 'annual' }),
};

const couple: Answers = {
  living: k('partner'),
  adults: k('2'),
  dependants: k('0'),
  ...salary('a1', '2000'),
  ...salary('a2', '1400', 'pays14'),
  ...spending,
  'exp_personal:a1': month('300'),
  'exp_personal:a2': month('200'),
  exp_contribution: month('900'),
  exp_essential: k(['housing', 'utilities', 'food']),
  'exp_personal_essential:a1': month('100'),
  'exp_personal_essential:a2': month('50'),

  debt_types: k(['mortgage', 'credit_card']),
  // Joint mortgage: paid 400/100, owned 40/60 economically.
  'debt_balance:mortgage-1': eur('100000'),
  'debt_payment:mortgage-1': month('500'),
  'debt_owner:mortgage-1': k('shared'),
  'debt_payer:mortgage-1': k('shared_home'),
  'debt_share:mortgage-1': month('400'),
  'debt_pays:mortgage-1.a2': month('100'),
  'debt_part_basis:mortgage-1.a1': k('percent'),
  'debt_part_pct:mortgage-1.a1': k('40'),
  'debt_part_basis:mortgage-1.a2': k('percent'),
  'debt_part_pct:mortgage-1.a2': k('60'),
  // Adult B owes the card but the respondent pays it.
  'debt_balance:credit_card-1': eur('500'),
  'debt_payment:credit_card-1': month('50'),
  'debt_owner:credit_card-1': k('a2'),
  'debt_payer:credit_card-1': k('a1'),

  cash: eur('10000'),
  cash_own: eur('3000'),
  restricted: k('yes'),
  restricted_amount: eur('1000'),
  restricted_own: eur('500'),

  asset_types: k(['home', 'vehicle']),
  'asset_value:home': eur('200000'),
  'asset_owner:home': k('shared'),
  'asset_part_basis:home.a1': k('percent'),
  'asset_part_pct:home.a1': k('40'),
  'asset_part_basis:home.a2': k('percent'),
  'asset_part_pct:home.a2': k('60'),
  'asset_value:vehicle': eur('10000'),
  'asset_owner:vehicle': k('a1'),

  other_liabilities: eur('300'),
  other_liabilities_own: eur('100'),
};

const run = (mode: AssessmentMode, answers: Answers) =>
  calculateAssessment(mode, answers);

describe('splitting a total', () => {
  const pct = (bp: number) => ({ kind: 'percent', bp }) as const;
  const unknownShare = { kind: 'unknown' } as const;

  it.each([
    [2000, 8000, 2_000_000, 8_000_000],
    [5000, 5000, 5_000_000, 5_000_000],
    [10_000, 0, 10_000_000, 0],
  ])('splits %i/%i basis points', (a, b, expectedA, expectedB) => {
    const result = allocate(exact(100_000), { a: pct(a), b: pct(b) });
    expect(result.members.a?.min).toBe(expectedA);
    expect(result.members.b?.min).toBe(expectedB);
    expect(result.unattributed).toEqual({ min: 0, max: 0 });
  });

  it('adds up to the exact total when a cent has to be rounded', () => {
    const { members } = allocate(
      { min: 101, max: 101 },
      { a: pct(5000), b: pct(5000) },
    );
    expect([members.a?.min, members.b?.min]).toEqual([51, 50]);
  });

  it('leaves what is unknown unattributed', () => {
    const partial = allocate(exact(1000), { a: pct(3000), b: unknownShare });
    expect(partial.members).toEqual({ a: exact(300), b: null });
    expect(partial.unattributed).toEqual(exact(700));
    const none = allocate(exact(1000), { a: unknownShare, b: unknownShare });
    expect(none.unattributed).toEqual(exact(1000));
  });

  it('rejects more than the total', () => {
    expect(allocate(exact(100), { a: pct(6000), b: pct(5000) }).error).toBe(
      'over_100_percent',
    );
    const fixed = { kind: 'amount', cents: 8000 } as const;
    expect(allocate(exact(100), { a: fixed, b: fixed }).error).toBe(
      'over_total',
    );
    expect(parsePercent('33,33')).toBe(3333);
    expect(parsePercent('100,01')).toBeNull();
    expect(parsePercent('-1')).toBeNull();
  });
});

describe('periodicity and rounding', () => {
  it.each<[Period, string, number, string?]>([
    ['weekly', '100', 43_333],
    ['fortnightly', '100', 21_667],
    ['monthly', '100', 10_000],
    ['quarterly', '300', 10_000],
    ['semiannual', '600', 10_000],
    ['annual', '1200', 10_000],
    ['pays14', '1400', 163_333],
    ['custom', '1000', 125_000, '15'],
  ])('%s %s is %i cents a month', (period, min, cents, timesPerYear) => {
    const input = { min, period, ...(timesPerYear && { timesPerYear }) };
    expect(normalizeMoney(input)?.min).toBe(cents);
  });

  it('rejects a custom schedule without a valid number of payments', () => {
    for (const timesPerYear of ['', '0', '400', '2,5']) {
      expect(
        annualRange({ min: '1', period: 'custom', timesPerYear }),
      ).toBeNull();
    }
  });

  it('rounds once, after adding', () => {
    // 3 × 0,01 a week = 156 cents a year = 13 a month, not 3 × 4.
    const weekly = k({ min: '0,01', period: 'weekly' });
    const result = run('personal', {
      ...spending,
      exp_housing: weekly,
      exp_utilities: weekly,
      exp_food: weekly,
      exp_transport: month('0'),
      exp_annual: month('0'),
    });
    expect(value(result.individual?.expenses)).toEqual({ min: 13, max: 13 });
  });
});

describe('combined household', () => {
  const result = run('combined', couple);
  const me = result.individual!;
  const home = result.household!;

  it('keeps individual and household income and expenses apart', () => {
    expect(value(me.income)).toEqual(exact(2000));
    expect(value(home.income)).toEqual(exact(3633.33));
    expect(value(me.expenses)).toEqual(exact(1200)); // 300 + 900
    // 1.600 comunes + 300 + 200; la aportación no se suma otra vez
    expect(value(home.expenses)).toEqual(exact(2100));
  });

  it('separates who pays from who owes', () => {
    expect(value(me.debtService)).toEqual(exact(450)); // 400 + tarjeta de B
    expect(value(home.debtService)).toEqual(exact(550));
    // Jointly liable for all of the mortgage, though 40 % of it economically
    expect(value(me.debtExposure)).toEqual(exact(100_000));
    expect(value(me.debtBalance)).toEqual(exact(40_000));
    expect(value(home.debtExposure)).toEqual(exact(100_500));
    expect(value(home.debtBalance)).toEqual(exact(100_500));
  });

  it('computes cash flow and ratios', () => {
    expect(value(me.cashFlow)).toEqual(exact(350));
    expect(value(home.cashFlow)).toEqual(exact(983.33));
    expect(value(me.debtServiceRatio)).toEqual({ min: 2250, max: 2250 });
    expect(value(home.debtServiceRatio)).toEqual({ min: 1514, max: 1514 });
    expect(value(home.incomeConcentration)).toEqual({ min: 5505, max: 5505 });
  });

  it('computes liquidity and coverage', () => {
    expect(value(me.availableCash)).toEqual(exact(2500));
    expect(value(home.availableCash)).toEqual(exact(9000));
    expect(value(home.restrictedCash)).toEqual(exact(1000));
    expect(value(home.essentialExpenses)).toEqual(exact(1550));
    expect(value(home.nonEssentialExpenses)).toEqual(exact(450));
    // 9.000 / 1.550 = 5,81 meses; con cuotas, 9.000 / 2.100 = 4,29
    expect(value(home.essentialCoverage)).toEqual({ min: 581, max: 581 });
    expect(value(home.essentialAndDebtCoverage)).toEqual({
      min: 429,
      max: 429,
    });
    // How much of the contribution is essential is not known
    expect(value(me.essentialExpenses)).toBe('unavailable');
  });

  it('computes net worth without counting anything twice', () => {
    expect(value(me.assets)).toEqual(exact(93_000)); // 3.000+80.000+10.000
    expect(value(me.liabilities)).toEqual(exact(40_100));
    expect(value(me.netWorth)).toEqual(exact(52_900));
    expect(value(home.assets)).toEqual(exact(220_000));
    expect(value(home.liabilities)).toEqual(exact(100_800));
    expect(value(home.netWorth)).toEqual(exact(119_200));
    expect(result.items.map((i) => i.id)).toEqual([
      'home',
      'vehicle',
      'mortgage-1',
      'credit_card-1',
    ]);
  });

  it('reads each fact once and reports no contradiction', () => {
    const { steps, contradictions } = buildQuestionnaire('combined', couple);
    const list = steps.map((s) => s.id);
    expect(new Set(list).size).toBe(list.length);
    expect(contradictions).toEqual([]);
  });
});

describe('unknown attribution', () => {
  const shared: Answers = {
    ...couple,
    'asset_owner:home': k('shared_outside'),
    'asset_part_pct:home.a1': k('30'),
    'asset_part_basis:home.a2': unknown,
  };

  it('never splits what nobody has stated', () => {
    const { household, items } = run('combined', shared);
    expect(household?.assets.status).toBe('partial');
    expect(household?.netWorth.status).toBe('unavailable');
    const house = items.find((i) => i.id === 'home');
    expect(house?.allocation?.unattributed).toEqual(exact(140_000));
    expect(house?.total).toEqual(exact(200_000));
    expect(household?.assets).not.toHaveProperty('value');
  });

  it('shows the whole value as unattributed in personal mode', () => {
    const { individual, items } = run('personal', {
      asset_types: k(['home']),
      debt_types: k(['none']),
      cash: eur('100'),
      other_liabilities: eur('0'),
      'asset_value:home': eur('200000'),
      'asset_owner:home': k('shared'),
      'asset_part_basis:home.a1': declined,
    });
    expect(individual?.assets).toMatchObject({
      status: 'partial',
      knownSubtotal: exact(100),
    });
    expect(individual?.netWorth.status).toBe('unavailable');
    expect(items[0]?.allocation?.unattributed).toEqual(exact(200_000));
  });

  it('accepts an amount instead of a percentage', () => {
    const { individual } = run('combined', {
      ...couple,
      'asset_part_basis:home.a1': k('amount'),
      'asset_part_amount:home.a1': eur('50000'),
    });
    expect(value(individual?.assets)).toEqual(exact(63_000));
  });

  it('does not attribute joint accounts to one person', () => {
    const { individual } = run('combined', {
      ...couple,
      cash_joint: eur('2000'),
    });
    expect(value(individual?.jointCash)).toEqual(exact(2000));
    expect(individual?.assets).toMatchObject({
      status: 'partial',
      missing: ['cash_joint_attribution'],
    });
  });
});

describe('payments by people outside the household', () => {
  it('keeps liability when somebody else pays', () => {
    const { individual } = run('personal', {
      debt_types: k(['personal_loan']),
      'debt_balance:personal_loan-1': eur('3000'),
      'debt_payment:personal_loan-1': month('100'),
      'debt_owner:personal_loan-1': k('a1'),
      'debt_payer:personal_loan-1': k('outside'),
    });
    expect(value(individual?.debtService)).toEqual(exact(0));
    expect(value(individual?.debtExposure)).toEqual(exact(3000));
  });

  it('counts only what the household pays', () => {
    const { household } = run('household', {
      ...couple,
      'debt_payer:mortgage-1': k('shared_outside'),
      'debt_pays:mortgage-1.a1': month('200'),
      'debt_pays:mortgage-1.a2': month('100'),
    });
    expect(value(household?.debtService)).toEqual(exact(350));
  });
});

describe('income kinds', () => {
  const irregular: Answers = {
    'income_has:a1': k('yes'),
    'income_regularity:a1': k('irregular'),
    'income_month1:a1': eur('0'),
    'income_month2:a1': eur('900'),
    'income_month3:a1': eur('1500'),
    'income_year:a1': eur('12000'),
    'income_change:a1': k('up'),
    'income_expected:a1': month('1300'),
  };

  it('tells observed, average, expected and sustainable apart', () => {
    const { incomes, individual } = run('personal', irregular);
    const [mine] = incomes;
    expect(value(individual?.income)).toEqual({ min: 0, max: 150_000 });
    expect(value(mine?.averageThreeMonths)).toEqual(exact(800));
    expect(value(mine?.averageTwelveMonths)).toEqual(exact(1000));
    expect(value(mine?.expected)).toEqual(exact(1300));
    expect(value(mine?.current)).toBe('unavailable');
    expect(mine?.sustainable).toMatchObject({ status: 'unavailable' });
  });
});

describe('zero, missing and ranges', () => {
  it('treats zero as a figure', () => {
    const none = Object.fromEntries(
      Object.keys(spending).map((id) => [id, month('0')]),
    );
    const { individual } = run('personal', {
      ...none,
      'income_has:a1': k('no'),
      debt_types: k(['none']),
    });
    expect(value(individual?.income)).toEqual(exact(0));
    expect(value(individual?.expenses)).toEqual(exact(0));
    expect(value(individual?.cashFlow)).toEqual(exact(0));
    expect(individual?.debtServiceRatio).toMatchObject({
      status: 'unavailable',
      reason: 'Sin ingresos seguros no hay proporción que calcular.',
    });
  });

  it.each([unknown, declined])('keeps $status amounts open', (answer) => {
    const { household } = run('household', {
      ...couple,
      'income_net:a2': answer,
    });
    expect(household?.income).toMatchObject({
      status: 'partial',
      knownSubtotal: exact(2000),
      missing: ['income_net:a2'],
    });
    expect(household?.cashFlow.status).toBe('unavailable');
    expect(household?.debtServiceRatio.status).toBe('unavailable');
  });

  it('counts "not applicable" as nothing to add', () => {
    const { household } = run('household', {
      ...couple,
      exp_education: notMine,
    });
    expect(value(household?.expenses)).toEqual(exact(2100));
  });

  it('reports nothing as unavailable, not as zero', () => {
    const { individual } = run('personal', {});
    for (const key of ['income', 'expenses', 'netWorth'] as const) {
      expect(individual?.[key].status).toBe('unavailable');
    }
    expect(individual?.income.coverage.known).toBe(0);
  });

  it('propagates ranges and allows a negative cash flow', () => {
    const { individual } = run('personal', {
      ...spending,
      'income_has:a1': k('yes'),
      'income_regularity:a1': k('regular'),
      'income_net:a1': k({ min: '1000', max: '1200', period: 'monthly' }),
      debt_types: k(['none']),
    });
    // gastos: 1.600
    expect(value(individual?.cashFlow)).toEqual({
      min: -60_000,
      max: -40_000,
    });
  });
});

describe('validation', () => {
  it.each<[string, Answers, string]>([
    ['shares over 100 %', { 'asset_part_pct:home.a1': k('70') }, 'shares_home'],
    [
      'payers above the instalment',
      { 'debt_share:mortgage-1': month('450') },
      'payers_mortgage-1',
    ],
    [
      'more own and joint money than the total',
      { cash_joint: eur('8000') },
      'cash_split',
    ],
  ])('treats %s as an error that cannot be explained', (_, change, id) => {
    const answers = { ...couple, ...change };
    const issue = buildQuestionnaire('combined', answers).contradictions.find(
      (c) => c.id === id,
    );
    expect(issue?.severity).toBe('error');
    const replied = buildQuestionnaire('combined', {
      ...answers,
      [`clarify_${id}`]: k(['explained', issue!.signature]),
    });
    expect(replied.unresolved.map((c) => c.id)).toContain(id);
    const step = replied.steps.find((s) => s.id === `clarify_${id}`);
    expect(step?.options.map((o) => o.id)).toEqual(['fix', 'unsure']);
  });

  it('rejects more essential spending than spending', () => {
    const answers = { ...couple, 'exp_personal_essential:a1': month('900') };
    const { contradictions } = buildQuestionnaire('combined', answers);
    expect(contradictions).toMatchObject([
      { id: 'essential_a1', severity: 'error' },
    ]);
    const { household } = run('combined', answers);
    expect(household?.nonEssentialExpenses.status).toBe('partial');
    expect(household?.essentialCoverage.status).toBe('unavailable');
  });

  it('leaves out an invalid split', () => {
    const { household } = run('combined', {
      ...couple,
      'asset_owner:home': k('shared_outside'),
      'asset_part_pct:home.a1': k('70'),
    });
    expect(household?.assets).toMatchObject({
      status: 'partial',
      missing: ['invalid_shares:home'],
    });
  });

  it('only suggests that identical entries may be duplicated', () => {
    const answers: Answers = {
      ...couple,
      asset_count_vehicle: k('2'),
      'asset_value:vehicle-2': eur('10000'),
      'asset_owner:vehicle-2': k('a2'),
    };
    const { contradictions } = buildQuestionnaire('combined', answers);
    expect(contradictions).toMatchObject([
      { id: 'duplicate_vehicle-2', severity: 'possible' },
    ]);
    expect(value(run('combined', answers).household?.assets)).toEqual(
      exact(230_000),
    );
  });

  it('limits shares to 100 and asks for the payments a year', () => {
    const { steps } = buildQuestionnaire('combined', couple);
    const step = (id: string) => steps.find((s) => s.id === id)!;
    expect(validate(step('asset_part_pct:home.a1'), k('101'))).not.toBeNull();
    expect(
      validate(step('income_net:a1'), k({ min: '1', period: 'custom' })),
    ).toMatch(/pagas/);
  });
});

const outcomes = (mode: AssessmentMode, answers: Answers) => {
  const result = run(mode, answers);
  return (['individual', 'household'] as const).flatMap((view) =>
    Object.entries(result[view] ?? {}).map(
      ([name, o]) => [`${view}.${name}`, o as Outcome] as const,
    ),
  );
};

describe('P02.1 invariants', () => {
  const baseline = new Map(outcomes('combined', couple));
  const questions = new Map(
    buildQuestionnaire('combined', couple).steps.map((s) => [s.id, s.question]),
  );
  const amounts = Object.keys(couple).filter(
    (id) => questions.get(id)?.type === 'money',
  );

  it.each(
    Object.keys(couple).filter((id) =>
      questions.get(id)?.allow?.includes('unknown'),
    ),
  )('%s unknown never yields a different complete figure', (id) => {
    for (const [name, o] of outcomes('combined', {
      ...couple,
      [id]: unknown,
    })) {
      if (o.status === 'complete') {
        expect(o.value, name).toEqual(value(baseline.get(name)));
      }
    }
  });

  /** Every amount at `factor` times its figure, or between both. */
  const scaled = (ids: string[], range: boolean, factor = 1.1) => ({
    ...couple,
    ...Object.fromEntries(
      ids.map((id) => {
        const money = (couple[id] as { value: { min: string } }).value;
        const top = String(Math.round(Number(money.min) * factor));
        return [
          id,
          k(
            range
              ? { ...money, max: top }
              : { ...money, min: top, max: undefined },
          ),
        ];
      }),
    ),
  });

  it.each(amounts)('a range in %s covers both of its ends', (id) => {
    const low = baseline;
    const high = new Map(outcomes('combined', scaled([id], false)));
    for (const [name, o] of outcomes('combined', scaled([id], true))) {
      for (const end of [low.get(name), high.get(name)]) {
        if (o.status !== 'complete' || end?.status !== 'complete') continue;
        expect(o.value.min, name).toBeLessThanOrEqual(end.value.min);
        expect(o.value.max, name).toBeGreaterThanOrEqual(end.value.max);
      }
    }
  });

  it('deducts each instalment exactly once', () => {
    const without = run('combined', {
      ...couple,
      debt_types: k(['none']),
    });
    const flow = (r: typeof without, view: 'individual' | 'household') =>
      (value(r[view]?.cashFlow) as { min: number }).min;
    const withDebts = run('combined', couple);
    expect(flow(without, 'individual') - flow(withDebts, 'individual')).toBe(
      45_000,
    );
    expect(flow(without, 'household') - flow(withDebts, 'household')).toBe(
      55_000,
    );
  });

  it('keeps internal transfers out of the household', () => {
    const other = new Map(
      outcomes('combined', { ...couple, exp_contribution: month('100') }),
    );
    for (const [name, o] of baseline) {
      if (name.startsWith('household.')) {
        expect(value(other.get(name)), name).toEqual(value(o));
      }
    }
    expect(value(other.get('individual.expenses'))).toEqual(exact(400));
  });

  it('asks only what the mode needs', () => {
    const asked = (mode: AssessmentMode) =>
      buildQuestionnaire(mode, couple).steps.map((s) => s.id);
    const personal = asked('personal');
    for (const id of [
      'adults',
      'income_has:a2',
      'exp_personal:a1',
      'exp_contribution',
      'cash_own',
      'debt_pays:mortgage-1.a2',
      'debt_part_basis:mortgage-1.a2',
    ]) {
      expect(personal).not.toContain(id);
    }
    const house = asked('household');
    for (const id of [
      'exp_contribution',
      'cash_own',
      'cash_joint',
      'saving_own',
      'restricted_own',
      'debt_share:mortgage-1',
      'other_liabilities_own',
    ]) {
      expect(house).not.toContain(id);
    }
    expect(personal.length).toBeLessThan(house.length);
    expect(house.length).toBeLessThan(asked('combined').length);
  });
});

describe('P02.1 suspected defects', () => {
  it('tells people not to put instalments in their expenses', () => {
    for (const mode of ['personal', 'household', 'combined'] as const) {
      const spendingSteps = buildQuestionnaire(mode, couple).steps.filter(
        (s) =>
          /^exp_(?!essential|personal_essential)/.test(s.id) &&
          s.question.type === 'money',
      );
      for (const step of spendingSteps) {
        expect(step.help, `${mode} ${step.id}`).toContain('cuotas');
      }
    }
  });

  it('notices more of your own restricted money than you have', () => {
    const { contradictions } = buildQuestionnaire('combined', {
      ...couple,
      cash_own: eur('100'),
    });
    expect(contradictions.map((c) => c.id)).toContain('restricted_cash_own');
  });
});

it('gives no liquidity figure when restricted money exceeds the money held', () => {
  const { household } = run('combined', {
    ...couple,
    restricted_amount: eur('20000'),
  });
  expect(household?.availableCash.status).toBe('unavailable');
  expect(household?.essentialCoverage.status).toBe('unavailable');
});
