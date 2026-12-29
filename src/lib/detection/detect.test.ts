import { describe, expect, it } from 'vitest';
import type { Answer, AssessmentMode } from '../assessment';
import {
  buildQuestionnaire,
  calculateAssessment,
  validate,
} from '../questionnaire/engine';
import {
  replyTo,
  scenarios,
  type Reply,
  type Scenario,
} from '../questionnaire/scenarios.fixtures';
import type { RawValue } from '../questionnaire/types';
import { detect } from './detect';
import type { Finding } from './types';

type Replies = Record<string, Reply>;

/** Answers whatever the engine asks, until nothing new appears. */
function answer(scenario: Scenario) {
  const answers: Record<string, Answer<RawValue>> = {};
  const tried = new Set<string>();
  for (;;) {
    const step = buildQuestionnaire(scenario.mode, answers).steps.find(
      (s) => !tried.has(s.id),
    );
    if (!step) return answers;
    tried.add(step.id);
    const reply = replyTo(scenario, step);
    expect(validate(step, reply), step.id).toBeNull();
    if (reply) answers[step.id] = reply;
  }
}

function run(mode: AssessmentMode, replies: Replies) {
  const answers = answer({ name: '', mode, replies });
  const questionnaire = buildQuestionnaire(mode, answers);
  const findings = detect(questionnaire);
  return {
    answers,
    questionnaire,
    findings,
    rules: findings.map((f) => f.rule),
    get: (rule: string) => findings.find((f) => f.rule === rule),
    asked: (id: string) =>
      questionnaire.steps.some((s) => s.question.id === id),
  };
}

const concerns = (findings: Finding[]) =>
  findings.filter((f) => f.status === 'problem' || f.status === 'warning');

/** One adult alone with a regular salary and no debts. */
const person = (replies: Replies): Replies => ({
  living: 'alone',
  income_sources: ['salary'],
  income_net: '2000',
  exp_food: '250',
  exp_utilities: '100',
  exp_essential: ['housing', 'utilities', 'food'],
  debt_types: ['none'],
  cash: '10000',
  saving_monthly: '200',
  asset_types: ['none'],
  ...replies,
});
const personal = (replies: Replies) => run('personal', person(replies));

const couple = (replies: Replies): Replies => ({
  adults: '2',
  income_sources: ['salary'],
  'income_net:a1': '2000',
  'income_net:a2': '1800',
  exp_housing: '700',
  exp_food: '300',
  exp_essential: ['housing', 'utilities', 'food'],
  debt_types: ['none'],
  cash: '12000',
  cash_own: '5000',
  saving_monthly: '300',
  saving_own: '100',
  asset_types: ['none'],
  ...replies,
});

describe('household economies', () => {
  it('low income with manageable expenses raises nothing', () => {
    const r = personal({
      income_net: '1100',
      exp_housing: '300',
      exp_utilities: '80',
      exp_food: '200',
      cash: '4000',
      saving_monthly: '100',
    });
    expect(r.findings).toEqual([]);
    expect(r.asked('small_count')).toBe(false);
  });

  it('high income with excessive commitments is still a problem', () => {
    const r = personal({
      income_net: '6000',
      exp_housing: '1500',
      exp_utilities: '200',
      exp_food: '500',
      exp_leisure: '1500',
      debt_types: ['personal_loan'],
      debt_balance: '60000',
      debt_payment: '2800',
      cash: '2000',
      saving_monthly: '0',
    });
    expect(r.get('budget.deficit')).toMatchObject({
      status: 'problem',
      severity: 'high',
    });
    expect(r.get('debt.high_burden')).toMatchObject({
      status: 'warning',
      confidence: 'medium',
    });
    expect(r.get('liquidity.low_buffer')).toMatchObject({
      status: 'warning',
      severity: 'high',
    });
    expect(r.rules).not.toContain('budget.essentials_uncovered');
  });
});

