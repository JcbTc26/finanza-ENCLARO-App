import { t } from '../i18n';
import type { Range } from '../questionnaire/money';
import type { Baseline } from './types';

/*
 * P05.2 simulations. Every result is hypothetical: it never changes an answer
 * and is never an achieved saving. Money is integer cents a month unless said.
 */

export interface Simulation {
  kind: 'simulation';
  status: 'ok' | 'not_calculable';
  /** Change in the monthly margin; negative means it costs more. */
  change: Range | null;
  margin: Range | null;
  warnings: string[];
  assumptions: string[];
  /** The money each simulation moves, so none of it is counted twice. */
  uses: string[];
  /** Part of `change` that becomes savings rather than being spent. */
  setAside?: number;
}

export const NOT_GUARANTEED = () =>
  t('plan.simulate.es_una_simulacion_con_las');

const valid = (...values: number[]) =>
  values.every((v) => Number.isSafeInteger(v) && v >= 0);

const plus = (a: Range, b: Range): Range => ({
  min: a.min + b.min,
  max: a.max + b.max,
});

const failed = (reason: string, uses: string[] = []): Simulation => ({
  kind: 'simulation',
  status: 'not_calculable',
  change: null,
  margin: null,
  warnings: [reason],
  assumptions: [],
  uses,
});

const done = (
  baseline: Baseline,
  change: Range,
  uses: string[],
  warnings: string[] = [],
  assumptions: string[] = [],
): Simulation => ({
  kind: 'simulation',
  status: 'ok',
  change,
  margin: baseline.margin && plus(baseline.margin, change),
  warnings,
  assumptions: [NOT_GUARANTEED(), ...assumptions],
  uses,
});

const invalid = () => t('plan.simulate.hay_un_importe_que_no');

/* ---- Recurring expenses ---- */

/**
 * A cut to one cost. It cannot exceed what is spent; with a range, only the
 * lower bound is certain to be saved.
 */
export function reduceRecurring(
  baseline: Baseline,
  component: 'discretionary' | 'subscriptions' | 'small_spending',
  cut: number,
): Simulation {
  const has = baseline.costs[component];
  if (!valid(cut)) return failed(invalid(), [component]);
  if (!has)
    return failed(t('plan.simulate.no_sabemos_cuanto_supone_esta'), [
      component,
    ]);
  if (cut > has.max) {
    return failed(t('plan.simulate.no_se_puede_recortar_mas'), [component]);
  }
  // With an interval, the saving cannot exceed what is really being spent.
  return done(baseline, { min: Math.min(cut, has.min), max: cut }, [component]);
}

/**
 * Cuts typed category by category. Categories never overlap, and none can lose
 * more than is spent on it.
 */
export function reduceSpending(
  items: { id: string; label: string; amount: Range; within?: string }[],
  baseline: Baseline,
  cuts: Record<string, number>,
): Simulation {
  const uses = ['discretionary'];
  const chosen = items.filter((i) => cuts[i.id]);
  if (!valid(...Object.values(cuts))) return failed(invalid(), uses);
  if (!chosen.length)
    return failed(t('plan.simulate.indica_al_menos_una_cantidad'), uses);
  const over = chosen.find((i) => cuts[i.id]! > i.amount.max);
  if (over) {
    return failed(
      t('plan.simulate.no_se_puede_recortar_mas_2', over.label.toLowerCase()),
      uses,
    );
  }
  // A category and its own detail are the same money.
  const twice = chosen.find((i) => i.within && cuts[i.within]);
  if (twice) {
    const parent = items.find((i) => i.id === twice.within);
    return failed(
      t(
        'plan.simulate.ya_esta_dentro_de_indica',
        twice.label,
        parent?.label.toLowerCase() ?? t('plan.simulate.su_categoria'),
      ),
      uses,
    );
  }
  const change = chosen.reduce(
    (sum, i) =>
      plus(sum, {
        min: Math.min(cuts[i.id]!, i.amount.min),
        max: cuts[i.id]!,
      }),
    { min: 0, max: 0 },
  );
  return done(baseline, change, uses);
}

/* ---- Housing ---- */

