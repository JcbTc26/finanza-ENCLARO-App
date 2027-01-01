import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Answer, AssessmentMode } from '../assessment';
import { detect } from '../detection/detect';
import { calculate } from '../questionnaire/calculations';
import { buildQuestionnaire, validate } from '../questionnaire/engine';
import {
  replyTo,
  scenarios,
  type Reply,
} from '../questionnaire/scenarios.fixtures';
import type { RawValue } from '../questionnaire/types';
import { diagnose, DEVICE_NOTICE, SHARED_NOTICE } from './diagnose';
import { assignment } from './dimensions';
import { NOT_WASTE } from './problems';
import { SUPPORT_RESOURCES } from './resources';
import type { DimensionId, View } from './types';

type Replies = Record<string, Reply>;
const ASOF = '2026-12';

/** Answers whatever the engine asks, until nothing new appears. */
function answer(mode: AssessmentMode, replies: Replies) {
  const answers: Record<string, Answer<RawValue>> = {};
  const tried = new Set<string>();
  for (;;) {
    const step = buildQuestionnaire(mode, answers).steps.find(
      (s) => !tried.has(s.id),
    );
    if (!step) return answers;
    tried.add(step.id);
    const reply = replyTo({ name: '', mode, replies }, step);
    expect(validate(step, reply), step.id).toBeNull();
    if (reply) answers[step.id] = reply;
  }
}

function input(mode: AssessmentMode, replies: Replies, asOf = ASOF) {
  const questionnaire = buildQuestionnaire(mode, answer(mode, replies));
  return {
    questionnaire,
    calculation: calculate(questionnaire.facts),
    findings: detect(questionnaire),
    asOf,
  };
}

function run(mode: AssessmentMode, replies: Replies) {
  const given = input(mode, replies);
  const result = diagnose(given);
  return { ...given, result, view: result.views[0]! };
}

const state = (view: View, id: DimensionId) =>
  view.dimensions.find((d) => d.id === id)!;
const problem = (view: View, group: string) =>
  view.problems.find((p) => p.id.startsWith(`${group}:`));
const text = (value: unknown) => JSON.stringify(value);

/** 1.500 € in, 1.200 € out, money put aside. */
const person = (replies: Replies = {}): Replies => ({
  living: 'alone',
  income_sources: ['salary'],
  income_net: '1500',
  exp_housing: '400',
  exp_utilities: '100',
  exp_food: '500',
  exp_leisure: '200',
  exp_essential: ['housing', 'utilities', 'food'],
  debt_types: ['none'],
  cash: '6000',
  saving_monthly: '300',
  asset_types: ['none'],
  ...replies,
});
const personal = (replies: Replies = {}) => run('personal', person(replies));

const couple = (replies: Replies = {}): Replies => ({
  adults: '2',
  living: 'partner',
  income_sources: ['salary'],
  'income_net:a1': '2000',
  'income_net:a2': '1800',
  exp_housing: '700',
  exp_food: '300',
  'exp_personal:a1': '100',
  'exp_personal:a2': '100',
  exp_contribution: '600',
  exp_essential: ['housing', 'utilities', 'food'],
  debt_types: ['none'],
  cash: '12000',
  cash_own: '5000',
  saving_monthly: '300',
  saving_own: '100',
  asset_types: ['none'],
  ...replies,
});

const loan: Replies = {
  debt_types: ['personal_loan'],
  debt_balance: '5000',
  debt_payment: '100',
};

