import { describe, expect, it } from 'vitest';
import { couple, loan, person, run, type Replies } from '../plan/fixtures';
import { reduceSpending } from '../plan/simulate';
import { adjustable } from './spending';

/* P05.2A: the same leisure spending in different situations. Invented data. */
const same: Replies = { exp_leisure: '200', exp_health: '60' };

const of = (replies: Replies) => {
  const { input, view } = run('personal', person({ ...same, ...replies }));
  return {
    input,
    view,
    finding: input.findings.find((f) => f.rule === 'spending.affordability'),
    item: (id: string) => view.spending.items.find((i) => i.id === id),
    leisure: view.spending.items.find((i) => i.id === 'leisure')!,
    g3: view.proposals.find((p) => p.strategy === 'G3'),
  };
};

describe('P05.2A: the same amount, different situations', () => {
  it('deficit: hard to afford, said without judging, never doubled', () => {
    const s = of({ income_net: '1100', saving_monthly: '0', cash: '300' });
    expect(s.view.spending.pressure).toBe('incompatible');
    expect(s.leisure).toMatchObject({
      class: 'excessive',
      reducibility: 'potential',
    });
    expect(s.finding).toMatchObject({
      status: 'warning',
      impact: {
        monthly: { min: 20_000, max: 20_000 },
        annual: { min: 240_000, max: 240_000 },
      },
    });
    expect(s.g3?.impact?.monthly).toEqual({ min: 0, max: 20_000 });
    // It hangs from the deficit instead of opening a second problem.
    const problems = s.input.diagnosis.views[0]!.problems;
    expect(
      problems.filter((p) => p.anchor.startsWith('spending.affordability')),
    ).toEqual([]);
  });

  it('healthy margin: the same spending raises nothing', () => {
    const s = of({ income_net: '3000', cash: '12000', saving_monthly: '800' });
    expect(s.view.spending.pressure).toBe('none');
    expect(s.leisure.class).toBe('discretionary');
    expect(s.finding).toBeUndefined();
    expect(s.g3).toBeUndefined();
  });

  it('arrears: hard to afford even with a positive month', () => {
    const s = of({
      ...loan,
      debt_arrears: 'yes',
      income_net: '2500',
    });
    expect(s.view.spending.reasons).toContain('Hay pagos atrasados.');
    expect(s.leisure.class).toBe('excessive');
    expect(s.item('instalments')).toMatchObject({
      class: 'committed',
      reducibility: 'protected',
    });
  });

  it('little cash or irregular income: noted, not called excessive', () => {
    const little = of({ income_net: '2500', cash: '200' });
    expect(little.view.spending.pressure).toBe('fragile');
    expect(little.leisure.class).toBe('discretionary');
    expect(little.finding?.status).toBe('context');

    const irregular = of({
      income_regularity: 'irregular',
      income_month1: '2600',
      income_month2: '2400',
      income_month3: '2500',
      cash: '12000',
    });
    expect(irregular.view.spending.pressure).toBe('fragile');
    expect(irregular.leisure.class).toBe('discretionary');
  });

  it('needs marked as not essential are still never cut', () => {
    const s = of({
      income_net: '900',
      saving_monthly: '0',
      exp_essential: ['none'],
    });
    for (const id of ['food', 'utilities']) {
      expect(s.item(id)?.class).toBe('optimisable');
    }
    expect(s.item('health')).toMatchObject({
      class: 'essential',
      reducibility: 'protected',
    });
    expect(adjustable(s.view.spending.items).map((i) => i.id)).toEqual([
      'leisure',
    ]);
    expect(s.g3?.impact?.monthly.max).toBe(20_000);
  });

  it('leisure declared essential keeps its context', () => {
    const s = of({
      income_net: '900',
      saving_monthly: '0',
      exp_essential: ['housing', 'food', 'leisure'],
    });
    expect(s.leisure).toMatchObject({
      class: 'discretionary',
      reducibility: 'declared_essential',
    });
    expect(s.g3).toBeUndefined();
    expect(s.finding?.context.join(' ')).toContain('esencial');
  });

  it('unused and overlapping subscriptions are inside the total, not added', () => {
    const s = of({
      income_net: '900',
      saving_monthly: '0',
      exp_subscriptions: '45',
      subs_issues: ['duplicate', 'unused'],
      subs_waste: '20',
      subs_cancel: 'now',
    });
    expect(s.item('subscriptions_waste')).toMatchObject({
      class: 'underused',
      reducibility: 'confirmed',
      additive: false,
    });
    expect(s.finding?.impact?.monthly.max).toBe(24_500);
  });

  it('missing information is said, not assumed', () => {
    const s = of({ exp_leisure: 'unknown', income_net: '900' });
    expect(s.leisure).toMatchObject({
      amount: null,
      reducibility: 'insufficient',
    });
    expect(s.g3).toBeUndefined();
  });

  it('the home never reads personal purchases', () => {
    const { plan } = run(
      'combined',
      couple({
        'exp_personal:a1': '900',
        'exp_personal_essential:a1': '50',
        'income_net:a1': '500',
      }),
    );
    for (const view of plan.views) {
      const ids = view.spending.items.map((i) => i.id);
      if (view.perspective === 'household') {
        expect(ids).not.toContain('personal');
        expect(ids).not.toContain('small_spending');
      } else {
        expect(ids).toContain('personal');
      }
    }
  });
});

describe('P05.2A simulation', () => {
  const s = of({ income_net: '1100', saving_monthly: '0' });
  const items = adjustable(s.view.spending.items).map((i) => ({
    ...i,
    amount: i.amount!,
  }));

  it('adds cuts typed per category, monthly', () => {
    const result = reduceSpending(items, s.view.baseline, { leisure: 8_000 });
    expect(result.change).toEqual({ min: 8_000, max: 8_000 });
    expect(result.uses).toEqual(['discretionary']);
  });

  it('refuses an empty cut or more than is spent', () => {
    expect(reduceSpending(items, s.view.baseline, {}).status).toBe(
      'not_calculable',
    );
    expect(
      reduceSpending(items, s.view.baseline, { leisure: 90_000 }).status,
    ).toBe('not_calculable');
  });
});
