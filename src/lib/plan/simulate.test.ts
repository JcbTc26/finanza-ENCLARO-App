import { describe, expect, it } from 'vitest';
import {
  annuity,
  compareMethods,
  compareOffer,
  payExtra,
  payoff,
  type DebtTerms,
} from './debt';
import {
  buildLiquidity,
  changeHousing,
  changeVehicle,
  combine,
  improveIncome,
  reduceRecurring,
} from './simulate';
import type { Baseline } from './types';

const exact = (value: number) => ({ min: value, max: value });
const baseline = (over: Partial<Baseline> = {}): Baseline => ({
  margin: exact(20_000),
  committed: exact(100_000),
  cash: exact(600_000),
  upcoming: exact(0),
  referenceMonths: 3,
  costs: {
    discretionary: exact(30_000),
    subscriptions: exact(3_000),
    small_spending: exact(8_000),
    housing: exact(90_000),
    vehicle: exact(42_000),
    vehicleLoan: exact(22_000),
  },
  ...over,
});

describe('cost simulations', () => {
  it('adds a cut to the margin and never cuts more than is spent', () => {
    expect(reduceRecurring(baseline(), 'discretionary', 10_000)).toMatchObject({
      status: 'ok',
      margin: exact(30_000),
    });
    expect(reduceRecurring(baseline(), 'subscriptions', 4_000).status).toBe(
      'not_calculable',
    );
    expect(reduceRecurring(baseline(), 'discretionary', -1).status).toBe(
      'not_calculable',
    );
  });

  it('counts the cost of moving', () => {
    const result = changeHousing(baseline(), {
      next: 70_000,
      newRecurring: 5_000,
      oneOff: 150_000,
    });
    expect(result.change).toEqual(exact(15_000));
    expect(result.paybackMonths).toEqual(exact(10));
    expect(
      changeHousing(baseline(), { next: 95_000 }).warnings.join(),
    ).toContain('no se ahorra');
  });

  it('keeps the car loan when the sale does not clear it', () => {
    const clears = changeVehicle(baseline(), {
      alternative: 9_000,
      salePrice: 500_000,
      outstanding: 400_000,
    });
    expect(clears).toMatchObject({ change: exact(33_000), debtLeft: 0 });
    const short = changeVehicle(baseline(), {
      alternative: 9_000,
      salePrice: 300_000,
      outstanding: 400_000,
    });
    expect(short).toMatchObject({ change: exact(11_000), debtLeft: 100_000 });
    const unknown = changeVehicle(baseline(), { alternative: 9_000 });
    expect(unknown).toMatchObject({
      change: { min: 11_000, max: 33_000 },
      debtLeft: null,
    });
  });

  it('treats more income as hypothetical', () => {
    const result = improveIncome(baseline(), 10_000);
    expect(result).toMatchObject({ kind: 'simulation', margin: exact(30_000) });
    expect(result.assumptions.join()).toContain('hipotético');
  });
});

describe('liquidity simulation', () => {
  it('counts months to the reference after upcoming payments', () => {
    const result = buildLiquidity(
      baseline({ cash: exact(200_000), upcoming: exact(50_000) }),
      10_000,
    );
    // 3 × 1.000 + 500 − 2.000 = 1.500 €
    expect(result.shortfall).toEqual(exact(150_000));
    expect(result.months).toEqual(exact(15));
  });

  it('does not save out of a deficit', () => {
    expect(buildLiquidity(baseline({ margin: exact(-1) }), 100).status).toBe(
      'not_calculable',
    );
    expect(buildLiquidity(baseline(), 30_000).status).toBe('not_calculable');
  });
});

describe('combining', () => {
  const b = baseline();
  it('adds changes that move different money', () => {
    const result = combine(b, [
      changeHousing(b, { next: 80_000 }),
      reduceRecurring(b, 'discretionary', 5_000),
    ]);
    expect(result.change).toEqual(exact(15_000));
  });

  it('refuses alternatives and contained amounts', () => {
    for (const pair of [
      [
        reduceRecurring(b, 'discretionary', 5_000),
        reduceRecurring(b, 'small_spending', 5_000),
      ],
      [changeHousing(b, { next: 80_000 }), changeHousing(b, { next: 70_000 })],
      [
        changeVehicle(b, { alternative: 9_000 }),
        reduceRecurring(b, 'discretionary', 5_000),
      ],
    ]) {
      expect(combine(b, pair).status).toBe('not_calculable');
    }
  });
});