export interface CostChange {
  /** The new monthly cost, typed by the person. */
  next: number;
  newRecurring?: number;
  /** One-off costs of making the change. */
  oneOff?: number;
}

export interface CostSimulation extends Simulation {
  /** Months to recover the one-off costs; null if they are not recovered. */
  paybackMonths: Range | null;
}

function payback(change: Range, oneOff: number): Range | null {
  if (!oneOff) return { min: 0, max: 0 };
  return change.min > 0
    ? {
        min: Math.ceil(oneOff / change.max),
        max: Math.ceil(oneOff / change.min),
      }
    : null;
}

/** Housing change as typed by the user, one-off costs included. */
export function changeHousing(
  baseline: Baseline,
  { next, newRecurring = 0, oneOff = 0 }: CostChange,
): CostSimulation {
  const now = baseline.costs.housing;
  const fail = (reason: string) => ({
    ...failed(reason, ['housing']),
    paybackMonths: null,
  });
  if (!valid(next, newRecurring, oneOff)) return fail(invalid());
  if (!now) return fail(t('plan.simulate.no_sabemos_cuanto_cuesta_hoy'));
  const change = {
    min: now.min - next - newRecurring,
    max: now.max - next - newRecurring,
  };
  const warnings = [
    ...(change.max <= 0 ? [t('plan.simulate.con_estas_cifras_no_se')] : []),
    ...(baseline.cash && oneOff > baseline.cash.min
      ? [t('plan.simulate.los_gastos_del_cambio_superan')]
      : []),
  ];
  return {
    ...done(baseline, change, ['housing'], warnings, [
      t('plan.simulate.no_incluye_impuestos_ni_costes'),
    ]),
    paybackMonths: payback(change, oneOff),
  };
}

/* ---- Vehicle ---- */

export interface VehicleChange {
  /** What getting around would cost a month instead. */
  alternative: number;
  salePrice?: number;
  outstanding?: number;
  oneOff?: number;
}

export interface VehicleSimulation extends CostSimulation {
  /** Debt that would remain after selling; null when it cannot be known. */
  debtLeft: number | null;
}

/** Vehicle change as typed by the user. */
export function changeVehicle(
  baseline: Baseline,
  { alternative, salePrice, outstanding, oneOff = 0 }: VehicleChange,
): VehicleSimulation {
  const cost = baseline.costs.vehicle;
  const loan = baseline.costs.vehicleLoan;
  const uses = [
    'vehicle',
    'discretionary',
    ...(loan?.max ? ['instalments'] : []),
  ];
  const fail = (reason: string) => ({
    ...failed(reason, uses),
    paybackMonths: null,
    debtLeft: null,
  });
  if (!valid(alternative, oneOff, salePrice ?? 0, outstanding ?? 0))
    return fail(invalid());
  if (!cost || !loan)
    return fail(t('plan.simulate.falta_el_coste_completo_del'));

  const freed = { min: cost.min - alternative, max: cost.max - alternative };
  const stays = { min: freed.min - loan.max, max: freed.max - loan.min };
  const sale = salePrice !== undefined && outstanding !== undefined;
  let change = freed;
  let debtLeft: number | null = 0;
  const warnings: string[] = [];
  if (loan.max > 0) {
    if (!sale) {
      change = { min: stays.min, max: freed.max };
      debtLeft = null;
      warnings.push(t('plan.simulate.sin_precio_de_venta_y'));
    } else if (salePrice < outstanding) {
      change = stays;
      debtLeft = outstanding - salePrice;
      warnings.push(t('plan.simulate.la_venta_no_cubre_la'));
    }
  }
  if (change.max <= 0) warnings.push(t('plan.simulate.con_estas_cifras_no_se'));
  return {
    ...done(baseline, change, uses, warnings, [
      t('plan.simulate.no_incluye_depreciacion_impuestos_de'),
    ]),
    paybackMonths: payback(change, oneOff),
    debtLeft,
  };
}

/* ---- Income ---- */

/**
 * Effect of extra income the user supposes. It is not a suggestion of how to
 * earn it.
 */
