import { describe, expect, it } from 'vitest';
import { car, loan, person, run, scenarios, type Replies } from './fixtures';
import {
  EDUCATIONAL_NOTICE,
  MINOR_WARNING,
  planImprovement,
  PRIVATE_DEBT_NOTICE,
} from './plan';
import type { PlanView, StrategyId } from './types';

const of = (name: string, at = 0) => {
  const [mode, replies] = scenarios[name]!;
  return run(mode, replies).plan.views[at]!;
};
const ids = (view: PlanView) => view.proposals.map((p) => p.strategy);
const get = (view: PlanView, id: StrategyId) =>
  view.proposals.find((p) => p.strategy === id);
const deferred = (view: PlanView) =>
  Object.fromEntries(view.deferred.map((d) => [d.strategy, d.reason]));
const personal = (replies: Replies) =>
  run('personal', person(replies)).plan.views[0]!;

describe('P05.2 scenarios', () => {
  it('essentials above income: protect first, minor cuts are not the answer', () => {
    const view = of('uncovered');
    expect(view.stage).toBe('protection');
    expect(ids(view).slice(0, 2)).toEqual(['N1', 'F3']);
    expect(view.gap).toEqual({ min: 30_000, max: 30_000 });
    expect(view.minorCannotCover).toBe(true);
    expect(view.summary).toContain(MINOR_WARNING());
    expect(get(view, 'G3')).toMatchObject({
      coversGap: 'not_enough',
      kind: 'minor',
      optional: true,
    });
    expect(view.resources.map((r) => r.id)).toContain('minimum_income');
  });

  it('overdue debt and little cash: no extra payment, no savings goal', () => {
    const view = of('arrears');
    expect(ids(view)[0]).toBe('N2');
    expect(get(view, 'D6')?.stage).toBe('protection');
    expect(ids(view)).not.toContain('D3');
    expect(ids(view)).not.toContain('L2');
    expect(deferred(view)).toMatchObject({
      D3: 'protect_first',
      L2: 'protect_first',
    });
  });

  it('a high income does not hide commitments that do not fit', () => {
    const view = of('highIncome');
    expect(ids(view)[0]).toBe('F2');
    expect(ids(view)).toEqual(expect.arrayContaining(['V1', 'D6', 'D5']));
    expect(deferred(view)).toMatchObject({ D3: 'deficit_first' });
    expect(ids(view)).not.toContain('P1');
  });

  it('housing behind a deficit: review it, compare only if there is another', () => {
    const view = of('housing');
    expect(ids(view)).toEqual(expect.arrayContaining(['F2', 'V1', 'V2']));
    expect(get(view, 'V2')?.optional).toBe(true);
    const staying = personal({
      exp_housing: '1100',
      exp_food: '300',
      home_alternative: 'no',
      saving_monthly: '0',
    });
    expect(ids(staying)).not.toContain('V2');
    expect(deferred(staying).V2).toBe('ruled_out');
  });

  it('a car with alternatives may be reviewed; a necessary one stays', () => {
    const optional = of('optionalCar');
    expect(ids(optional)).toContain('C2');
    expect(ids(optional)).not.toContain('C3');
    expect(get(optional, 'C2')?.impact).toBeNull();
    const necessary = of('necessaryCar');
    expect(ids(necessary)).toContain('C3');
    expect(ids(necessary)).not.toContain('C2');
    expect(deferred(necessary).C2).toBe('ruled_out');
  });

  it('a low income well managed gets no corrective advice', () => {
    const view = of('lowIncomeSound');
    expect(ids(view)).toEqual(['P1', 'P2']);
    expect(view.stage).toBe('consolidation');
  });

  it('small purchases cannot resolve a large deficit', () => {
    const view = of('smallSpending');
    const small = get(view, 'G2')!;
    expect(small).toMatchObject({ coversGap: 'not_enough', kind: 'minor' });
    expect(small.impact).toMatchObject({
      state: 'declared',
      monthly: { min: 0, max: 6500 },
    });
    expect(small.priority.rank).toBeGreaterThan(get(view, 'F2')!.priority.rank);
    expect(view.summary).toContain(MINOR_WARNING());
  });

  it('irregular income with dependants: a wider cushion and a plan for low months', () => {
    const view = of('irregularDependent');
    expect(view.liquidity.months).toBe(6);
    expect(view.liquidity.reasons).toHaveLength(2);
    expect(ids(view)).toEqual(expect.arrayContaining(['I1', 'I2']));
  });

  it('positive net worth is not liquidity', () => {
    const view = of('richNoCash');
    expect(ids(view)).toEqual(['L2']);
    expect(get(view, 'L2')?.impactNote).toContain('3 meses');
  });

  it('personal vulnerability stays out of the household plans', () => {
    const [mode, replies] = scenarios.vulnerableMember!;
    const [mine, home, shared] = run(mode, replies).plan.views;
    expect(ids(mine!)).toEqual(expect.arrayContaining(['F2', 'H2']));
    expect(mine!.gap!.min).toBeGreaterThan(0);
    for (const view of [home!, shared!]) {
      expect(view.gap).toEqual({ min: 0, max: 0 });
      expect(view.notices).toContain(PRIVATE_DEBT_NOTICE());
      expect(JSON.stringify(view)).not.toContain(':individual');
      expect(ids(view).filter((id) => /^[DG]|H1|H3/.test(id))).toEqual([]);
    }
  });

  it('stable finances: keep what works, investing only as a caution', () => {
    const view = of('stable');
    expect(ids(view)).toEqual(['P1', 'P2']);
    expect(view.notices).toContain(EDUCATIONAL_NOTICE());
    expect(JSON.stringify(view.proposals)).not.toMatch(
      /acciones|fondo de inversión|depósito a|criptomoneda|plan de pensiones/i,
    );
  });

  it('missing information asks for it instead of proposing', () => {
    const view = of('unknown');
    expect(ids(view)).toEqual(['F1']);
    expect(view.gap).toBeNull();
    expect(get(view, 'F1')!.missing.length).toBeGreaterThan(0);
    expect(get(view, 'F1')!.impact).toBeNull();
  });

  it('contradictory information goes first and lowers confidence', () => {
    const view = personal({ saving_monthly: '900' });
    expect(ids(view)[0]).toBe('F1');
    expect(ids(view)).not.toContain('P2');
  });
});