describe('vehicle', () => {
  const car = (replies: Replies) =>
    personal({
      income_net: '1500',
      exp_housing: '600',
      exp_utilities: '120',
      exp_food: '300',
      exp_transport: '300',
      exp_annual: '1200',
      debt_types: ['personal_loan'],
      debt_balance: '12000',
      debt_payment: '350',
      saving_monthly: '0',
      asset_types: ['vehicle'],
      asset_value: '9000',
      vehicle_loan: '350',
      vehicle_running: '200',
      vehicle_fixed: '1200',
      ...replies,
    });

  it('flags an expensive vehicle that has alternatives', () => {
    const r = car({ vehicle_need: 'optional' });
    expect(r.get('vehicle.compromises_budget')).toMatchObject({
      status: 'problem',
      severity: 'high',
      impact: {
        kind: 'cost',
        monthly: { min: 65_000, max: 65_000 },
        annual: { min: 780_000, max: 780_000 },
      },
    });
  });

  it('does not call a necessary vehicle a problem', () => {
    const r = car({ vehicle_need: 'work' });
    expect(r.rules).not.toContain('vehicle.compromises_budget');
    expect(r.get('vehicle.necessary_cost')).toMatchObject({
      status: 'context',
      severity: null,
    });
    expect(r.get('budget.deficit')?.status).toBe('problem');
  });

  it('says so when a running cost is unknown', () => {
    const r = car({ vehicle_need: 'optional', vehicle_running: 'unknown' });
    expect(r.get('vehicle.insufficient')?.missing).toContain('Uso al mes.');
    expect(r.rules).not.toContain('vehicle.compromises_budget');
  });

  it('doubts a breakdown larger than what it is part of', () => {
    const r = car({ vehicle_need: 'optional', vehicle_running: '900' });
    expect(r.rules).not.toContain('vehicle.compromises_budget');
    expect(r.get('vehicle.insufficient')?.context.join()).toMatch(/supera/);
  });

  it('is not investigated when money is not short', () => {
    const r = personal({ asset_types: ['vehicle'], asset_value: '20000' });
    expect(r.asked('vehicle_need')).toBe(false);
    expect(r.findings).toEqual([]);
  });
});

describe('housing', () => {
  const rented = (income: string) =>
    personal({
      income_net: income,
      exp_housing: '900',
      home_tenure: 'rent',
      saving_monthly: '0',
    });

  it('only warns about a high rent that still leaves money', () => {
    const r = personal({
      exp_housing: '900',
      home_tenure: 'rent',
    });
    expect(r.get('housing.high_effort')).toMatchObject({
      status: 'warning',
      severity: 'moderate',
      confidence: 'medium',
    });
    expect(concerns(r.findings).map((f) => f.status)).toEqual(['warning']);
  });

  it('is a problem when rent leaves essentials uncovered', () => {
    const r = rented('1200');
    expect(r.get('housing.compromises_essentials')).toMatchObject({
      status: 'problem',
      severity: 'critical',
    });
    expect(r.rules).not.toContain('housing.high_effort');
    expect(r.findings[0]!.rule).toBe('budget.essentials_uncovered');
  });

  it('starts above 30 %, not at it', () => {
    const at = (rent: string) =>
      personal({ exp_housing: rent, home_tenure: 'rent' }).rules;
    expect(at('600')).not.toContain('housing.high_effort');
    expect(at('600,01')).toContain('housing.high_effort');
  });

  it('does not read community fees as a rent for an owner', () => {
    const r = personal({
      exp_housing: '900',
      home_tenure: 'owned',
    });
    expect(r.rules).not.toContain('housing.high_effort');
  });

  it('uses the mortgage instalment for an owner', () => {
    const r = personal({
      exp_housing: '50',
      debt_types: ['mortgage'],
      debt_balance: '150000',
      debt_payment: '800',
      home_tenure: 'mortgage',
    });
    expect(r.get('housing.high_effort')?.what).toMatch(/hipoteca.*40/);
  });
});

