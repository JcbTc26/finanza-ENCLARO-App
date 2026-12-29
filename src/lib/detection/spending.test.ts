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

describe('P05.2B: optional detail of declared spending', () => {
  const detail: Replies = {
    exp_leisure: '300',
    exp_food: '400',
    exp_other: '200',
    exp_annual: '2400',
    out_amount: '160',
    out_times: '8',
    delivery_amount: '80',
    delivery_times: '4',
    shopping_amount: '50',
    holiday_amount: '1200',
    spend_committed: ['holiday_amount'],
    spend_valued: ['shopping_amount'],
  };
  const stable = of({
    ...detail,
    income_net: '3000',
    cash: '12000',
    saving_monthly: '800',
  });
  const vulnerable = of({ ...detail, income_net: '2500', cash: '200' });
  const deficit = of({
    ...detail,
    income_net: '1100',
    saving_monthly: '0',
    cash: '300',
  });

  it('reads the same parts differently in each situation', () => {
    expect(stable.item('out_amount')?.class).toBe('discretionary');
    expect(vulnerable.item('out_amount')?.class).toBe('discretionary');
    expect(deficit.item('out_amount')?.class).toBe('excessive');
    expect(deficit.item('holiday_amount')).toMatchObject({
      class: 'committed',
      reducibility: 'protected',
    });
  });

  it('offers opportunities with a positive month, without a problem', () => {
    const found = stable.input.findings.find(
      (f) => f.rule === 'spending.optimisation',
    );
    expect(found).toMatchObject({ status: 'context', severity: null });
    expect(
      stable.input.findings.some((f) => f.rule === 'spending.affordability'),
    ).toBe(false);
    const g4 = stable.view.proposals.find((p) => p.strategy === 'G4');
    // 160 out and 80 delivery: the valued and the booked ones stay out.
    expect(g4?.impact?.monthly).toEqual({ min: 0, max: 24_000 });
    expect(g4?.optional).toBe(true);
    expect(stable.view.spending.scenarios).toContainEqual(
      expect.objectContaining({
        id: 'less_often',
        monthly: { min: 4_000, max: 4_000 },
      }),
    );
  });

  it('never counts a part twice', () => {
    // Leisure already holds going out; delivery sits inside food, a need.
    expect(deficit.item('out_amount')?.additive).toBe(false);
    expect(deficit.item('delivery_amount')?.additive).toBe(true);
    const items = deficit.view.spending.items.filter(
      (i): i is typeof i & { amount: NonNullable<typeof i.amount> } =>
        i.amount !== null,
    );
    const both = reduceSpending(items, deficit.view.baseline, {
      leisure: 5_000,
      out_amount: 5_000,
    });
    expect(both.status).toBe('not_calculable');
    expect(
      reduceSpending(items, deficit.view.baseline, { out_amount: 5_000 })
        .status,
    ).toBe('ok');
  });

  it('does not use a part larger than its category', () => {
    const s = of({
      exp_leisure: '100',
      out_amount: '150',
      income_net: '3000',
      cash: '12000',
    });
    expect(s.item('out_amount')).toMatchObject({
      class: 'unknown',
      reducibility: 'insufficient',
      additive: false,
    });
  });

  it('confirmed duplicates are a declared scenario, not a saving', () => {
    const s = of({
      income_net: '3000',
      cash: '12000',
      exp_subscriptions: '45',
      subs_issues: ['duplicate'],
      subs_waste: '20',
      subs_cancel: 'now',
    });
    expect(s.view.spending.scenarios).toContainEqual(
      expect.objectContaining({
        id: 'declared',
        monthly: { min: 2_000, max: 2_000 },
      }),
    );
  });

  it('asks nothing of anyone by force', () => {
    const s = of({ income_net: '3000' });
    const asked = s.input.questionnaire.steps.filter((x) =>
      /^(out|delivery|shopping|tech|holiday|spend)_/.test(x.question.id),
    );
    expect(asked.every((x) => !x.question.required)).toBe(true);
    expect(asked.every((x) => x.tier === 'extra')).toBe(true);
  });
});