const debt = (over: Partial<DebtTerms> = {}): DebtTerms => ({
  id: 'a',
  label: 'Préstamo A',
  balance: 300_000,
  nominalRate: 1200,
  payment: 10_000,
  ...over,
});

describe('debt simulations', () => {
  it('builds the schedule from the nominal rate', () => {
    // 1 % a month: 100 € → 99 € of principal the first month of 10.000 €.
    expect(payoff(100_000, 1200, 101_000)).toEqual({
      months: 1,
      interest: 1_000,
    });
    expect(payoff(100_000, 0, 10_000)).toEqual({ months: 10, interest: 0 });
    expect(payoff(100_000, 1200, 1_000)).toBeNull();
    expect(annuity(1_200_000, 0, 12)).toBe(100_000);
  });

  it('gives no schedule without a nominal rate, whatever the TAE', () => {
    const result = payExtra(baseline(), debt({ nominalRate: undefined }), {
      monthly: 5_000,
    });
    expect(result).toMatchObject({
      status: 'not_calculable',
      before: null,
      saved: null,
    });
    expect(result.warnings[0]).toContain('TAE');
  });

  it('shows what extra payments change, fees included', () => {
    const free = payExtra(baseline(), debt({ earlyFee: 0 }), {
      monthly: 10_000,
    });
    expect(free.after!.months).toBeLessThan(free.before!.months);
    expect(free.saved).toBe(free.before!.interest - free.after!.interest);
    const charged = payExtra(baseline(), debt({ earlyFee: 3_000 }), {
      monthly: 10_000,
    });
    expect(charged.saved).toBe(free.saved! - 3_000);
    const blind = payExtra(baseline(), debt(), { monthly: 10_000 });
    expect(blind.warnings.join()).toContain('comisión');
  });

  it('rejects terms that do not agree and extra money that is not there', () => {
    expect(
      payExtra(baseline(), debt({ remainingMonths: 12 }), { monthly: 1_000 })
        .warnings[0],
    ).toContain('no cuadran');
    expect(payExtra(baseline(), debt(), { monthly: 25_000 }).status).toBe(
      'not_calculable',
    );
    expect(
      payExtra(baseline(), debt({ arrears: true }), { monthly: 1_000 }).status,
    ).toBe('not_calculable');
  });

  it('warns when a lump sum eats the cushion', () => {
    const result = payExtra(baseline(), debt(), { lump: 400_000 });
    expect(result.cushionAfter).toEqual(exact(200));
    expect(result.warnings.join()).toContain('colchón');
  });

  const two = [
    debt({ id: 'big', label: 'Grande', balance: 300_000, nominalRate: 2000 }),
    debt({
      id: 'small',
      label: 'Pequeña',
      balance: 80_000,
      nominalRate: 800,
      payment: 5_000,
    }),
  ];

  it('compares both orders with the same money', () => {
    const result = compareMethods(baseline(), two, 15_000);
    expect(result.avalanche!.order).toEqual(['big', 'small']);
    expect(result.snowball!.order).toEqual(['small', 'big']);
    expect(result.interestDifference).toBeGreaterThan(0);
    expect(result.snowball!.firstClosedMonth!).toBeLessThan(
      result.avalanche!.firstClosedMonth!,
    );
    expect(result.warnings.join()).toContain('comisiones');
  });

  it('without every rate, shows only the order by balance', () => {
    const result = compareMethods(
      baseline(),
      [two[0]!, { ...two[1]!, nominalRate: undefined }],
      5_000,
    );
    expect(result).toMatchObject({
      status: 'not_calculable',
      avalanche: null,
      snowball: { order: ['small', 'big'], interest: null },
    });
  });

  it('leaves the mortgage out', () => {
    const result = compareMethods(
      baseline(),
      [...two, debt({ id: 'home', mortgage: true })],
      5_000,
    );
    expect(result.excluded).toEqual(['home']);
  });

  it('never shows a lower instalment without the total cost', () => {
    const owed = [debt({ remainingMonths: 36 })];
    const result = compareOffer(baseline(), owed, {
      payment: 7_000,
      months: 72,
      fees: 10_000,
      cancellation: 5_000,
    });
    expect(result.change).toEqual(exact(3_000));
    expect(result.totalDifference).toBe(7_000 * 72 + 15_000 - 360_000);
    expect(result.warnings.join()).toContain('más en total');
    expect(
      compareOffer(baseline(), [debt()], {
        payment: 7_000,
        months: 72,
        fees: 0,
        cancellation: 0,
      }).status,
    ).toBe('not_calculable');
  });
});