describe('P04.2 scenarios', () => {
  it('S1: a sound month raises nothing and does not claim what was not asked', () => {
    const { view } = personal();
    expect(view.problems).toEqual([]);
    expect(state(view, 'sustainability').state).toBe('no_signals');
    expect(state(view, 'recurring')).toMatchObject({
      state: 'not_assessable',
      blockers: [expect.objectContaining({ reason: 'not_asked' })],
    });
    expect(view.strengths.map((s) => s.id)).toEqual(
      expect.arrayContaining(['positive_margin', 'saves', 'no_debt', 'buffer']),
    );
  });

  it('S2: essentials uncovered is one problem, its gap counted once', () => {
    const { view } = personal({
      income_net: '1200',
      exp_housing: '900',
      exp_food: '400',
      exp_leisure: '100',
      cash: '200',
      saving_monthly: '0',
    });
    const found = view.problems.filter((p) => p.id.startsWith('shortfall'));
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({
      level: 1,
      urgency: 'immediate',
      confirmed: true,
      impact: {
        essentialGap: { min: 20_000, max: 20_000 },
        monthlyGap: { min: 30_000, max: 30_000 },
      },
    });
    // Not 200 + 300. Spending of 1.500,00 € is a different figure.
    expect(text(view)).not.toMatch(/(?<![\d.])500,00/);
    const minor = found[0]!.explanations.find(
      (e) => e.component === 'discretionary',
    );
    expect(minor?.verdict).toBe('contributes');
    expect(view.resources.map((r) => r.id)).toContain('social_services');
  });

  const car = (replies: Replies) =>
    personal({
      exp_utilities: '120',
      exp_leisure: '0',
      exp_transport: '300',
      exp_annual: '1200',
      debt_types: ['personal_loan'],
      debt_balance: '12000',
      debt_payment: '350',
      saving_monthly: '0',
      asset_types: ['vehicle'],
      asset_value: '9000',
      vehicle_need: 'optional',
      ...replies,
    });
  const vehicle = (r: ReturnType<typeof car>) =>
    problem(r.view, 'shortfall')!.explanations.find(
      (e) => e.component === 'vehicle',
    )!;

  it('S3: a large commitment could explain the gap and is not called waste', () => {
    const r = car({
      vehicle_loan: '350',
      vehicle_running: '200',
      vehicle_fixed: '1200',
    });
    expect(vehicle(r).verdict).toBe('could_explain_alone');
    expect(text(problem(r.view, 'shortfall'))).toContain(NOT_WASTE());
  });

  it('S4: a smaller one only contributes', () => {
    const r = car({
      vehicle_loan: '0',
      vehicle_running: '100',
      vehicle_fixed: '0',
    });
    expect(vehicle(r).verdict).toBe('contributes');
  });

  it('S5: arrears come first even with a positive margin', () => {
    const { view } = personal({ ...loan, debt_arrears: 'yes' });
    expect(view.problems[0]).toMatchObject({
      effectiveLevel: 1,
      override: 'arrears',
      urgency: 'immediate',
    });
    expect(state(view, 'debt').state).toBe('attention');
    expect(view.strengths.map((s) => s.id)).not.toContain('no_arrears');
  });

  it('S6: money owed that may not be overdue is never called a default', () => {
    const { view } = personal({
      other_liabilities: '800',
      other_overdue: 'unknown',
    });
    expect(state(view, 'debt').state).toBe('not_assessable');
    expect(text(state(view, 'debt'))).toContain('no sabemos si está vencido');
    expect(problem(view, 'arrears')).toBeUndefined();
  });

  it('separates overdue bills from what is merely owed', () => {
    const owed = personal({ other_liabilities: '800' });
    expect(state(owed.view, 'debt').state).toBe('no_signals');
    const overdue = personal({
      other_liabilities: '800',
      other_overdue: 'yes',
      other_overdue_amount: '300',
    });
    expect(problem(overdue.view, 'arrears')).toMatchObject({
      effectiveLevel: 1,
      override: 'arrears',
    });
    expect(overdue.view.resources.map((r) => r.id)).toContain('legal_aid');
    expect(overdue.view.resources.map((r) => r.id)).not.toContain(
      'tax_deferral',
    );
  });

  const ahead = (upcoming: string) =>
    personal({
      exp_housing: '600',
      exp_food: '500',
      exp_leisure: '100',
      exp_annual: '1200',
      cash: '1000',
      saving_monthly: '0',
      upcoming,
    });
  const obligations = (r: ReturnType<typeof ahead>) =>
    r.view.problems.flatMap((p) =>
      [p.anchor, ...p.related.map((x) => x.signal)].filter((s) =>
        s.startsWith('obligations.'),
      ),
    );

  it('S7: upcoming payments that are covered raise nothing', () => {
    const r = ahead('900');
    expect(state(r.view, 'obligations').state).toBe('no_signals');
    expect(obligations(r)).toEqual([]);
  });

  it.each([
    ['S8', '2000', 'high'],
    ['S9', '1400', 'moderate'],
  ])('%s: upcoming payments short of money', (_, amount, severity) => {
    const r = ahead(amount);
    expect(state(r.view, 'obligations')).toMatchObject({
      state: 'watch',
      severity,
    });
    expect(state(r.view, 'liquidity').state).toBe('watch');
    expect(obligations(r)).toHaveLength(1);
  });

  it('S10: a drop with no date or amount invents nothing', () => {
    const { view } = personal({ income_change: 'down', upcoming: '500' });
    expect(state(view, 'obligations').state).toBe('not_assessable');
    expect(view.scenarios.map((s) => s.id)).not.toContain('expected_drop:a1');
  });

  it('ranks a confirmed upcoming shortfall above a short cushion', () => {
    const { view } = ahead('2000');
    expect(view.problems[0]!.id).toMatch(/^upcoming:/);
    expect(view.situation.headline).toBe(
      'Los pagos de los próximos tres meses no quedan cubiertos.',
    );
  });

  it('words a possible upcoming shortfall as possible', () => {
    const { view } = ahead('1400');
    expect(view.problems.map((p) => p.id.split(':')[0])).not.toContain(
      'upcoming',
    );
    expect(view.situation.headline).toContain('podrían no quedar cubiertos');
  });

  it('dates an imminent drop and simulates it apart from today', () => {
    const { view } = personal({
      income_change: 'down',
      income_change_when: '2027-01',
      income_expected: '600',
    });
    expect(problem(view, 'income')).toMatchObject({
      override: 'imminent',
      urgency: 'immediate',
    });
    const simulated = view.scenarios.find((s) => s.id === 'expected_drop:a1')!;
    expect(simulated.kind).toBe('simulation');
    expect(simulated.text).toMatch(/^Simulación:/);
    expect(
      view.figures.find((f) => f.id === 'monthly_margin')!.amount!.min,
    ).toBeGreaterThan(0);
  });

  it('S11: a person short of money inside a household with margin', () => {
    const { result } = run(
      'combined',
      couple({
        exp_contribution: '1800',
        exp_housing: '1700',
        'exp_personal:a1': '400',
        saving_own: '0',
      }),
    );
    const [own, home, shared] = result.views;
    expect(problem(own!, 'member')!.anchor).toBe(
      'household.individual_vulnerability:individual',
    );
    expect(own!.notices).toContain(DEVICE_NOTICE());
    expect(problem(home!, 'member')).toBeUndefined();
    expect(shared!.audience).toBe('shared');
    expect(text(shared)).not.toContain('individual');
    expect(shared!.notices).toContain(SHARED_NOTICE());
    expect(state(own!, 'sustainability').state).toBe('attention');
    expect(own!.situation.headline).toBe(
      'El hogar llega, pero en lo tuyo salen más gastos que ingresos.',
    );
  });

  it('S12 and S13: habits stay in the private view', () => {
    const habits: Replies = {
      saving_monthly: '0',
      saving_own: '0',
      impulse: 'often',
      budget: 'no',
      support: 'yes',
    };
    const combined = run('combined', couple(habits)).result.views;
    expect(text(combined[0])).toContain('compras no planificadas');
    const household = run('household', couple(habits)).result.views;
    expect(household).toHaveLength(1);
    for (const view of [combined[2]!, household[0]!]) {
      expect(view.lenses.map((l) => l.id)).toEqual(['net_worth']);
      expect(view.independence).toEqual([]);
      expect(text(view)).not.toMatch(
        /impulso|presupuesto|ayudarte|answer:(impulse|budget|support|hidden|avoidance|unneeded|overspend)|cash_own|saving_own/,
      );
    }
  });

  it('S14: a margin around zero is a maybe', () => {
    const { view } = personal({
      employment: 'self',
      income_regularity: 'irregular',
      income_month1: '1100',
      income_month2: '1250',
      income_month3: '1200',
    });
    expect(state(view, 'sustainability').state).toBe('watch');
    expect(problem(view, 'shortfall')!.confirmed).toBe(false);
    expect(view.situation.headline).toBe('Algunos meses podría faltar dinero.');
  });

  it('S15: what is known already not covered, with the rest open', () => {
    const { view } = personal({
      income_net: '900',
      exp_housing: '1000',
      exp_food: 'unknown',
      saving_monthly: '0',
    });
    expect(problem(view, 'shortfall')!.level).toBe(1);
    expect(state(view, 'expenses')).toMatchObject({ state: 'attention' });
    expect(state(view, 'expenses').incomplete).toBe(true);
  });

  it('S16: a missing adult income leaves the household open, never zero', () => {
    const { view } = run('household', couple({ 'income_net:a2': 'unknown' }));
    expect(state(view, 'household').state).toBe('not_assessable');
    expect(state(view, 'income').state).toBe('not_assessable');
    expect(view.figures.map((f) => f.id)).not.toContain('monthly_margin');
  });

  it('S17: a card paid in full is not a second expense', () => {
    const { view } = personal({
      income_net: '1100',
      exp_leisure: '0',
      debt_types: ['credit_card'],
      debt_balance: '300',
      debt_payment: '300',
      card_payment: 'full',
      saving_monthly: '0',
    });
    expect(problem(view, 'shortfall')).toBeUndefined();
  });

  it('S18: shows the TAE without classifying it', () => {
    const { view } = personal({
      debt_types: ['credit_card'],
      debt_balance: '2000',
      debt_payment: '60',
      card_payment: 'minimum',
      debt_rate: '24',
    });
    expect(view.debts[0]!.rate).toBe('TAE 24 %');
    expect(problem(view, 'credit')!.level).toBe(4);
    expect(text(view)).not.toMatch(/\bcaras?\b/i);
  });

  it('S19: almost nothing given means nothing is declared healthy', () => {
    const replies: Replies = {};
    for (const id of [
      'living',
      'dependants',
      'employment',
      'income_has',
      'income_change',
      'exp_housing',
      'exp_utilities',
      'exp_food',
      'exp_transport',
      'exp_health',
      'exp_education',
      'exp_subscriptions',
      'exp_leisure',
      'exp_other',
      'exp_annual',
      'debt_types',
      'other_liabilities',
      'other_overdue',
      'credit_essentials',
      'cash',
      'restricted',
      'saving_monthly',
      'asset_types',
      'upcoming',
    ]) {
      replies[id] = 'declined';
    }
    const { view } = run('personal', replies);
    expect(view.dimensions).toHaveLength(10);
    expect(view.dimensions.map((d) => d.state)).toEqual(
      Array(10).fill('not_assessable'),
    );
    expect(view.dimensions.every((d) => d.blockers.length > 0)).toBe(true);
  });

  it('S20: unverified or expired resources are never shown', () => {
    const given = input('personal', person({ ...loan, debt_arrears: 'yes' }));
    const ids = (asOf: string) =>
      diagnose({ ...given, asOf }).views[0]!.resources.map((r) => r.id);
    expect(ids('2027-06').length).toBeGreaterThan(0);
    expect(ids('2027-07')).toEqual([]);
    const unread = SUPPORT_RESOURCES.filter(
      (r) => r.verification !== 'verified',
    );
    expect(unread.length).toBeGreaterThan(0);
    for (const r of unread) expect(ids(ASOF)).not.toContain(r.id);
  });

  it('S21: is deterministic and leaves its inputs alone', () => {
    const given = input('combined', couple({ saving_monthly: '0' }));
    const before = text([given.findings, given.calculation]);
    expect(text(diagnose(given))).toBe(text(diagnose(given)));
    expect(text([given.findings, given.calculation])).toBe(before);
  });

  it('S22: every detection rule has a dimension', () => {
    const rules = ['base', 'budget', 'debt', 'costs', 'people'].flatMap(
      (file) =>
        [
          ...readFileSync(`src/lib/detection/${file}.ts`, 'utf8').matchAll(
            /rule: '([a-z_.]+)'/g,
          ),
        ].map((m) => m[1]!),
    );
    expect(rules.length).toBeGreaterThan(25);
    expect(rules.filter((r) => !assignment[r])).toEqual([]);
  });
});

