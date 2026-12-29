import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { couple, person, run, type Replies } from '../plan/fixtures';
import { matrix } from '../qa-04.fixtures';
import { scoreAssessment } from './assess';
import { PARAMS, scoreFrom, type Params, type ScoreInputs } from './score';
import { eur, figures, households, inputs } from './score-scenarios.fixtures';

/* P06.2: the experimental score. Invented figures, unapproved parameters. */
const exact = (i: ScoreInputs, p?: Params) => scoreFrom(i, p).score!.min;

const of = (mode: 'personal' | 'household' | 'combined', replies: Replies) =>
  scoreAssessment(run(mode, { loss_months: 'unknown', ...replies }).input);
const scenario = (name: string) => of(...matrix[name]!);

describe('P06: formula', () => {
  it('adds the weighted dimensions', () => {
    // Margin 10 % = 75; 3 months = 70; instalments 20 % = 70; steady = 100.
    // (40·75 + 30·70 + 15·70 + 15·100) / 100 = 76,5.
    expect(exact(inputs(2000, 1800, 400, 1200, 3600))).toBe(77);
  });

  it('gives the same score to the same ratios at any income', () => {
    for (const k of [1, 3, 10]) {
      expect(exact(inputs(1000 * k, 900 * k, 200 * k, 600 * k, 1800 * k))).toBe(
        77,
      );
    }
  });

  it.each([
    ['uncovered', inputs(1000, 1400, 0, 1200, 90000), 20],
    ['distress', inputs(3000, 1000, 0, 800, 90000, { distress: true }), 20],
    ['arrears', inputs(3000, 1000, 0, 800, 90000, { arrears: true }), 30],
    ['deficit', inputs(5000, 5300, 0, 3000, 90000), 39],
    [
      'upcoming',
      inputs(3000, 2000, 0, 1000, 2000, { upcoming: eur(9000) }),
      59,
    ],
    ['cushion', inputs(9000, 2000, 0, 1500, 1000), 69],
    [
      'low_month',
      inputs(3000, 1500, 0, 1200, 9000, { lowestIncome: eur(900) }),
      79,
    ],
  ])('limits the score: %s', (id, input, max) => {
    const result = scoreFrom(input);
    expect(result.caps.map((c) => c.id)).toContain(id);
    expect(result.score!.max).toBeLessThanOrEqual(max);
  });

  it('gives no score when something is missing or inconsistent', () => {
    for (const more of [
      { cash: null },
      { arrears: null },
      { income: null },
      { lowestIncome: 'unknown' as const },
      { upcoming: 'unknown' as const },
      { blocked: ['inconsistent_figures'] },
    ]) {
      const result = scoreFrom(inputs(2000, 1000, 0, 800, 5000, more));
      expect(result).toMatchObject({
        status: 'not_scorable',
        score: null,
        confidence: null,
      });
      expect(result.missing).not.toEqual([]);
    }
  });

  it('turns estimates into a span and lowers only the confidence', () => {
    const result = scoreFrom(
      inputs(2000, 1800, 0, 1200, 3600, {
        income: { min: 198_000, max: 202_000 },
        doubts: ['ranges'],
      }),
    );
    expect(result.score!.min).toBeLessThan(result.score!.max);
    expect(result.confidence).toBe('medium');
  });

  it('has low confidence when the span crosses a band', () => {
    const result = scoreFrom(
      inputs(2000, 1800, 0, 1200, 3600, {
        income: { min: 160_000, max: 260_000 },
        doubts: ['ranges'],
      }),
    );
    expect(result.confidence).toBe('low');
  });

  it('never goes down when one thing genuinely improves', () => {
    const grid = [0, 500, 900, 1000, 1100, 1500, 3000];
    let checked = 0;
    for (const income of grid) {
      for (const spent of grid) {
        for (const paid of [0, 200, 700]) {
          for (const cash of grid) {
            for (const low of [null, 600]) {
              const make = (i: number, s: number, p: number, c: number) =>
                exact(
                  inputs(i, s + p, p, s * 0.8 + p, c, {
                    lowestIncome: low === null ? null : eur(Math.min(low, i)),
                    upcoming: eur(800),
                  }),
                );
              const now = make(income, spent, paid, cash);
              expect(
                make(income + 100, spent, paid, cash),
              ).toBeGreaterThanOrEqual(now);
              expect(
                make(income, spent, paid, cash + 300),
              ).toBeGreaterThanOrEqual(now);
              expect(
                make(income, Math.max(0, spent - 100), paid, cash),
              ).toBeGreaterThanOrEqual(now);
              expect(
                make(income, spent, Math.max(0, paid - 100), cash),
              ).toBeGreaterThanOrEqual(now);
              checked++;
            }
          }
        }
      }
    }
    expect(checked).toBe(2058 * 1);
  });
});