describe('small spending and subscriptions', () => {
  const tight = (replies: Replies) =>
    personal({
      saving_monthly: '0',
      small_count: '12',
      small_each: '4,50',
      ...replies,
    });

  it('adds up frequent small purchases without calling them all waste', () => {
    const no = tight({ small_value: 'no' }).get('spending.small_recurring');
    expect(no).toMatchObject({
      status: 'warning',
      impact: {
        kind: 'possible_saving',
        monthly: { min: 23_400, max: 23_400 },
        annual: { min: 280_800, max: 280_800 },
      },
    });
    const yes = tight({ small_value: 'yes' }).get('spending.small_recurring');
    expect(yes).toMatchObject({ status: 'context', severity: null });
    expect(yes?.impact?.kind).toBe('cost');
  });

  it('does not ask about them when money is not short', () => {
    expect(personal({}).asked('small_count')).toBe(false);
  });

  const subs = (replies: Replies) =>
    personal({
      exp_subscriptions: '60',
      subs_issues: ['duplicate'],
      subs_waste: '25',
      ...replies,
    }).get('subscriptions.unused_or_duplicate');

  it('estimates a saving only for what can be cancelled', () => {
    expect(subs({ subs_cancel: 'now' })).toMatchObject({
      status: 'warning',
      impact: { kind: 'possible_saving', annual: { max: 30_000 } },
    });
    expect(subs({ subs_cancel: 'later' })?.impact?.kind).toBe('cost');
    expect(subs({ subs_issues: ['none'] })).toBeUndefined();
    expect(subs({ saving_monthly: '0' })?.status).toBe('problem');
  });
});

describe('debt and credit', () => {
  const card = (payment: string, replies: Replies = {}) =>
    personal({
      debt_types: ['credit_card'],
      debt_balance: '600',
      debt_payment: '600',
      card_payment: payment,
      ...replies,
    });

  it('raises nothing for a card paid in full', () => {
    const r = card('full');
    expect(r.rules.filter((id) => id.startsWith('debt.'))).toEqual([]);
    expect(concerns(r.findings)).toEqual([]);
  });

  it('does not count a full card payment against the cushion', () => {
    // 350 of essentials + 600 of card would ask for 2850; only 350 counts.
    const r = card('full', { cash: '1100', income_net: '2000' });
    expect(r.rules).not.toContain('liquidity.low_buffer');
  });

  it('flags revolving credit', () => {
    expect(card('minimum').get('debt.revolving')).toMatchObject({
      status: 'problem',
      severity: 'high',
    });
    expect(card('partial').get('debt.revolving')?.severity).toBe('moderate');
  });

  // 1.100 of spending, 1.500 of income and a card of 500.
  const spender = {
    income_net: '1500',
    exp_housing: '400',
    exp_food: '300',
    exp_leisure: '400',
    debt_payment: '500',
    debt_balance: '500',
  };

  it('does not add a full card payment to the spending it settles', () => {
    expect(card('full', spender).rules).not.toContain('budget.deficit');
  });

  it.each(['partial', 'minimum', 'unknown'])(
    'keeps counting a card paid %s',
    (payment) => {
      expect(card(payment, spender).rules).toContain('budget.deficit');
    },
  );

  it('keeps counting a card that is behind, whatever the usual habit', () => {
    const r = card('full', { ...spender, debt_arrears: 'yes' });
    expect(r.rules).toContain('budget.deficit');
  });

  it('separates regular from occasional credit for essentials', () => {
    const at = (use: string) =>
      personal({
        credit_essentials: use,
        debt_types: ['deferred'],
        debt_balance: '300',
        debt_payment: '50',
      }).get('debt.credit_for_essentials');
    expect(at('monthly')?.status).toBe('problem');
    expect(at('sometimes')?.status).toBe('warning');
    expect(at('never')).toBeUndefined();
  });

  it('puts arrears first among debts', () => {
    const r = personal({
      debt_types: ['personal_loan'],
      debt_balance: '3000',
      debt_payment: '100',
      debt_arrears: 'yes',
    });
    expect(r.findings[0]).toMatchObject({
      rule: 'debt.arrears',
      severity: 'critical',
      confidence: 'high',
    });
  });

  it('starts the burden signal above 40 %', () => {
    const at = (payment: string) =>
      personal({
        debt_types: ['personal_loan'],
        debt_balance: '30000',
        debt_payment: payment,
      }).rules;
    expect(at('800')).not.toContain('debt.high_burden');
    expect(at('800,01')).toContain('debt.high_burden');
  });
});