describe('households and priorities', () => {
  it('keeps income level and health apart', () => {
    const low = personal({
      income_net: '1100',
      exp_housing: '300',
      exp_utilities: '80',
      exp_food: '200',
      saving_monthly: '100',
    });
    expect(low.view.problems).toEqual([]);
    const high = personal({
      income_net: '6000',
      exp_housing: '1500',
      exp_food: '500',
      exp_leisure: '1500',
      debt_types: ['personal_loan'],
      debt_balance: '60000',
      debt_payment: '2800',
      cash: '2000',
      saving_monthly: '0',
    });
    expect(state(high.view, 'sustainability').state).toBe('attention');
    expect(high.view.problems[0]!.id).toBe('shortfall:individual');
  });

  it('does not let net worth stand in for cash', () => {
    const { view } = personal({
      cash: '500',
      asset_types: ['home'],
      asset_value: '200000',
    });
    expect(view.lenses.find((l) => l.id === 'net_worth')!.state).toBe(
      'no_signals',
    );
    expect(state(view, 'liquidity').state).toBe('watch');
    expect(view.situation.headline).toBe(
      'Los ingresos cubren el mes, pero el colchón de seguridad es reducido.',
    );
  });

  it('shows one gap once, and keeps declared doubts out of the figures', () => {
    const { view } = personal({
      income_net: '1000',
      exp_food: '900',
      cash: '100',
      saving_monthly: '0',
      upcoming: '600',
      loss_months: 'over6',
    });
    expect(view.problems.filter((p) => p.impact.monthlyGap)).toHaveLength(1);
    // A confirmed shortfall has its own problem and still no second gap.
    expect(problem(view, 'upcoming')!.explanations).toEqual([]);
    expect(problem(view, 'upcoming')!.confidence).toBe('medium');
    expect(view.declared.map((s) => s.text).join(' ')).toContain(
      'No coincide con las cifras',
    );
  });

  it('puts arrears on a shared debt in the own view too', () => {
    const { result } = run(
      'combined',
      couple({
        ...loan,
        debt_owner: 'shared',
        debt_payer: 'shared_home',
        debt_share: '50',
        debt_pays: '50',
        debt_part_basis: 'percent',
        debt_part_pct: '50',
        debt_arrears: 'yes',
      }),
    );
    for (const view of result.views) {
      expect(problem(view, 'arrears'), view.perspective).toBeDefined();
    }
  });

  it('treats a reported legal process as urgent', () => {
    const { view } = personal({
      ...loan,
      debt_arrears: 'yes',
      distress: ['embargo'],
    });
    expect(view.problems[0]!.statements.map((s) => s.text).join(' ')).toContain(
      'un embargo',
    );
  });

  it('keeps severity when the data is doubtful', () => {
    const sound = personal({ ...loan, debt_arrears: 'yes' });
    const doubtful = personal({
      ...loan,
      debt_balance: '50',
      debt_arrears: 'yes',
    });
    const a = problem(sound.view, 'arrears')!;
    const b = problem(doubtful.view, 'arrears')!;
    expect(b.severity).toBe(a.severity);
    expect(a.confidence).toBe('high');
    expect(b.confidence).toBe('low');
    expect(b.confirmFirst).toBe(true);
    expect(b.effectiveLevel).toBe(1);
  });
});

