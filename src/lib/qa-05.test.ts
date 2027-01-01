/*
 * QA-05: the six defects reproduced in the independent staging assessment.
 * Invented household; each block keeps one of them from coming back.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { setLocale } from './i18n/locale';
import { couple, run, scenarios, type Replies } from './plan/fixtures';
import { buildLiquidity, combine, improveIncome } from './plan/simulate';

afterEach(() => setLocale('es'));

/** 3.450 € in a normal month, 2.950 € in a low one, 3.380 € going out. */
const replies: Replies = couple({
  dependants: '1',
  'income_net:a1': '1950',
  'income_net:a2': '1500',
  'employment:a2': 'temporary',
  'season_low:a2': 'yes',
  'season_income:a2': '1000',
  exp_housing: '900',
  exp_utilities: '200',
  exp_food: '600',
  exp_transport: '300',
  exp_education: '300',
  exp_subscriptions: '50',
  exp_leisure: '160',
  exp_other: '410',
  'exp_personal:a1': '0',
  'exp_personal:a2': '0',
  'exp_personal_essential:a1': '0',
  'exp_personal_essential:a2': '0',
  exp_essential: ['housing', 'utilities', 'food', 'transport', 'education'],
  debt_types: ['personal_loan'],
  debt_balance: '9000',
  debt_payment: '460',
  debt_arrears: 'no',
  cash: '5500',
  cash_own: '0',
  upcoming: '1800',
  saving_monthly: '0',
  saving_own: '0',
  subs_issues: ['unused'],
  subs_waste: '25',
  subs_cancel: 'now',
});
const household = () => {
  const result = run('household', replies);
  return {
    ...result,
    diagnosed: result.diagnosis.views[0]!,
    findings: result.input.findings,
  };
};
const one = (cents: number) => ({ min: cents, max: cents });

describe('1. subscription attribution', () => {
  it('names every amount, so 210 € never reads as subscriptions', () => {
    const { diagnosed, findings } = household();
    const costs = diagnosed.problems.flatMap((p) => p.impact.cost);
    const joint = costs.find((i) => i.monthly.max === 21_000)!;
    expect(joint.source).toBe(
      'Gasto no imprescindible que se podría revisar (suscripciones, ocio)',
    );
    expect(costs.every((i) => i.source)).toBe(true);
    const saving = diagnosed.problems.flatMap((p) => p.impact.possibleSaving);
    expect(saving).toEqual([
      expect.objectContaining({
        monthly: one(2500),
        source: 'Gasto en suscripciones que sobran',
      }),
    ]);
    const subs = findings.find(
      (f) => f.rule === 'subscriptions.unused_or_duplicate',
    )!;
    expect(subs.evidence.map((e) => e.value.replace(/\s/g, ' '))).toEqual([
      '25,00 €',
      '50,00 €',
    ]);
  });
});

describe('2. savings simulation', () => {
  it('keeps what is set aside apart from spending, without double counting', () => {
    const { view } = run(...scenarios.stable!);
    const saving = buildLiquidity(view.baseline, 50_000);
    expect(saving).toMatchObject({ status: 'ok', setAside: 50_000 });
    expect(saving.margin!.min).toBe(view.baseline.margin!.min - 50_000);
    const both = combine(view.baseline, [
      saving,
      improveIncome(view.baseline, 10_000),
    ]);
    expect(both).toMatchObject({ status: 'ok', setAside: 50_000 });
    expect(both.change).toEqual(one(-40_000));
    // More than the free margin is not a realistic saving.
    expect(
      buildLiquidity(view.baseline, view.baseline.margin!.min + 1).status,
    ).toBe('not_calculable');
  });
});

describe('3. seasonal income', () => {
  it('finds the 430 € gap of a low month behind a positive average', () => {
    const { diagnosed, findings, view } = household();
    const low = findings.find((f) => f.rule === 'income.low_period')!;
    expect(low.status).toBe('warning');
    expect(low.what.replace(/\s/g, ' ')).toContain(
      'entran 2.950,00 € y los gastos y cuotas declarados suman 3.380,00 €: faltarían 430,00 €',
    );
    expect(diagnosed.situation.headline).toBe(
      'Los ingresos cubren un mes normal, pero en los meses bajos faltaría dinero.',
    );
    expect(
      diagnosed.problems.findIndex((p) => p.id.startsWith('income:')),
    ).toBeLessThan(
      diagnosed.problems.findIndex((p) => p.id.startsWith('margin:')),
    );
    const ids = view.proposals.map((p) => p.strategy);
    const plan = view.proposals.find((p) => p.strategy === 'I1')!;
    expect(plan).toMatchObject({ stage: 'stabilisation', category: 'deficit' });
    for (const minor of ['G1', 'G3'] as const) {
      expect(ids.indexOf('I1')).toBeLessThan(ids.indexOf(minor));
    }
  });

  it('invents neither the amount nor how long the season lasts', () => {
    const { input, diagnosis } = run('household', {
      ...replies,
      'season_income:a2': 'unknown',
    });
    expect(input.findings.map((f) => f.rule)).toContain(
      'income.season_unknown',
    );
    expect(input.findings.map((f) => f.rule)).not.toContain(
      'income.low_period',
    );
    expect(diagnosis.views[0]!.situation.headline).not.toContain(
      'No vemos señales',
    );
    const { findings } = household();
    expect(
      findings.find((f) => f.rule === 'income.low_period')!.missing,
    ).toContain('Cuántos meses dura la temporada baja.');
  });
});

describe('4. reserve and upcoming payment', () => {
  it('shows target, gap, payment and the combined figure separately', () => {
    const { view } = household();
    const result = buildLiquidity(view.baseline, 5000);
    expect(view.baseline.upcoming).toEqual(one(180_000));
    expect(result).toMatchObject({
      target: one(1_656_000),
      reserveShortfall: one(1_106_000),
      shortfall: one(1_286_000),
    });
    const without = buildLiquidity({ ...view.baseline, upcoming: null }, 5000);
    expect(without.shortfall).toEqual(without.reserveShortfall);
  });
});

describe('5. proportionality', () => {
  it('asks for no more reserve once the reference is met', () => {
    const { view } = run(...scenarios.stable!);
    expect(view.proposals.map((p) => p.strategy)).toEqual(['P1', 'P2']);
    expect(buildLiquidity(view.baseline, 100).reserveShortfall).toEqual(one(0));
  });
});

describe('6. terminology', () => {
  it('never reads a known seasonal gap as no signals', () => {
    const { diagnosed } = household();
    const dimension = diagnosed.dimensions.find(
      (d) => d.id === 'sustainability',
    )!;
    expect(dimension.state).toBe('watch');
  });

  it('says the same in English', () => {
    setLocale('en');
    const { diagnosed } = household();
    expect(diagnosed.situation.headline).toBe(
      'Income covers a normal month, but there would not be enough in low-income months.',
    );
  });
});
