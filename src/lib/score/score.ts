import { localised, msg } from '../i18n';
import type { Perspective } from '../assessment';
import type { Range } from '../questionnaire/money';

/*
 * P06: EXPERIMENTAL. Not validated, not approved and shown only behind a
 * development flag. A pure function of monthly figures: see
 * docs/P06-FINANCIAL-SCORING-METHODOLOGY.md. Money is integer cents a month.
 */
export const SCORE_VERSION = 'p06-experimental-0.3';

export type DimensionId = 'balance' | 'liquidity' | 'debt' | 'stability';
/** What can take points away that no figure expresses well enough. */
export type CapId = 'distress' | 'arrears' | 'uncovered';
export type WarningId =
  CapId | 'upcoming' | 'deficit' | 'cushion' | 'low_month';
export type Confidence = 'high' | 'medium';

/** Points at given values; straight lines in between, flat outside. */
type Curve = [number, number][];

export interface Params {
  /**
   * Balance and liquidity are averaged by their weight. Debt and stability add
   * nothing: each takes away up to its weight, so that the absence of a risk
   * never makes up for a lack of margin or savings.
   */
  weights: Record<DimensionId, number>;
  curves: Record<DimensionId, Curve>;
  caps: Record<CapId, number>;
  /** Shortfall over income at which the `uncovered` limit applies in full. */
  uncoveredFull: number;
  /** Months of cover under which the cushion is pointed out. */
  cushionMonths: number;
}

/**
 * Experimental values (S1-S8, approved with conditions, not expert-validated).
 * Changing any of them changes the method: bump SCORE_VERSION and update the
 * methodology document.
 */
export const PARAMS: Params = {
  weights: { balance: 40, liquidity: 30, debt: 15, stability: 15 },
  curves: {
    // Monthly margin over income.
    balance: [
      [-0.1, 0],
      [0, 50],
      [0.2, 100],
    ],
    // Months of essentials and instalments held as cash.
    liquidity: [
      [0, 0],
      [1, 35],
      [3, 70],
      [6, 100],
    ],
    // Instalments over income.
    debt: [
      [0, 100],
      [0.4, 40],
      [0.6, 0],
    ],
    // Lowest expected income over essentials and instalments.
    stability: [
      [0.5, 0],
      [1, 60],
      [1.25, 100],
    ],
  },
  caps: { distress: 20, arrears: 30, uncovered: 20 },
  // The same 10 % at which the balance curve reaches zero.
  uncoveredFull: 0.1,
  cushionMonths: 1,
};

const core: DimensionId[] = ['balance', 'liquidity'];
const isCore = (id: DimensionId) => core.includes(id);

export interface ScoreInputs {
  perspective: Perspective;
  /** A typical month. Irregular income enters as its observed average. */
  income: Range | null;
  /** Spending plus instalments. */
  outgoings: Range | null;
  instalments: Range | null;
  /** Essentials plus instalments. */
  committed: Range | null;
  cash: Range | null;
  /** Null when it does not vary; 'unknown' when it does but not by how much. */
  lowestIncome: Range | null | 'unknown';
  /**
   * Known big payments of the next three months. Null when they do not apply to
   * this perspective; 'unknown' when they apply and have not been given.
   */
  upcoming: Range | null | 'unknown';
  /** Null when it has not been said. */
  arrears: boolean | null;
  distress: boolean;
  /** Reasons the figures are less exact. */
  doubts: string[];
  /** Figures that contradict each other: no score is given. */
  blocked: string[];
}

export interface DimensionScore {
  id: DimensionId;
  weight: number;
  points: Range | null;
  /** Points of the 100 this dimension puts in. Only the core ones add. */
  adds: Range | null;
  /** Points of the 100 it leaves out or takes away. */
  loses: Range | null;
}

export interface Warning {
  id: WarningId;
  /** True when every possible figure gives it; false when it only may. */
  confirmed: boolean;
  critical: boolean;
}

export interface Cap {
  id: CapId;
  /** Points it takes away at each end. */
  removes: Range;
}