/* ---- Invariants over every household above and the shared fixtures ---- */

const cases: [string, AssessmentMode, Replies][] = [
  ...scenarios.map(
    (s) => [s.name, s.mode, s.replies] as [string, AssessmentMode, Replies],
  ),
  [
    'couple under strain',
    'combined',
    couple({
      exp_contribution: '2500',
      saving_monthly: '0',
      cash: '100',
      cash_own: '50',
      hidden: 'often',
      avoidance: 'often',
      impulse: 'always',
      unneeded: 'often',
      budget: 'no',
      support: 'yes',
      small_count: '10',
      small_each: '5',
      small_value: 'no',
    }),
  ],
  [
    'household under strain',
    'household',
    couple({
      'income_net:a1': '600',
      'income_net:a2': '500',
      saving_monthly: '0',
      cash: '100',
      budget: 'no',
      impulse: 'often',
    }),
  ],
];

describe.each(cases)('invariants: %s', (_, mode, replies) => {
  const { result, findings } = run(mode, replies);

  it.each(result.views.map((v) => [`${v.audience} ${v.perspective}`, v]))(
    '%s view',
    (_, view) => {
      expect(view.dimensions).toHaveLength(10);
      for (const d of view.dimensions) {
        if (d.state === 'not_assessable') {
          expect(d.blockers.length, d.id).toBeGreaterThan(0);
        }
        if (d.state === 'no_signals') expect(d.blockers, d.id).toEqual([]);
      }
      const placed = view.problems.flatMap((p) => [
        p.anchor,
        ...p.related.map((r) => r.signal),
      ]);
      expect(new Set(placed).size).toBe(placed.length);
      const raised = view.dimensions.flatMap((d) =>
        d.state === 'attention' || d.state === 'watch' ? d.signals : [],
      );
      const concerns = findings.filter(
        (f) =>
          raised.includes(f.id) &&
          (f.status === 'problem' || f.status === 'warning'),
      );
      for (const f of concerns) expect(placed, f.id).toContain(f.id);

      for (const p of view.problems) {
        expect(p.refs.length, p.id).toBeGreaterThan(0);
        for (const s of p.statements.filter((x) => x.kind !== 'unknown')) {
          expect(s.refs.length, s.text).toBeGreaterThan(0);
        }
      }
      for (const s of [...view.strengths, ...view.scenarios, ...view.figures]) {
        expect(s.refs.length, s.id).toBeGreaterThan(0);
      }
      expect(text(view)).not.toMatch(
        /\bcaras?\b|puntuación|tienes derecho|deberías|\bundefined\b|\bNaN\b/i,
      );
      if (view.audience === 'shared') {
        const own = findings.filter((f) => f.perspective === 'individual');
        for (const f of own) expect(text(view)).not.toContain(f.id);
        expect(text(view)).not.toMatch(
          /impulso|presupuesto\b|ayudarte|answer:(hidden|overspend|avoidance|impulse|unneeded|budget|support)\b|_own/,
        );
      }
    },
  );
});