describe('liquidity', () => {
  it('does not count property as cash', () => {
    const r = personal({
      cash: '200',
      asset_types: ['home'],
      asset_value: '200000',
    });
    const buffer = r.get('liquidity.low_buffer');
    expect(buffer).toMatchObject({ status: 'warning', severity: 'high' });
    expect(buffer?.context.join()).toMatch(/patrimonio es positivo/);
  });

  it('stops warning at three months', () => {
    expect(personal({ cash: '1050' }).rules).toEqual([]);
    expect(personal({ cash: '1049,99' }).rules).toEqual([
      'liquidity.low_buffer',
    ]);
  });

  it('is critical when cash cannot cover one month of the gap', () => {
    const r = personal({ income_net: '1000', exp_housing: '900', cash: '100' });
    expect(r.get('liquidity.cannot_cover_shortfall')?.severity).toBe(
      'critical',
    );
  });
});

describe('income', () => {
  const seasonal = (cash: string, replies: Replies = {}) =>
    personal({
      employment: 'self',
      income_regularity: 'irregular',
      income_month1: '2500',
      income_month2: '2800',
      income_month3: '2400',
      exp_housing: '700',
      exp_food: '300',
      home_tenure: 'rent',
      season_low: 'yes',
      season_income: '700',
      cash,
      ...replies,
    });

  it('sees a low season that three months hide', () => {
    expect(seasonal('5000').get('income.low_period')).toMatchObject({
      status: 'warning',
      severity: 'high',
      confidence: 'medium',
    });
    expect(seasonal('200').get('income.low_period')?.status).toBe('problem');
    expect(seasonal('5000', { season_low: 'no' }).rules).not.toContain(
      'income.low_period',
    );
  });

  it('flags an expected fall below what has to be paid', () => {
    const r = personal({
      exp_housing: '900',
      income_change: 'down',
      income_expected: '1000',
    });
    expect(r.get('income.expected_drop')?.status).toBe('warning');
  });
});

describe('household', () => {
  it('flags a home that depends on one income', () => {
    const r = run('household', couple({ 'income_has:a2': 'no' }));
    expect(r.get('household.single_income_dependency')).toMatchObject({
      status: 'warning',
      perspective: 'household',
    });
    expect(run('household', couple({})).rules).not.toContain(
      'household.single_income_dependency',
    );
  });

  const combined = (replies: Replies) =>
    run(
      'combined',
      couple({
        living: 'partner',
        'exp_personal:a1': '100',
        'exp_personal:a2': '100',
        exp_contribution: '500',
        ...replies,
      }),
    );

  it('notes an unequal contribution without calling it a problem', () => {
    const r = combined({
      'income_net:a1': '1200',
      'income_net:a2': '3000',
      exp_contribution: '800',
    });
    expect(r.get('household.unequal_contribution')).toMatchObject({
      status: 'context',
      perspective: 'individual',
    });
    expect(combined({}).rules).not.toContain('household.unequal_contribution');
  });

  it('finds one person short in a household that is fine', () => {
    const r = combined({
      'income_net:a1': '900',
      'income_net:a2': '3500',
      'exp_personal:a1': '200',
      exp_contribution: '900',
    });
    expect(r.get('household.individual_vulnerability')).toMatchObject({
      status: 'problem',
      perspective: 'individual',
    });
    expect(r.rules).not.toContain('budget.deficit');
  });

  it('does not assume another adult contributes', () => {
    const r = run(
      'household',
      couple({
        'income_net:a2': '300',
        'exp_personal:a2': '500',
      }),
    );
    expect(r.get('household.member_shortfall')?.id).toBe(
      'household.member_shortfall:household:a2',
    );
  });
});

