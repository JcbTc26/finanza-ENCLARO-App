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
}

export const NOT_GUARANTEED =
  'Es una simulación con las cifras indicadas: no garantiza ningún resultado.';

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
  assumptions: [NOT_GUARANTEED, ...assumptions],
  uses,
});

const invalid = 'Hay un importe que no es válido.';

/* ---- Recurring expenses ---- */

export function reduceRecurring(
  baseline: Baseline,
  component: 'discretionary' | 'subscriptions' | 'small_spending',
  cut: number,
): Simulation {
  const has = baseline.costs[component];
  if (!valid(cut)) return failed(invalid, [component]);
  if (!has)
    return failed('No sabemos cuánto supone esta partida.', [component]);
  if (cut > has.max) {
    return failed('No se puede recortar más de lo que se gasta.', [component]);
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
  if (!valid(...Object.values(cuts))) return failed(invalid, uses);
  if (!chosen.length) return failed('Indica al menos una cantidad.', uses);
  const over = chosen.find((i) => cuts[i.id]! > i.amount.max);
  if (over) {
    return failed(
      `No se puede recortar más de lo que se gasta en ${over.label.toLowerCase()}.`,
      uses,
    );
  }
  // A category and its own detail are the same money.
  const twice = chosen.find((i) => i.within && cuts[i.within]);
  if (twice) {
    const parent = items.find((i) => i.id === twice.within);
    return failed(
      `${twice.label} ya está dentro de ${parent?.label.toLowerCase() ?? 'su categoría'}: indica solo una de las dos.`,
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

export function changeHousing(
  baseline: Baseline,
  { next, newRecurring = 0, oneOff = 0 }: CostChange,
): CostSimulation {
  const now = baseline.costs.housing;
  const fail = (reason: string) => ({
    ...failed(reason, ['housing']),
    paybackMonths: null,
  });
  if (!valid(next, newRecurring, oneOff)) return fail(invalid);
  if (!now) return fail('No sabemos cuánto cuesta hoy la vivienda.');
  const change = {
    min: now.min - next - newRecurring,
    max: now.max - next - newRecurring,
  };
  const warnings = [
    ...(change.max <= 0 ? ['Con estas cifras no se ahorra.'] : []),
    ...(baseline.cash && oneOff > baseline.cash.min
      ? ['Los gastos del cambio superan el dinero disponible.']
      : []),
  ];
  return {
    ...done(baseline, change, ['housing'], warnings, [
      'No incluye impuestos ni costes de compraventa.',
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
    return fail(invalid);
  if (!cost || !loan) return fail('Falta el coste completo del vehículo.');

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
      warnings.push(
        'Sin precio de venta y deuda pendiente no se sabe si la cuota desaparece: se muestran los dos extremos.',
      );
    } else if (salePrice < outstanding) {
      change = stays;
      debtLeft = outstanding - salePrice;
      warnings.push('La venta no cubre la deuda: la cuota seguiría.');
    }
  }
  if (change.max <= 0) warnings.push('Con estas cifras no se ahorra.');
  return {
    ...done(baseline, change, uses, warnings, [
      'No incluye depreciación, impuestos de la venta ni reparaciones.',
    ]),
    paybackMonths: payback(change, oneOff),
    debtLeft,
  };
}

/* ---- Income ---- */

export function improveIncome(baseline: Baseline, extra: number): Simulation {
  if (!valid(extra)) return failed(invalid, ['income']);
  return done(
    baseline,
    { min: extra, max: extra },
    ['income'],
    [],
    [
      'El ingreso es hipotético e indicado neto; ENCLARO no calcula impuestos ni su efecto en ayudas.',
    ],
  );
}

/* ---- Liquidity ---- */

export interface LiquiditySimulation extends Simulation {
  /** Cents still needed to reach the reference, after upcoming payments. */
  shortfall: Range | null;
  months: Range | null;
}

export function buildLiquidity(
  baseline: Baseline,
  monthly: number,
): LiquiditySimulation {
  const { cash, committed, margin, upcoming, referenceMonths } = baseline;
  const fail = (reason: string) => ({
    ...failed(reason, ['savings']),
    shortfall: null,
    months: null,
  });
  if (!valid(monthly) || monthly === 0) return fail(invalid);
  if (!cash || !committed || !margin)
    return fail('Faltan datos para calcularlo.');
  if (margin.min <= 0)
    return fail('Con el mes en negativo o al límite no hay de dónde apartar.');
  if (monthly > margin.min)
    return fail(
      'Esa cantidad supera lo que queda libre en un mes de menores ingresos.',
    );
  const need = (spend: number, pay: number, has: number) =>
    Math.max(0, referenceMonths * spend + pay - has);
  const shortfall = {
    min: need(committed.min, upcoming?.min ?? 0, cash.max),
    max: need(committed.max, upcoming?.max ?? 0, cash.min),
  };
  return {
    ...done(
      baseline,
      { min: -monthly, max: -monthly },
      ['savings'],
      [],
      [
        'Supone que no cambian ingresos ni gastos ni aparece ningún imprevisto.',
        ...(upcoming ? [] : ['No se conocen pagos grandes próximos.']),
      ],
    ),
    shortfall,
    months: {
      min: Math.ceil(shortfall.min / monthly),
      max: Math.ceil(shortfall.max / monthly),
    },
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
    return failed('Hay una simulación que no se puede calcular.');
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
    return failed(
      'Estas opciones usan el mismo dinero: son alternativas y no se suman.',
    );
  }
  const change = simulations.reduce((total, s) => plus(total, s.change!), {
    min: 0,
    max: 0,
  });
  const margin = baseline.margin && plus(baseline.margin, change);
  const spendsMargin = buckets.includes('savings') || buckets.includes('debt');
  if (spendsMargin && margin && margin.min < 0) {
    return failed('Entre las dos cosas se gasta más de lo que queda libre.');
  }
  return done(baseline, change, buckets);
}