export const bands = localised([
  { from: 0, label: msg('score.score.vulnerable') },
  { from: 40, label: msg('score.score.ajustada') },
  { from: 80, label: msg('score.score.solida') },
] as const);
export const bandOf = (score: number) =>
  bands.filter((b) => score >= b.from).at(-1)!.label;

/** What no score can promise or see. */
export type Limitation = 'no_future_guarantee' | 'members_not_assessed';

export interface Score {
  version: typeof SCORE_VERSION;
  perspective: Perspective;
  status: 'scored' | 'not_scorable';
  /** Pessimistic and optimistic ends. Equal when the figures are exact. */
  score: Range | null;
  dimensions: DimensionScore[];
  /** Limits that actually lower the number. */
  caps: Cap[];
  /** How far the figures can be trusted. Independent from the score. */
  confidence: Confidence | null;
  doubts: string[];
  missing: string[];
  /** Read apart from the number: what is left over in a typical month. */
  stability: { margin: Range | null };
  /** Months covered after known payments, and the margin of the worst month. */
  resilience: { months: Range | null; lowestMargin: Range | null };
  /** Dimensions at their maximum. Not an absence of risk. */
  strengths: DimensionId[];
  /** Said whatever the number, also without one. Confirmed ones first. */
  warnings: Warning[];
  limitations: Limitation[];
}

/** Linear interpolation on a curve, flat beyond its ends. */
export function points(curve: Curve, value: number): number {
  const [first, last] = [curve[0]!, curve.at(-1)!];
  if (value <= first[0]) return first[1];
  if (value >= last[0]) return last[1];
  const at = curve.findIndex(([x]) => value <= x);
  const [x0, y0] = curve[at - 1]!;
  const [x1, y1] = curve[at]!;
  return y0 + ((value - x0) / (x1 - x0)) * (y1 - y0);
}

const over = (part: number, whole: number) =>
  whole > 0 ? part / whole : part > 0 ? Infinity : 0;

/** Cash once the known payments of the next three months are set aside. */
function freeCash({ cash, upcoming }: ScoreInputs): Range | null {
  if (!cash) return null;
  if (upcoming === 'unknown') return null;
  return {
    min: Math.max(0, cash.min - (upcoming?.max ?? 0)),
    max: Math.max(0, cash.max - (upcoming?.min ?? 0)),
  };
}

type End = 'low' | 'high';

/** `low` pairs the worst end of every figure, `high` the best one. */
const ends = (end: End) => ({
  earn: (r: Range) => (end === 'low' ? r.min : r.max),
  cost: (r: Range) => (end === 'low' ? r.max : r.min),
});

function at(
  input: ScoreInputs,
  end: End,
  curves: Params['curves'],
): Record<DimensionId, number | null> {
  const { earn, cost } = ends(end);
  const { income, outgoings, instalments, committed } = input;
  const cash = freeCash(input);

  const balance =
    income && outgoings
      ? points(
          curves.balance,
          earn(income) > 0
            ? (earn(income) - cost(outgoings)) / earn(income)
            : cost(outgoings) > 0
              ? -Infinity
              : 0,
        )
      : null;
  const debt =
    income && instalments
      ? points(curves.debt, over(cost(instalments), earn(income)))
      : null;
  const months =
    cash && committed
      ? cost(committed) > 0
        ? earn(cash) / cost(committed)
        : Infinity
      : null;
  const liquidity = months === null ? null : points(curves.liquidity, months);
  const lowest = input.lowestIncome;
  const stability =
    lowest === null
      ? 100
      : lowest === 'unknown' || !committed
        ? null
        : points(
            curves.stability,
            cost(committed) > 0 ? earn(lowest) / cost(committed) : Infinity,
          );
  return { balance, liquidity, debt, stability };
}

