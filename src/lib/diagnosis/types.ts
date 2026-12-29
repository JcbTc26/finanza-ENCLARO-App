import type { Perspective } from '../assessment';
import type {
  Confidence,
  Evidence,
  Finding,
  Impact,
  Severity,
} from '../detection/types';
import type { Calculation } from '../questionnaire/calculations';
import type { Questionnaire } from '../questionnaire/engine';
import type { Range } from '../questionnaire/money';
import type { SupportResource } from './resources';

export interface DiagnosisInput {
  questionnaire: Questionnaire;
  calculation: Calculation;
  findings: Finding[];
  /** Month of the assessment, `AAAA-MM`. The domain never reads the clock. */
  asOf: string;
  resources?: SupportResource[];
}

export type Audience = 'private' | 'shared';

export const dimensionLabels = {
  income: 'Estabilidad de los ingresos',
  expenses: 'Gastos esenciales',
  housing: 'Vivienda',
  vehicle: 'Vehículo',
  debt: 'Deudas y crédito',
  liquidity: 'Liquidez y resistencia a imprevistos',
  household: 'Vulnerabilidad en el hogar',
  recurring: 'Gastos prescindibles recurrentes',
  obligations: 'Pagos y cambios próximos',
  sustainability: 'Estabilidad financiera',
} as const;
export type DimensionId = keyof typeof dimensionLabels;

export type DimensionState =
  'attention' | 'watch' | 'no_signals' | 'not_assessable';

export const stateLabels: Record<DimensionState, string> = {
  attention: 'Necesita atención',
  watch: 'A vigilar',
  no_signals: 'No vemos señales en lo que has contado',
  not_assessable: 'No se puede valorar',
};

export type Urgency = 'immediate' | 'near' | 'ongoing' | 'undetermined';
export const urgencyLabels: Record<Urgency, string> = {
  immediate: 'Atender ya',
  near: 'En los próximos meses',
  ongoing: 'Se mantiene en el tiempo',
  undetermined: 'Sin fecha conocida',
};
export const severityLabels: Record<Severity, string> = {
  critical: 'Muy grave',
  high: 'Grave',
  moderate: 'Moderado',
};
export type Level = 1 | 2 | 3 | 4 | 5 | 6;

/** What kind of claim it is. Kinds are never mixed in one sentence. */
export type StatementKind =
  'fact' | 'calculation' | 'estimate' | 'possible' | 'unknown';

export type StatementRole =
  | 'problem'
  | 'symptom'
  | 'factor'
  | 'possible_cause'
  | 'circumstance'
  | 'habit'
  | 'resilience'
  | 'missing'
  | 'note';

export interface Statement {
  kind: StatementKind;
  role: StatementRole;
  text: string;
  /** `answer:id`, `calc:perspective.name` or `finding:id`. */
  refs: string[];
  sensitive: boolean;
}

export interface Signal {
  id: string;
  rule: string;
  origin: 'detection' | 'diagnosis';
  perspective: Perspective;
  member?: string;
  status: Finding['status'];
  severity: Severity | null;
  confidence: Confidence;
  title: string;
  what: string;
  /** Why it matters, in the rule's own words. */
  why: string;
  evidence: Evidence[];
  refs: string[];
  missing: string[];
  impact: Impact | null;
}

export type BlockReason =
  | 'missing'
  | 'withheld'
  | 'not_asked'
  | 'contradiction'
  | 'unshared_split'
  /** Personal answers that a shared view never reads. */
  | 'private'
  | 'no_rule';

export interface Blocker {
  reason: BlockReason;
  refs: string[];
  text: string;
}

export interface Dimension {
  id: DimensionId;
  label: string;
  perspective: Perspective;
  state: DimensionState;
  incomplete: boolean;
  severity: Severity | null;
  /** Null when nothing is being claimed. */
  confidence: Confidence | null;
  signals: string[];
  blockers: Blocker[];
  /** A declared fact to show with the area, outside the problem list. */
  note?: string;
  refs: string[];
}

