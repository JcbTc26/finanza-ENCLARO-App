import { describe, expect, it } from 'vitest';
import { couple, person, run, type Replies } from './plan/fixtures';
import { matrix } from './qa-04.fixtures';

/*
 * QA-04: the whole pipeline over representative households. Expected figures
 * are worked out by hand, in euros a month unless said.
 */
const results = Object.fromEntries(
  Object.entries(matrix).map(([name, [mode, replies]]) => [
    name,
    run(mode, { loss_months: 'unknown', ...replies }),
  ]),
);

/**
 * [income, spending, instalments, margin, cash, months covered, net worth]
 * of the first view. Null means it must not be calculable.
 */
type Row = [
  [number, number] | number | null,
  number | null,
  number | null,
  [number, number] | number | null,
  number | null,
  number | null,
  number | null,
];
const byHand: Record<string, Row> = {
  lowIncomeSustainable: [1000, 660, 0, 340, 4000, 6.9, 4000],
  highIncomeDeficit: [5000, 3900, 1400, -300, 2000, 0.45, -38000],
  essentialsUncovered: [1200, 1500, 0, -300, 200, 0.14, 200],
  heavyHousing: [1500, 1700, 0, -200, 500, 0.33, 500],
  necessaryVehicle: [1500, 1420, 350, -270, 6000, 4.38, 3000],
  optionalVehicle: [1500, 1420, 350, -270, 6000, 4.38, 3000],
  overdue: [1500, 1200, 100, 200, 100, 0.09, -4900],
  debtFree: [1500, 1200, 0, 300, 6000, 6, 6000],
  assetRichCashPoor: [1500, 1200, 0, 300, 200, 0.2, 250200],
  irregular: [[900, 2400], 1200, 0, [-300, 1200], 6000, 6, 6000],
  dependantsOneIncome: [2400, 1400, 0, 1000, 12000, 9.23, 12000],
  stable: [2500, 1200, 0, 1300, 12000, 12, 12000],
  vulnerableMember: [500, 550, 0, -50, 200, null, 200],
  // Half of a 10.000 € loan is attributed; 150 € of the instalment is paid.
  externalCoBorrower: [1500, 1200, 150, 150, 6000, 5.22, 1000],
  missingAndEstimated: [null, null, null, null, null, null, null],
  contradictory: [1500, 1200, 0, 300, 6000, 6, 6000],
  upcomingPayments: [1500, 1200, 0, 300, 500, 0.5, 500],
};

const cents = (v: [number, number] | number | null) =>
  v === null
    ? null
    : Array.isArray(v)
      ? { min: Math.round(v[0] * 100), max: Math.round(v[1] * 100) }
      : { min: Math.round(v * 100), max: Math.round(v * 100) };

describe('QA-04: figures worked out by hand', () => {
  it('covers every scenario', () => {
    expect(Object.keys(byHand).sort()).toEqual(Object.keys(matrix).sort());
  });

  it.each(Object.entries(byHand))('%s', (name, row) => {
    const { input, diagnosis } = results[name]!;
    const figures = input.calculation[diagnosis.views[0]!.perspective]!;
    const got = [
      figures.income,
      figures.expenses,
      figures.debtService,
      figures.cashFlow,
      figures.availableCash,
      figures.essentialAndDebtCoverage,
      figures.netWorth,
    ].map((o) => (o.status === 'complete' ? o.value : null));
    // Coverage is kept in hundredths of a month, like money in cents.
    expect(got).toEqual(row.map(cents));
  });

  it('keeps yearly costs out of essentials and spreads them by month', () => {
    const figures =
      results.necessaryVehicle!.input.calculation.individual!.irregularExpenses;
    expect(figures).toMatchObject({ value: { min: 10_000, max: 10_000 } });
  });

  it('keeps a co-borrower fully exposed', () => {
    const { individual } = results.externalCoBorrower!.input.calculation;
    expect(individual!.debtBalance).toMatchObject({
      value: { max: 500_000 },
    });
    expect(individual!.debtExposure).toMatchObject({
      value: { max: 1_000_000 },
    });
  });

  it('simulates a 30 % income drop on 2.500 €', () => {
    const drop = results.stable!.diagnosis.views[0]!.scenarios.find(
      (s) => s.id === 'income_drop_30',
    )!;
    // 1.750 in, 1.200 out.
    expect(drop.monthlyMargin).toEqual({ min: 55_000, max: 55_000 });
    expect(drop.kind).toBe('simulation');
  });
});