export function improveIncome(baseline: Baseline, extra: number): Simulation {
  if (!valid(extra)) return failed(invalid(), ['income']);
  return done(
    baseline,
    { min: extra, max: extra },
    ['income'],
    [],
    [t('plan.simulate.el_ingreso_es_hipotetico_e')],
  );
}

/* ---- Liquidity ---- */

export interface LiquiditySimulation extends Simulation {
  /** Cents still needed to reach the reference, after upcoming payments. */
  shortfall: Range | null;
  months: Range | null;
  /** The reference itself, without any payment. */
  target: Range | null;
  /** What the reference still lacks; `shortfall` adds the upcoming payment. */
  reserveShortfall: Range | null;
  reserveMonths: Range | null;
}

/** Time to build a cushion from a monthly amount. */
export function buildLiquidity(
  baseline: Baseline,
  monthly: number,
): LiquiditySimulation {
  const { cash, committed, margin, upcoming, referenceMonths } = baseline;
  const fail = (reason: string) => ({
    ...failed(reason, ['savings']),
    shortfall: null,
    months: null,
    target: null,
    reserveShortfall: null,
    reserveMonths: null,
  });
  if (!valid(monthly) || monthly === 0) return fail(invalid());
  if (!cash || !committed || !margin)
    return fail(t('plan.simulate.faltan_datos_para_calcularlo'));
  if (margin.min <= 0) return fail(t('plan.simulate.con_el_mes_en_negativo'));
  if (monthly > margin.min)
    return fail(t('plan.simulate.esa_cantidad_supera_lo_que'));
  const need = (spend: number, pay: number, has: number) =>
    Math.max(0, referenceMonths * spend + pay - has);
  const shortfall = {
    min: need(committed.min, upcoming?.min ?? 0, cash.max),
    max: need(committed.max, upcoming?.max ?? 0, cash.min),
  };
  const reserveShortfall = {
    min: need(committed.min, 0, cash.max),
    max: need(committed.max, 0, cash.min),
  };
  const timeFor = (amount: Range) => ({
    min: Math.ceil(amount.min / monthly),
    max: Math.ceil(amount.max / monthly),
  });
  return {
    setAside: monthly,
    target: {
      min: referenceMonths * committed.min,
      max: referenceMonths * committed.max,
    },
    reserveShortfall,
    reserveMonths: timeFor(reserveShortfall),
    ...done(
      baseline,
      { min: -monthly, max: -monthly },
      ['savings'],
      [],
      [
        t('plan.simulate.supone_que_no_cambian_ingresos'),
        ...(upcoming ? [] : [t('plan.simulate.no_se_conocen_pagos_grandes')]),
      ],
    ),
    shortfall,
    months: timeFor(shortfall),
  };
}

/* ---- Combining ---- */

const contained = ['discretionary', 'subscriptions', 'small_spending'];

/** Adds changes only when they move different money. */
export function combine(
  baseline: Baseline,
  simulations: Simulation[],
): Simulation {
  if (simulations.some((s) => s.status !== 'ok')) {
    return failed(t('plan.simulate.hay_una_simulacion_que_no'));
  }
  const buckets = simulations.flatMap((s) => [
    ...new Set(
      s.uses.map((u) =>
        contained.includes(u) ? 'discretionary' : u.split(':')[0]!,
      ),
    ),
  ]);
  const clash =
    buckets.some((b, i) => buckets.indexOf(b) !== i) ||
    (buckets.includes('debt') && buckets.includes('instalments')) ||
    (buckets.includes('debt') && buckets.includes('housing'));
  if (clash) {
    return failed(t('plan.simulate.estas_opciones_usan_el_mismo'));
  }
  const change = simulations.reduce((total, s) => plus(total, s.change!), {
    min: 0,
    max: 0,
  });
  const margin = baseline.margin && plus(baseline.margin, change);
  const spendsMargin = buckets.includes('savings') || buckets.includes('debt');
  if (spendsMargin && margin && margin.min < 0) {
    return failed(t('plan.simulate.entre_las_dos_cosas_se'));
  }
  const setAside = simulations.reduce((n, s) => n + (s.setAside ?? 0), 0);
  return {
    ...done(baseline, change, buckets),
    ...(setAside > 0 && { setAside }),
  };
}