/** Confirmed ones keep this order: what is due now comes first. */
function warningsFor(input: ScoreInputs, params: Params): Warning[] {
  const { income, outgoings, committed, cash } = input;
  const upcoming = input.upcoming === 'unknown' ? null : input.upcoming;
  const found: Warning[] = [];
  const add = (
    id: WarningId,
    critical: boolean,
    sure: boolean,
    possible: boolean,
  ) => {
    if (sure || possible) found.push({ id, critical, confirmed: sure });
  };
  add('distress', true, input.distress, false);
  add('arrears', true, input.arrears === true, false);
  if (income && committed) {
    add(
      'uncovered',
      true,
      income.max < committed.min,
      income.min < committed.max,
    );
  }
  if (upcoming && upcoming.max > 0 && cash && income && outgoings) {
    const spare = (flow: number) => 3 * Math.max(0, flow);
    add(
      'upcoming',
      true,
      upcoming.min > cash.max + spare(income.max - outgoings.min),
      upcoming.max > cash.min + spare(income.min - outgoings.max),
    );
  }
  if (income && outgoings) {
    add(
      'deficit',
      true,
      income.max < outgoings.min,
      income.min < outgoings.max,
    );
  }
  const free = freeCash(input);
  if (free && committed) {
    add(
      'cushion',
      false,
      free.max < params.cushionMonths * committed.min,
      free.min < params.cushionMonths * committed.max,
    );
  }
  const lowest = input.lowestIncome;
  if (lowest && lowest !== 'unknown' && committed) {
    add(
      'low_month',
      false,
      lowest.max < committed.min,
      lowest.min < committed.max,
    );
  }
  return found.sort((a, b) => Number(b.confirmed) - Number(a.confirmed));
}

/** Core average minus what debt and unstable income take away. */
function weigh(
  values: Record<DimensionId, number | null>,
  weights: Params['weights'],
) {
  const coreWeight = core.reduce((n, id) => n + weights[id], 0);
  const parts = {} as Record<DimensionId, { adds: number; loses: number }>;
  let total = 0;
  for (const id of Object.keys(weights) as DimensionId[]) {
    const value = values[id]!;
    const share = isCore(id) ? (100 * weights[id]) / coreWeight : weights[id];
    const adds = isCore(id) ? (share * value) / 100 : 0;
    const loses = (share * (100 - value)) / 100;
    parts[id] = { adds, loses };
    total += isCore(id) ? adds : -loses;
  }
  return { parts, total: Math.max(0, total) };
}

/**
 * The number after the limits, and what each one removed. Every limit keeps the
 * order of what it limits, so two households under it still differ.
 */
function limit(
  input: ScoreInputs,
  end: End,
  raw: number,
  params: Params,
): { value: number; removed: Partial<Record<CapId, number>> } {
  const { earn, cost } = ends(end);
  const { income, committed, distress, arrears } = input;
  const short =
    income && committed
      ? Math.max(0, cost(committed) - earn(income))
      : (0 as number);
  // Grows from nothing: a shortfall of one euro does not sink the number.
  const severity = Math.min(
    1,
    over(short, income ? earn(income) : 0) / params.uncoveredFull,
  );
  const limits: [CapId, number][] = [];
  if (distress) limits.push(['distress', (params.caps.distress * raw) / 100]);
  if (arrears === true) {
    limits.push(['arrears', (params.caps.arrears * raw) / 100]);
  }
  if (short > 0) {
    const full = (params.caps.uncovered * raw) / 100;
    limits.push(['uncovered', raw - (raw - full) * severity]);
  }
  const value = Math.min(raw, ...limits.map(([, max]) => max));
  return {
    value,
    removed: Object.fromEntries(
      limits.map(([id, max]) => [id, Math.max(0, raw - max)]),
    ),
  };
}

const span = (a: number, b: number): Range => ({
  min: Math.round(Math.min(a, b)),
  max: Math.round(Math.max(a, b)),
});

/**
 * Invariants:
 * - Missing or contradictory input gives no score; dimensions are never
 *   re-weighted to fill a gap.
 * - A range spanning two bands is not shown (S5).
 * - Confidence is separate from the number and never raises or lowers it.
 * - Limits only lower it.
 */
