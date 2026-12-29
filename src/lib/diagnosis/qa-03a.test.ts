import { describe, expect, it } from 'vitest';
import { couple, run, type Replies } from '../plan/fixtures';
import { findContradictions } from '../questionnaire/analysis';
import { buildQuestionnaire } from '../questionnaire/engine';
import type { View } from './types';

/*
 * QA-03A regression: the assessment reported from a real test on staging,
 * with invented data. The reported totals are fixed: 1.800 € in, 1.525 € of
 * expenses with the yearly 1.200 € spread, 180 € of debt payments, 3.000 €
 * available, 5.200 € of net worth and 195 € saved in a normal month.
 *
 * Assumed to reach them (no original fixture exists): the split of the other
 * expenses, the essential categories, a 4.800 € personal loan and a vehicle
 * worth 7.000 €.
 */
const reported = (extra: Replies = {}): Replies => ({
  living: 'alone',
  income_sources: ['salary'],
  income_net: '1800',
  one_payer: 'yes',
  home_tenure: 'rent',
  exp_housing: '750',
  exp_utilities: '100',
  exp_food: '300',
  exp_transport: '100',
  exp_leisure: '160',
  exp_subscriptions: '15',
  exp_annual: '1200',
  exp_essential: ['housing', 'utilities', 'food', 'transport'],
  subs_issues: ['unused'],
  subs_waste: '15',
  subs_cancel: 'now',
  debt_types: ['personal_loan'],
  debt_balance: '4800',
  debt_payment: '180',
  debt_rate: '7',
  debt_arrears: 'no',
  other_overdue: 'no',
  cash: '3000',
  reserve: 'unknown',
  unexpected_cover: 'unknown',
  saving_monthly: '195',
  asset_types: ['vehicle'],
  asset_value: '7000',
  ...extra,
});

const figure = (view: View, id: string) =>
  view.figures.find((f) => f.id === id);
const euro = (n: number) => ({ min: n * 100, max: n * 100 });
const everything = (view: View) => JSON.stringify(view);
const contradicted = (r: ReturnType<typeof run>) =>
  r.input.questionnaire.unresolved.map((c) => c.id);

describe('the reported assessment', () => {
  const before = run('personal', reported());
  const after = run('personal', reported({ exp_housing: '700' }));

  it.each([
    [before, 95, 210, -445],
    [after, 145, 217, -395],
  ])('gives the expected figures', (result, margin, coverage, drop) => {
    const { view } = result;
    const found = result.diagnosis.views[0]!;
    expect(figure(found, 'monthly_margin')).toMatchObject({
      amount: euro(margin),
      annual: euro(margin * 12),
    });
    expect(figure(found, 'emergency_coverage')!.months!.min).toBe(coverage);
    expect(figure(found, 'available_cash')!.amount).toEqual(euro(3000));
    expect(figure(found, 'net_worth')!.amount).toEqual(euro(5200));
    expect(
      figure(found, 'possible_saving:subscriptions.unused_or_duplicate')!
        .annual,
    ).toEqual(euro(180));
    expect(
      found.scenarios.find((s) => s.id === 'income_drop_30')!.monthlyMargin,
    ).toEqual(euro(drop));
    expect(view).toBeDefined();
  });

  const view = before.diagnosis.views[0]!;

  it('shows the margin as a share of income', () => {
    expect(figure(view, 'monthly_margin')!.ratio).toEqual({
      min: 528,
      max: 528,
    });
  });

  it('never claims that borrowing follows a month without income', () => {
    expect(everything(view)).not.toContain('obligaría a pedir prestado');
    expect(view.situation.headline).not.toContain('un imprevisto');
  });

  it('does not contradict saving with the yearly expenses', () => {
    expect(contradicted(before)).not.toContain('saving_individual');
    expect(view.strengths.find((s) => s.id === 'saves')!.text).toMatch(
      /de media quedan 95,00\s€/,
    );
    expect(
      view.dimensions.find((d) => d.id === 'sustainability')!.blockers,
    ).toEqual([]);
  });

  it('shows the single payer without calling the job unstable', () => {
    const income = view.dimensions.find((d) => d.id === 'income')!;
    expect(income.state).toBe('watch');
    expect(income.note).toContain('un solo pagador');
    expect(income.note).toContain('No significa que el empleo sea inestable');
    expect(view.situation.statements.map((s) => s.text)).toContain(income.note);
  });

  it('never calls reviewed subscriptions unreviewed', () => {
    const texts = view.dimensions
      .find((d) => d.id === 'recurring')!
      .blockers.map((b) => b.text);
    expect(texts).toEqual(['No se han revisado las compras pequeñas.']);
  });

  it('sets what is believed against what the figures give', () => {
    const declared = view.declared.map((s) => s.text).join(' ');
    expect(declared).toContain('No coincide con las cifras');
    expect(declared).toContain('podría salir un tiempo del dinero disponible');
    expect(declared.match(/sin ingresos/g)).toHaveLength(1);
  });
});

describe('saving against the margin', () => {
  it('still flags a saving above a normal month', () => {
    const result = run('personal', reported({ saving_monthly: '200' }));
    expect(contradicted(result)).toContain('saving_individual');
  });

  it('gives no allowance for a yearly figure that is unknown', () => {
    // Without it the known normal month leaves 195 €.
    const result = run(
      'personal',
      reported({ exp_annual: 'unknown', saving_monthly: '200' }),
    );
    expect(contradicted(result)).toContain('saving_individual');
  });

  it('treats a category paid by the year like the yearly figure', () => {
    const { answers } = run('personal', reported());
    answers['exp_leisure'] = {
      status: 'known',
      value: { min: '1920', period: 'annual' },
    };
    answers['saving_monthly'] = {
      status: 'known',
      value: { min: '355', period: 'monthly' },
    };
    const { facts } = buildQuestionnaire('personal', answers);
    expect(findContradictions(facts).map((c) => c.id)).not.toContain(
      'saving_individual',
    );
  });
});

describe('a month the money may not cover', () => {
  it('says so without speaking of borrowing', () => {
    const result = run('personal', reported({ cash: '500' }));
    const finding = result.input.findings.find(
      (f) => f.rule === 'liquidity.low_buffer',
    )!;
    expect(finding.why).toContain('Un mes sin ingresos podría no quedar');
    expect(finding.why).not.toContain('prestado');
  });
});

describe('household and combined', () => {
  // 3.800 € in; 1.200 € a month plus 100 € of yearly payments spread.
  const home = couple({ exp_annual: '1200', saving_monthly: '2550' });

  it.each(['household', 'combined'] as const)(
    'does not contradict household saving in %s mode',
    (mode) => {
      const result = run(mode, home);
      expect(contradicted(result)).not.toContain('saving_household');
      expect(everything(result.diagnosis.views[0]!)).not.toContain(
        'obligaría a pedir prestado',
      );
    },
  );

  it('keeps personal answers out of household and shared views', () => {
    const { diagnosis } = run('combined', home);
    for (const view of diagnosis.views) {
      if (view.perspective !== 'household') continue;
      expect(
        view.figures.flatMap((f) => f.refs).join(' '),
        view.audience,
      ).not.toMatch(/_own|one_payer/);
      expect(view.dimensions.find((d) => d.id === 'income')!.note).toBeFalsy();
    }
  });
});