describe('P04.3 report data', () => {
  it('splits the month from the figures, with no invented parts', () => {
    const { view } = personal();
    const { income, out, slices } = view.distribution;
    expect(income!.amount).toEqual({ min: 150_000, max: 150_000 });
    expect(income!.annual.min).toBe(1_800_000);
    expect(out!.amount.min).toBe(120_000);
    expect(slices.map((s) => [s.id, s.amount.min])).toEqual([
      ['essential', 100_000],
      ['non_essential', 20_000],
    ]);
  });

  it('gives no split when the income or spending is unknown', () => {
    const { view } = personal({ income_net: 'unknown', exp_food: 'unknown' });
    expect(view.distribution).toEqual({ income: null, out: null, slices: [] });
  });

  it('says why each problem matters, with its evidence', () => {
    const { view } = personal({ exp_housing: '1400' });
    expect(view.problems.length).toBeGreaterThan(0);
    for (const found of view.problems) {
      expect(found.why).not.toBe('');
      expect(found.evidence.length).toBeGreaterThan(0);
    }
  });

  it('never reassures a shared view about what it cannot read', () => {
    const shared = (credit: string) =>
      run('combined', couple({ credit_essentials: credit })).result.views.find(
        (v) => v.audience === 'shared',
      )!;
    const clean = shared('never');
    for (const id of ['debt', 'recurring', 'sustainability'] as const) {
      expect(state(clean, id).state, id).not.toBe('no_signals');
    }
    expect(clean.situation.headline).not.toContain('No vemos señales');
    const home = run('combined', couple({ credit_essentials: 'monthly' }))
      .result.views[1]!;
    expect(state(home, 'debt').state).not.toBe('no_signals');
    // The hidden answer changes nothing that can be seen.
    expect(shared('monthly')).toEqual(clean);
  });
});