describe('P05.2 guarantees', () => {
  const all = Object.values(scenarios).map(([mode, replies]) =>
    run(mode, replies),
  );

  it('is deterministic and leaves its inputs alone', () => {
    for (const { input, plan } of all) {
      const before = JSON.stringify(input);
      expect(planImprovement(input)).toEqual(plan);
      expect(JSON.stringify(input)).toBe(before);
    }
  });

  it('gives every proposal the required fields and a stable identifier', () => {
    for (const { plan } of all) {
      for (const view of plan.views) {
        const found = view.proposals.map((p) => p.id);
        expect(new Set(found).size).toBe(found.length);
        view.proposals.forEach((p, i) => {
          expect(p.id).toMatch(/^[A-Z]\d:(individual|household)(:\w+)?$/);
          expect(p.priority.rank).toBe(i + 1);
          expect(p.objective && p.text && p.scope.label).toBeTruthy();
          expect(p.completion.length).toBeGreaterThan(0);
          if (p.impact) {
            expect(p.impact.annual.max).toBe(p.impact.monthly.max * 12);
          }
        });
      }
    }
  });

  it('keeps long-term steps out while something urgent is open', () => {
    for (const { plan } of all) {
      for (const view of plan.views) {
        if (view.stage !== 'protection') continue;
        expect(
          view.proposals.filter((p) =>
            ['recovery', 'consolidation'].includes(p.stage),
          ),
        ).toEqual([]);
      }
    }
  });

  it('never talks of guarantees, scores or blame', () => {
    const text = JSON.stringify(all.map((r) => r.plan));
    expect(text).not.toMatch(
      /puntuación|tienes derecho|deberías|te garantiza|despilfarr|malgast/i,
    );
  });

  it('keeps habits in one’s own view only', () => {
    const habits = { impulse: 'often', budget: 'no', saving_monthly: '0' };
    const mine = personal({ ...habits, exp_leisure: '400' });
    expect(ids(mine)).toEqual(expect.arrayContaining(['H1', 'H3']));
    const home = run('household', {
      adults: '2',
      living: 'partner',
      income_sources: ['salary'],
      income_net: '1500',
      exp_housing: '900',
      exp_food: '500',
      exp_leisure: '400',
      exp_essential: ['housing', 'food'],
      debt_types: ['none'],
      ...habits,
    }).plan.views[0]!;
    expect(ids(home).filter((id) => id === 'H1' || id === 'H3')).toEqual([]);
    expect(JSON.stringify(home)).not.toContain('impulso');
  });

  it('offers to compare methods only with a cushion left and nothing urgent', () => {
    const two: Replies = {
      income_net: '2500',
      debt_types: ['personal_loan', 'credit_card'],
      debt_balance: '3000',
      debt_payment: '100',
      card_payment: 'partial',
      cash: '20000',
    };
    const view = personal(two);
    expect(ids(view)).toEqual(expect.arrayContaining(['D2', 'D3', 'D4']));
    expect(get(view, 'D4')?.simulations).toEqual(['debt_methods']);
    const thin = personal({ ...two, cash: '1000' });
    expect(deferred(thin)).toMatchObject({
      D3: 'liquidity_first',
      D4: 'liquidity_first',
    });
  });

  it('drops public support pages once their check has expired', () => {
    const [mode, replies] = scenarios.uncovered!;
    const later = run(mode, replies, '2027-09').plan.views[0]!;
    expect(later.resources).toEqual([]);
    expect(get(later, 'F3')?.options.join()).not.toContain('bono social');
  });

  it('does not invent a car plan without its costs', () => {
    const view = personal({
      ...car,
      vehicle_running: 'unknown',
      vehicle_fixed: 'unknown',
    });
    expect(ids(view)).toContain('C1');
  });

  it('accepts a single loan without proposing to restructure it', () => {
    const view = personal({ ...loan, saving_monthly: '100' });
    expect(ids(view)).not.toContain('D5');
    expect(ids(view)).not.toContain('D4');
  });
});