/**
 * Behaviour and net worth get a state but are not among the approved
 * dimensions: neither has a detection rule, so neither can need attention.
 */
export interface Lens {
  id: 'behaviour' | 'net_worth';
  label: string;
  state: Exclude<DimensionState, 'attention'>;
  statements: Statement[];
  refs: string[];
}

export type Component =
  | 'income'
  | 'housing'
  | 'vehicle'
  | 'instalments'
  | 'discretionary'
  | 'subscriptions'
  | 'small_spending';

/** How much of a gap a commitment could account for. Never proof of excess. */
export interface Explanation {
  component: Component;
  label: string;
  amount: Range | null;
  verdict: 'could_explain_alone' | 'contributes' | 'depends' | 'unknown';
  text: string;
  overlaps: Component[];
  necessary: boolean;
  refs: string[];
}

export interface Problem {
  id: string;
  title: string;
  why: string;
  evidence: Evidence[];
  /** True only when the anchor follows from the figures or declared facts. */
  confirmed: boolean;
  anchor: string;
  related: {
    signal: string;
    role: 'cause' | 'coping' | 'consequence' | 'opportunity';
  }[];
  level: Level;
  effectiveLevel: Level;
  override: 'arrears' | 'basic_needs' | 'imminent' | null;
  severity: Severity | null;
  confidence: Confidence;
  urgency: Urgency;
  confirmFirst: boolean;
  impact: {
    monthlyGap: Range | null;
    annualGap: Range | null;
    /** Missing for essentials and instalments alone; part of `monthlyGap`. */
    essentialGap: Range | null;
    periodGap: Range | null;
    cost: Impact[];
    possibleSaving: Impact[];
  };
  explanations: Explanation[];
  statements: Statement[];
  refs: string[];
}

export interface Figure {
  id: string;
  label: string;
  kind: 'calculation' | 'estimate';
  /** Cents. */
  amount?: Range;
  period?: 'month' | 'year' | 'once' | 'quarter';
  annual?: Range;
  /** Basis points. */
  ratio?: Range;
  /** Hundredths of a month. */
  months?: Range;
  note?: string;
  refs: string[];
}

export interface Scenario {
  id: string;
  title: string;
  /** Always a simulation, never the current situation. */
  kind: 'simulation';
  assumption: string;
  monthlyMargin: Range | null;
  /** Hundredths of a month the available cash would last. */
  monthsCovered: Range | null;
  text: string;
  refs: string[];
}

export interface Strength {
  id: string;
  text: string;
  refs: string[];
}

export interface DebtLine {
  id: string;
  label: string;
  balance: Range | null;
  payment: Range | null;
  /** Declared TAE, shown and never classified. */
  rate: string;
  refs: string[];
}

export interface Flow {
  /** Monthly cents. */
  amount: Range;
  annual: Range;
}

export interface Slice extends Flow {
  id: 'essential' | 'non_essential' | 'irregular' | 'spending' | 'debt';
  label: string;
  /** Basis points of income; null without income to compare with. */
  share: Range | null;
}

/** Where the month's money goes. Null and empty always mean "not known". */
export interface Distribution {
  income: Flow | null;
  /** Spending plus debt instalments. */
  out: Flow | null;
  slices: Slice[];
}

export interface View {
  audience: Audience;
  perspective: Perspective;
  situation: { headline: string; statements: Statement[] };
  dimensions: Dimension[];
  lenses: Lens[];
  problems: Problem[];
  strengths: Strength[];
  distribution: Distribution;
  figures: Figure[];
  scenarios: Scenario[];
  debts: DebtLine[];
  /** What the person said they could withstand, next to the figures. */
  declared: Statement[];
  /** Observable facts about one's own money. Private view only. */
  independence: Statement[];
  missing: Statement[];
  notices: string[];
  resources: SupportResource[];
}

export interface Diagnosis {
  asOf: string;
  views: View[];
}
