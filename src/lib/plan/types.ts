import type { Perspective } from '../assessment';
import type { Confidence, Finding } from '../detection/types';
import type { SupportResource } from '../diagnosis/resources';
import type { Audience, Diagnosis, Level, Urgency } from '../diagnosis/types';
import type { SpendingAnalysis } from '../detection/spending';
import type { Calculation } from '../questionnaire/calculations';
import type { Questionnaire } from '../questionnaire/engine';
import type { Range } from '../questionnaire/money';

export interface PlanInput {
  questionnaire: Questionnaire;
  calculation: Calculation;
  findings: Finding[];
  diagnosis: Diagnosis;
}

export const stageLabels = {
  protection: 'Protección',
  stabilisation: 'Estabilización',
  recovery: 'Recuperación',
  consolidation: 'Consolidación',
} as const;
export type Stage = keyof typeof stageLabels;

/** Order of concern inside a stage. */
export const categories = [
  'essentials',
  'deficit',
  'liquidity',
  'debt',
  'income',
  'spending',
  'preservation',
] as const;
export type Category = (typeof categories)[number];

/** Order of action inside a category. */
export const kinds = [
  'protect',
  'check',
  'relieve',
  'change',
  'minor',
  'keep',
] as const;
export type Kind = (typeof kinds)[number];

export type StrategyId =
  | 'N1'
  | 'N2'
  | 'N3'
  | 'N4'
  | 'F1'
  | 'F2'
  | 'F3'
  | 'V1'
  | 'V2'
  | 'C1'
  | 'C2'
  | 'C3'
  | 'D1'
  | 'D2'
  | 'D3'
  | 'D4'
  | 'D5'
  | 'D6'
  | 'G1'
  | 'G2'
  | 'G3'
  | 'G4'
  | 'L1'
  | 'L2'
  | 'L3'
  | 'I1'
  | 'I2'
  | 'H1'
  | 'H2'
  | 'H3'
  | 'P1'
  | 'P2';

export type SimulationId =
  | 'recurring'
  | 'housing'
  | 'vehicle'
  | 'income'
  | 'liquidity'
  | 'debt_extra'
  | 'debt_offer'
  | 'debt_methods';

/** Never an achieved saving: what is done is already in the answers. */
export interface PlanImpact {
  monthly: Range;
  annual: Range;
  /** `declared`: the person said it can be done. */
  state: 'hypothetical' | 'declared';
}

/** Whether one option alone would cover the monthly gap. */
export type Coverage = 'covers' | 'depends' | 'not_enough' | 'unknown';

export interface Proposal {
  /** Stable: `strategy:perspective[:member]`. */
  id: string;
  strategy: StrategyId;
  scope: { perspective: Perspective; member?: string; label: string };
  stage: Stage;
  category: Category;
  kind: Kind;
  priority: { rank: number; level: Level | null };
  urgency: Urgency;
  /** Problem ids, or signal ids when no problem groups them. */
  findings: string[];
  /** Readable reason it applies to this person: never empty. */
  basis: string[];
  title: string;
  objective: string;
  text: string;
  options: string[];
  conditions: string[];
  impact: PlanImpact | null;
  impactNote: string | null;
  /** Null when there is no monthly gap to compare with. */
  coversGap: Coverage | null;
  risks: string[];
  alternatives: string[];
  confidence: Confidence;
  missing: string[];
  completion: string[];
  optional: boolean;
  simulations: SimulationId[];
  refs: string[];
}

export interface Deferred {
  strategy: StrategyId;
  title: string;
  reason:
    | 'protect_first'
    | 'deficit_first'
    | 'liquidity_first'
    | 'ruled_out'
    | 'distress';
  text: string;
}

export interface LiquidityReference {
  /** Internal protection reference, never a guarantee. */
  months: 3 | 6;
  reasons: string[];
  /** Hundredths of a month, after known upcoming payments. */
  coverage: Range | null;
}

/** The figures a simulation starts from. Null always means "not known". */
export interface Baseline {
  margin: Range | null;
  committed: Range | null;
  cash: Range | null;
  upcoming: Range | null;
  referenceMonths: 3 | 6;
  costs: {
    discretionary: Range | null;
    subscriptions: Range | null;
    small_spending: Range | null;
    housing: Range | null;
    vehicle: Range | null;
    vehicleLoan: Range | null;
  };
}

/** What is already known of a debt, to start a simulation from. */
export interface PlanDebt {
  id: string;
  label: string;
  /** Cents; null when not known exactly. */
  balance: number | null;
  payment: number | null;
  mortgage: boolean;
  arrears: boolean;
}

export interface PlanView {
  audience: Audience;
  perspective: Perspective;
  summary: string[];
  stage: Stage;
  gap: Range | null;
  /** True when dropping every non-essential expense would still not cover it. */
  minorCannotCover: boolean;
  liquidity: LiquidityReference;
  proposals: Proposal[];
  deferred: Deferred[];
  baseline: Baseline;
  /** P05.2A: how each expense was read, and why. */
  spending: SpendingAnalysis;
  /** Empty where debt details must not be shown. */
  debts: PlanDebt[];
  simulations: SimulationId[];
  notices: string[];
  resources: SupportResource[];
}

export interface Plan {
  asOf: string;
  views: PlanView[];
}