describe('P05.3 contracts for the interface', () => {
  const views = Object.values(scenarios).flatMap(
    ([mode, replies]) => run(mode, replies).plan.views,
  );

  it('says for every proposal why it applies, and names what it defers', () => {
    for (const view of views) {
      for (const p of view.proposals) expect(p.basis, p.id).not.toEqual([]);
      for (const d of view.deferred) expect(d.title).toBeTruthy();
    }
  });

  it('hands debt figures only to views that may show them', () => {
    const one = run('personal', person(loan)).view;
    expect(one.debts).toEqual([
      expect.objectContaining({
        balance: 500_000,
        payment: 10_000,
        mortgage: false,
        arrears: false,
      }),
    ]);
    for (const view of views) {
      if (view.notices.length > 1) expect(view.debts).toEqual([]);
    }
  });
});

describe('P05.3 open data', () => {
  it('asks for the missing data instead of giving an empty plan', () => {
    const { view } = run(
      'personal',
      person({
        income_net: '2500',
        cash: '12000',
        saving_monthly: '500',
        other_overdue: 'unknown',
        credit_essentials: 'unknown',
      }),
    );
    expect(view.proposals.map((p) => p.title)).toEqual([
      'Completar los datos que faltan',
    ]);
    expect(view.proposals[0]!.basis).not.toEqual([]);
  });
});
