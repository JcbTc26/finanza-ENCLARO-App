import type { Perspective } from '../assessment';
import type { Range } from '../questionnaire/money';

/*
 * P06.2: EXPERIMENTAL. Not validated, not approved and never shown to users.
 * A pure function of monthly figures: see
 * docs/P06-FINANCIAL-SCORING-METHODOLOGY.md. Money is integer cents a month.
 */
export const SCORE_VERSION = 'p06-experimental-0.2';

export type DimensionId = 'balance' | 'liquidity' | 'debt' | 'stability';
export type CapId =
  | 'uncovered'
  | 'distress'
  | 'arrears'
  | 'deficit'
  | 'upcoming'
  | 'low_month'
  | 'cushion';
export type Confidence = 'high' | 'medium' | 'low';

/** Points at given values; straight lines in between, flat outside. */
type Curve = [number, number][];

export interface Params {
  weights: Record<DimensionId, number>;
  curves: Record<DimensionId, Curve>;
  caps: Record<CapId, number>;
  /** Months of cover under which the cushion cap applies. */
  cushionMonths: number;
  /**
   * `independent`: a cap is scaled by the dimensions that did not cause it, so
   * two households under the same cap still differ. `ceiling`: a flat maximum.
   */
  capMode: 'independent' | 'ceiling';
}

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
  caps: {
    uncovered: 20,
    distress: 20,
    arrears: 30,
    deficit: 39,
    upcoming: 59,
    cushion: 69,
    low_month: 79,
  },
  cushionMonths: 1,
  capMode: 'independent',
};

/** The dimensions already measuring what each cap is about. */
const capCause: Record<CapId, DimensionId[]> = {
  uncovered: ['balance'],
  distress: [],
  arrears: [],
  deficit: ['balance'],
  upcoming: ['liquidity'],
  low_month: ['stability'],
  cushion: ['liquidity'],
};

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
}

export interface Cap {
  id: CapId;
  max: number;
  /** `low`: it may apply, so only the pessimistic end is limited. */
  applies: 'both' | 'low';
}

export const bands = [
  { from: 0, label: 'Vulnerable' },
  { from: 40, label: 'Ajustada' },
  { from: 80, label: 'Sólida' },
] as const;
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
  /** Caps that apply or may apply, also when there is no score. */
  vulnerabilities: CapId[];
  limitations: Limitation[];
}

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

/** `low` pairs the worst end of every figure, `high` the best one. */
function at(
  input: ScoreInputs,
  end: 'low' | 'high',
  curves: Params['curves'],
): Record<DimensionId, number | null> {
  const worst = end === 'low';
  const earn = (r: Range) => (worst ? r.min : r.max);
  const cost = (r: Range) => (worst ? r.max : r.min);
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

function capsFor(input: ScoreInputs, params: Params): Cap[] {
  const { income, outgoings, committed, cash } = input;
  const upcoming = input.upcoming === 'unknown' ? null : input.upcoming;
  const found: Cap[] = [];
  const add = (id: CapId, sure: boolean, possible: boolean) => {
    if (sure || possible) {
      found.push({ id, max: params.caps[id], applies: sure ? 'both' : 'low' });
    }
  };
  if (income && committed) {
    add('uncovered', income.max < committed.min, income.min < committed.max);
  }
  add('distress', input.distress, false);
  add('arrears', input.arrears === true, false);
  if (income && outgoings) {
    add('deficit', income.max < outgoings.min, income.min < outgoings.max);
  }
  if (upcoming && upcoming.max > 0 && cash && income && outgoings) {
    const spare = (flow: number) => 3 * Math.max(0, flow);
    add(
      'upcoming',
      upcoming.min > cash.max + spare(income.max - outgoings.min),
      upcoming.max > cash.min + spare(income.min - outgoings.max),
    );
  }
  const lowest = input.lowestIncome;
  if (lowest && lowest !== 'unknown' && committed) {
    add('low_month', lowest.max < committed.min, lowest.min < committed.max);
  }
  const free = freeCash(input);
  if (free && committed) {
    add(
      'cushion',
      free.max < params.cushionMonths * committed.min,
      free.min < params.cushionMonths * committed.max,
    );
  }
  return found;
}

export function scoreFrom(input: ScoreInputs, params: Params = PARAMS): Score {
  const low = at(input, 'low', params.curves);
  const high = at(input, 'high', params.curves);
  const ids = Object.keys(params.weights) as DimensionId[];
  const dimensions = ids.map((id) => ({
    id,
    weight: params.weights[id],
    points:
      low[id] === null || high[id] === null
        ? null
        : { min: Math.round(low[id]), max: Math.round(high[id]) },
  }));
  const caps = capsFor(input, params);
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
  const scorable = !missing.length && !input.blocked.length;
  const base = {
    version: SCORE_VERSION,
    perspective: input.perspective,
    dimensions,
    caps,
    doubts: input.doubts,
    ...reading(input, caps, dimensions),
  } as const;

  // Never renormalised: leaving a dimension out would flatter the rest.
  if (!scorable) {
    return {
      ...base,
      status: 'not_scorable',
      score: null,
      confidence: null,
      missing: [...missing, ...input.blocked],
    };
  }

  const average = (values: typeof low, of: DimensionId[]) => {
    const weight = of.reduce((n, id) => n + params.weights[id], 0);
    return (
      of.reduce((n, id) => n + params.weights[id] * values[id]!, 0) / weight
    );
  };
  const limit = (values: typeof low, cap: Cap) =>
    params.capMode === 'ceiling'
      ? cap.max
      : (cap.max *
          average(
            values,
            ids.filter((id) => !capCause[cap.id].includes(id)),
          )) /
        100;
  const total = (values: typeof low, limits: Cap[]) =>
    Math.round(
      Math.min(average(values, ids), ...limits.map((c) => limit(values, c))),
    );
  const score = {
    min: total(low, caps),
    max: total(
      high,
      caps.filter((c) => c.applies === 'both'),
    ),
  };
  return {
    ...base,
    status: 'scored',
    score,
    confidence:
      bandOf(score.min) !== bandOf(score.max)
        ? 'low'
        : input.doubts.length
          ? 'medium'
          : 'high',
    missing: [],
  };
}

/** The outputs that are not the number. */
function reading(
  input: ScoreInputs,
  caps: Cap[],
  dimensions: DimensionScore[],
): Pick<
  Score,
  'stability' | 'resilience' | 'strengths' | 'vulnerabilities' | 'limitations'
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
    vulnerabilities: usable ? caps.map((c) => c.id) : [],
    limitations: ['no_future_guarantee'],
  };
}