export function scoreFrom(input: ScoreInputs, params: Params = PARAMS): Score {
  const low = at(input, 'low', params.curves);
  const high = at(input, 'high', params.curves);
  const ids = Object.keys(params.weights) as DimensionId[];
  const missing = [
    ...(input.income ? [] : ['income']),
    ...(input.outgoings ? [] : ['outgoings']),
    ...(input.instalments ? [] : ['instalments']),
    ...(input.committed ? [] : ['essentials']),
    ...(input.cash ? [] : ['cash']),
    ...(input.upcoming === 'unknown' ? ['upcoming'] : []),
    ...(input.arrears === null ? ['arrears'] : []),
    ...(input.lowestIncome === 'unknown' ? ['lowest_income'] : []),
  ];
  // Never renormalised: leaving a dimension out would flatter the rest.
  const scorable = !missing.length && !input.blocked.length;
  const worst = scorable ? weigh(low, params.weights) : null;
  const best = scorable ? weigh(high, params.weights) : null;

  const dimensions: DimensionScore[] = ids.map((id) => ({
    id,
    weight: params.weights[id],
    points:
      low[id] === null || high[id] === null ? null : span(low[id], high[id]),
    adds:
      worst && best ? span(worst.parts[id].adds, best.parts[id].adds) : null,
    loses:
      worst && best ? span(worst.parts[id].loses, best.parts[id].loses) : null,
  }));
  const base = {
    version: SCORE_VERSION,
    perspective: input.perspective,
    dimensions,
    doubts: input.doubts,
    ...reading(input, params, dimensions),
  } as const;

  if (!worst || !best) {
    return {
      ...base,
      status: 'not_scorable',
      score: null,
      caps: [],
      confidence: null,
      missing: [...missing, ...input.blocked],
    };
  }

  const bottom = limit(input, 'low', worst.total, params);
  const top = limit(input, 'high', best.total, params);
  const score = {
    min: Math.round(bottom.value),
    max: Math.round(top.value),
  };
  // S5: a range that changes the reading says too little to be shown.
  if (bandOf(score.min) !== bandOf(score.max)) {
    return {
      ...base,
      dimensions: dimensions.map((d) => ({ ...d, adds: null, loses: null })),
      status: 'not_scorable',
      score: null,
      caps: [],
      confidence: null,
      missing: ['wide_range'],
    };
  }
  const caps = (['distress', 'arrears', 'uncovered'] as const).flatMap((id) => {
    const removes = span(top.removed[id] ?? 0, bottom.removed[id] ?? 0);
    return removes.max > 0 ? [{ id, removes }] : [];
  });
  return {
    ...base,
    status: 'scored',
    score,
    caps,
    confidence: input.doubts.length ? 'medium' : 'high',
    missing: [],
  };
}

/** The outputs that are not the number. */
function reading(
  input: ScoreInputs,
  params: Params,
  dimensions: DimensionScore[],
): Pick<
  Score,
  'stability' | 'resilience' | 'strengths' | 'warnings' | 'limitations'
> {
  // Figures that contradict each other support no reading either.
  const usable = !input.blocked.length;
  const { income, outgoings, committed, lowestIncome } = input;
  const free = freeCash(input);
  const less = (a: Range, b: Range) => ({
    min: a.min - b.max,
    max: a.max - b.min,
  });
  const lowest = lowestIncome === null ? income : lowestIncome;
  return {
    stability: {
      margin: usable && income && outgoings ? less(income, outgoings) : null,
    },
    resilience: {
      months:
        usable && free && committed && committed.min > 0
          ? { min: free.min / committed.max, max: free.max / committed.min }
          : null,
      lowestMargin:
        usable && lowest && lowest !== 'unknown' && committed
          ? less(lowest, committed)
          : null,
    },
    strengths: usable
      ? dimensions.filter((d) => d.points?.min === 100).map((d) => d.id)
      : [],
    warnings: usable ? warningsFor(input, params) : [],
    limitations: ['no_future_guarantee'],
  };
}