describe('missing and contradictory data', () => {
  it('never turns unknown income into zero or into a problem', () => {
    const r = personal({ income_net: 'unknown', exp_housing: '900' });
    expect(r.get('budget.insufficient')?.missing.length).toBeGreaterThan(0);
    expect(concerns(r.findings)).toEqual([]);
  });

  it('says what it cannot check', () => {
    expect(personal({ debt_types: 'unknown' }).rules).toContain(
      'debt.insufficient',
    );
    expect(personal({ cash: 'declined' }).rules).toContain(
      'liquidity.insufficient',
    );
  });

  it('keeps severity but drops the problem when the figures are disputed', () => {
    const r = personal({
      income_net: '1000',
      exp_housing: '900',
      deficit_cover: ['estimate'],
    });
    for (const f of r.findings.filter((f) => f.rule.startsWith('budget.'))) {
      expect(f).toMatchObject({ status: 'warning', confidence: 'low' });
      expect(f.severity).toBe('critical');
    }
  });

  it('lowers confidence, not severity, for amounts given as a range', () => {
    const answers = answer({
      name: '',
      mode: 'personal',
      replies: person({ income_net: '1000', exp_housing: '900' }),
    });
    answers['income_net:a1'] = {
      status: 'known',
      value: { min: '900', max: '1000', period: 'monthly' },
    };
    const found = detect(buildQuestionnaire('personal', answers)).find(
      (f) => f.rule === 'budget.essentials_uncovered',
    );
    expect(found).toMatchObject({
      status: 'problem',
      severity: 'critical',
      confidence: 'medium',
    });
  });
});

describe('follow-ups', () => {
  const tight = { saving_monthly: '0', exp_subscriptions: '20' };

  it('never move the essential questions nor the P02 figures', () => {
    const r = personal({
      ...tight,
      small_count: '10',
      small_each: '5',
      subs_issues: ['unused'],
      subs_waste: '10',
    });
    const before = Object.fromEntries(
      Object.entries(r.answers).filter(([id]) => !/^(small|subs)_/.test(id)),
    );
    const essential = (answers: typeof before) =>
      buildQuestionnaire('personal', answers)
        .steps.filter((s) => s.tier === 'essential')
        .map((s) => s.id);
    expect(essential(r.answers)).toEqual(essential(before));
    expect(calculateAssessment('personal', r.answers)).toEqual(
      calculateAssessment('personal', before),
    );
  });

  it('say why they are asked and end', () => {
    const r = personal({ ...tight, subs_issues: ['unused'] });
    const follow = r.questionnaire.steps.filter(
      (s) => s.question.section === 'Q11',
    );
    expect(follow.length).toBeGreaterThan(0);
    expect(follow.every((s) => s.tier === 'detail' && s.reason)).toBe(true);
    expect(r.findings.flatMap((f) => f.followUps)).not.toContain('subs_waste');
  });
});

const all: [string, Finding[]][] = [
  ...scenarios.map((s): [string, Finding[]] => [
    s.name,
    detect(buildQuestionnaire(s.mode, answer(s))),
  ]),
  [
    'deudas y temporada baja',
    personal({
      income_net: '900',
      exp_housing: '700',
      debt_types: ['personal_loan', 'credit_card'],
      debt_payment: '200',
      debt_balance: '2000',
      card_payment: 'minimum',
      credit_essentials: 'monthly',
      saving_monthly: '0',
      cash: '50',
    }).findings,
  ],
];

describe.each(all)('findings for %s', (_, findings) => {
  it('are traceable, ranked and honest about doubt', () => {
    expect(new Set(findings.map((f) => f.id)).size).toBe(findings.length);
    for (const f of findings) {
      for (const text of [f.title, f.what, f.why]) {
        expect(text, f.id).toBeTruthy();
      }
      const scored = f.status === 'problem' || f.status === 'warning';
      expect(f.severity !== null, f.id).toBe(scored);
      if (f.confidence === 'low') expect(f.status, f.id).not.toBe('problem');
      if (scored) {
        expect(f.answers.length, f.id).toBeGreaterThan(0);
        expect(f.changes.length, f.id).toBeGreaterThan(0);
      }
      if (f.status === 'problem') {
        expect(f.evidence.length, f.id).toBeGreaterThan(0);
      }
    }
  });
});