describe.each(Object.keys(matrix))('QA-04 consistency: %s', (name) => {
  const { input, diagnosis, plan } = results[name]!;

  it.each(plan.views.map((v, i) => [`${v.audience}-${v.perspective}`, i]))(
    '%s agrees across layers',
    (_, i) => {
      const view = diagnosis.views[i as number]!;
      const proposal = plan.views[i as number]!;
      const figures = input.calculation[view.perspective]!;
      const flow =
        figures.cashFlow.status === 'complete' ? figures.cashFlow.value : null;
      const headline = view.situation.headline;
      const titles = view.problems.map((p) => p.title).join(' ');
      const strengths = view.strengths.map((s) => s.text).join(' ');

      if (!flow) expect(headline).not.toMatch(/No vemos señales/);
      if (flow && flow.min >= 0) {
        expect(titles).not.toMatch(/Los gastos superan a los ingresos/);
        expect(proposal.gap).toEqual({ min: 0, max: 0 });
      }
      if (flow && flow.max < 0) {
        expect(headline).not.toMatch(/No vemos señales|cubren el mes/);
        expect(strengths).not.toMatch(/Cada mes quedan/);
        expect(proposal.stage).not.toBe('consolidation');
      }
      // Nothing long-term while something urgent is open.
      if (view.problems.some((p) => p.override !== null)) {
        for (const p of proposal.proposals) {
          expect(['protection', 'stabilisation']).toContain(p.stage);
        }
        expect(headline).not.toMatch(/No vemos señales/);
      }
      for (const p of proposal.proposals) {
        if (!p.impact) continue;
        expect(p.impact.annual).toEqual({
          min: p.impact.monthly.min * 12,
          max: p.impact.monthly.max * 12,
        });
        expect(['hypothetical', 'declared']).toContain(p.impact.state);
      }
      // Spending opportunities never exceed what is spent.
      const spent =
        figures.expenses.status === 'complete'
          ? figures.expenses.value.max
          : null;
      const counted = proposal.spending.items
        .filter((x) => x.additive && x.class !== 'committed' && x.amount)
        .reduce((n, x) => n + x.amount!.max, 0);
      if (spent !== null) expect(counted).toBeLessThanOrEqual(spent);
    },
  );
});

describe('QA-04: priorities', () => {
  const first = (name: string) => results[name]!.plan.views[0]!.proposals[0]!;

  it('puts needs, arrears and deficit before minor spending', () => {
    expect(first('essentialsUncovered').strategy).toBe('N1');
    expect(first('overdue').strategy).toBe('N2');
    expect(first('highIncomeDeficit').strategy).toBe('F2');
    expect(first('upcomingPayments').strategy).toBe('N4');
  });

  it('does not let wealth hide a thin cushion', () => {
    const view = results.assetRichCashPoor!.diagnosis.views[0]!;
    expect(view.problems[0]!.title).toMatch(/colchón/);
  });

  it('shows a vulnerable person inside a solvent home', () => {
    const view = results.vulnerableMember!.diagnosis.views[0]!;
    expect(view.situation.headline).toMatch(/en lo tuyo salen más gastos/);
  });
});

describe('QA-04: editing an answer leaves nothing behind', () => {
  const before: Replies = person({
    income_net: '1000',
    exp_subscriptions: '40',
    subs_issues: ['unused'],
    subs_waste: '15',
    subs_cancel: 'now',
    exp_leisure: '200',
    out_amount: '100',
    saving_monthly: '0',
  });
  const rules = (replies: Replies) => {
    const r = run('personal', replies);
    return {
      rules: r.input.findings.map((f) => f.rule),
      strategies: r.view.proposals.map((p) => p.strategy),
      items: r.view.spending.items.map((i) => i.id),
    };
  };

  it('removes findings, strategies and items that no longer apply', () => {
    const old = rules(before);
    expect(old.rules).toContain('budget.deficit');
    expect(old.strategies).toContain('G1');
    expect(old.items).toContain('out_amount');

    // The stale detail answers stay in the replies and must be ignored.
    const now = rules({
      ...before,
      income_net: '3000',
      exp_subscriptions: '0',
      exp_leisure: '0',
      saving_monthly: '500',
    });
    expect(now.rules).not.toContain('budget.deficit');
    expect(now.rules).not.toContain('subscriptions.unused_or_duplicate');
    expect(now.strategies).not.toContain('G1');
    expect(now.strategies).not.toContain('F2');
    expect(now.items).not.toContain('out_amount');
    expect(now.items).not.toContain('subscriptions_waste');
  });
});

/*
 * Non-interference: changing only private answers must not change a byte of
 * what other people can be shown.
 */
describe.each(['household', 'combined'] as const)(
  'QA-04 privacy: %s',
  (mode) => {
    const seen = (replies: Replies) => {
      const { diagnosis, plan } = run(mode, replies);
      return diagnosis.views.flatMap((v, i) =>
        v.perspective === 'household' ? [[v, plan.views[i]]] : [],
      );
    };
    const home = couple({
      exp_leisure: '300',
      exp_essential: ['housing', 'food'],
      income_sources: ['salary'],
      'income_net:a1': '900',
      'income_net:a2': '900',
      saving_monthly: '0',
      saving_own: '0',
    });

    it('habits never reach the home view', () => {
      const habits: Replies = {
        impulse: 'often',
        unneeded: 'often',
        overspend: 'often',
        avoidance: 'often',
        hidden: 'often',
        budget: 'no',
      };
      expect(seen({ ...home, ...habits })).toEqual(seen(home));
    });

    it.runIf(mode === 'combined')(
      'own money never reaches the home view',
      () => {
        expect(
          seen({ ...home, cash_own: '10', saving_own: '0', cash_joint: '5' }),
        ).toEqual(seen(home));
      },
    );
  },
);