describe('P06: on the existing pipeline', () => {
  const one = (name: string) => scenario(name)[0]!;

  it('does not reward income or wealth by themselves', () => {
    expect(one('lowIncomeSustainable').score!.min).toBeGreaterThanOrEqual(80);
    expect(one('highIncomeDeficit').score!.max).toBeLessThanOrEqual(39);
    expect(one('assetRichCashPoor').score!.max).toBeLessThanOrEqual(69);
  });

  it('keeps serious arrears visible', () => {
    expect(one('overdue').score!.max).toBeLessThanOrEqual(30);
  });

  it('separates steady from irregular income', () => {
    const steady = one('debtFree');
    const irregular = one('irregular');
    const stability = (s: typeof steady) =>
      s.dimensions.find((d) => d.id === 'stability')!.points!;
    expect(stability(steady).min).toBe(100);
    expect(stability(irregular).max).toBeLessThan(100);
    expect(irregular.confidence).toBe('medium');
    // A month that does not cover essentials cannot read as solid.
    expect(irregular.score!.max).toBeLessThanOrEqual(79);
  });

  it('gives no score without the data', () => {
    expect(one('missingAndEstimated')).toMatchObject({
      status: 'not_scorable',
      score: null,
    });
  });

  it('gives no score on contradictory figures', () => {
    expect(one('contradictory')).toMatchObject({
      status: 'not_scorable',
      score: null,
      confidence: null,
    });
  });

  it('scores the home apart; the person has no score in combined mode', () => {
    const [own, home] = scenario('vulnerableMember');
    // Own essentials are not asked when costs are shared.
    expect(own).toMatchObject({
      perspective: 'individual',
      status: 'not_scorable',
    });
    expect(home).toMatchObject({
      perspective: 'household',
      status: 'scored',
    });
  });

  it('ignores habits, preferences and discretionary labels', () => {
    const habits: Replies = {
      impulse: 'often',
      unneeded: 'often',
      budget: 'no',
      avoidance: 'often',
    };
    const score = (r: Replies) => of('personal', r)[0]!.score;
    expect(score(person(habits))).toEqual(score(person()));
    // Same money, spent on leisure or on a need: same score.
    expect(score(person({ exp_leisure: '300', exp_food: '400' }))).toEqual(
      score(person({ exp_leisure: '200', exp_food: '500' })),
    );
  });

  it('never lets own answers move the score of the home', () => {
    const home = couple();
    const seen = (r: Replies) => of('combined', r)[1]!;
    expect(seen({ ...home, cash_own: '10', impulse: 'often' }).score).toEqual(
      seen(home).score,
    );
  });

  it('is deterministic, versioned and traceable', () => {
    expect(one('stable')).toEqual(one('stable'));
    expect(one('stable').version).toBe('p06-experimental-0.2');
    expect(one('stable').refs).toContain('calc:individual.income');
  });

  it('is not used by any screen', () => {
    for (const dir of ['src/components', 'src/components/app', 'src/pages']) {
      for (const file of readdirSync(dir)) {
        if (!/\.(tsx|astro|ts)$/.test(file)) continue;
        expect(readFileSync(`${dir}/${file}`, 'utf8')).not.toMatch(
          /lib\/score/,
        );
      }
    }
  });
});

describe('P06: sensitivity', () => {
  /** Every scored scenario under one change of the parameters. */
  const shift = (params: Params) =>
    Object.entries(matrix).flatMap(([, [mode, replies]]) => {
      const { input } = run(mode, { loss_months: 'unknown', ...replies });
      const before = scoreAssessment(input, PARAMS);
      return scoreAssessment(input, params).flatMap((after, i) =>
        after.score ? [after.score.min - before[i]!.score!.min] : [],
      );
    });

  it('moves little when one weight changes by ten points', () => {
    for (const id of Object.keys(
      PARAMS.weights,
    ) as (keyof Params['weights'])[]) {
      for (const by of [-10, 10]) {
        const changes = shift({
          ...PARAMS,
          weights: { ...PARAMS.weights, [id]: PARAMS.weights[id] + by },
        });
        expect(Math.max(...changes.map(Math.abs))).toBeLessThanOrEqual(8);
      }
    }
  });
});

describe('P06.2A: boundaries and behaviour', () => {
  const score = (name: keyof typeof figures) => scoreFrom(figures[name]!);

  it.each([
    ['noMargin', 80],
    ['oneMonth', 81],
    ['threeMonths', 91],
    ['intermediate', 70],
    ['lowIncomeSustainable', 84],
    ['highIncomeDeficit', 33],
    ['cashFlowNoLiquidity', 69],
    ['irregularLowMonth', 76],
    ['upcomingCovered', 100],
    ['upcomingEatsCushion', 69],
    ['upcomingUncovered', 51],
  ])('scores %s', (name, expected) => {
    expect(score(name).score).toEqual({ min: expected, max: expected });
  });

  it('differs between two cases under the same cap', () => {
    const under = (cash: number) => exact(inputs(5000, 5300, 0, 3000, cash));
    expect(under(90000)).toBe(39);
    expect(under(3000)).toBeLessThan(39);
  });

  // A known cliff of the hard caps (S3): pinned so that it is not forgotten.
  it('drops sharply where a deficit begins', () => {
    expect(exact(inputs(2000, 2000, 0, 1200, 7200))).toBe(80);
    expect(exact(inputs(2000, 2001, 0, 1200, 7200))).toBe(39);
  });

  it('sets known payments aside before counting the cushion', () => {
    const result = score('upcomingEatsCushion');
    expect(result.resilience.months!.min).toBeLessThan(1);
    expect(result.vulnerabilities).toContain('cushion');
  });

  it('reads stability, resilience and strengths apart from the number', () => {
    const result = score('irregularLowMonth');
    expect(result.stability.margin).toEqual(eur(500));
    expect(result.resilience.lowestMargin).toEqual(eur(-300));
    expect(result.vulnerabilities).toEqual(['low_month']);
    expect(result.strengths).toContain('debt');
  });

  it('never says that a full mark means no risk', () => {
    const result = score('upcomingCovered');
    expect(result.score!.min).toBe(100);
    expect(result.limitations).toContain('no_future_guarantee');
  });

  const home = (name: string) => of(...households[name]!);

  it('keeps counting a revolving card, not one paid in full', () => {
    const balance = (name: string) =>
      home(name)[0]!.dimensions.find((d) => d.id === 'balance')!.points!.min;
    expect(balance('cardPaidInFull')).toBe(100);
    expect(balance('cardRevolving')).toBeLessThan(50);
  });

  it('keeps an instalment loan as a payment', () => {
    const debt = home('instalmentLoan')[0]!.dimensions.find(
      (d) => d.id === 'debt',
    )!;
    expect(debt.points!.min).toBeLessThan(100);
  });

  it('tells nothing about who earns what in the home', () => {
    const uneven = home('stableHomeVulnerableMember')[0]!;
    const even = home('stableHomeEvenIncomes')[0]!;
    expect(uneven).toEqual(even);
    expect(uneven.limitations).toContain('members_not_assessed');
  });
});
