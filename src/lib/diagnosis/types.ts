import { localised, msg } from '../i18n';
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

/**
 * Everything the diagnosis reads (P04.1): it is a pure function of this, so the
 * same answers give the same figures in every language.
 */
export interface DiagnosisInput {
  questionnaire: Questionnaire;
  calculation: Calculation;
  findings: Finding[];
  /** Month of the assessment, `AAAA-MM`. The domain never reads the clock. */
  asOf: string;
  resources?: SupportResource[];
}

/** `shared` views never read personal answers (docs/PRIVACY.md). */
export type Audience = 'private' | 'shared';

/** The ten approved areas of P04.1. Labels follow the language. */
export const dimensionLabels = localised({
  income: msg('diagnosis.types.estabilidad_de_los_ingresos'),
  expenses: msg('diagnosis.types.gastos_esenciales'),
  housing: msg('diagnosis.types.vivienda'),
  vehicle: msg('diagnosis.types.vehiculo'),
  debt: msg('diagnosis.types.deudas_y_credito'),
  liquidity: msg('diagnosis.types.liquidez_y_resistencia_a_imprevistos'),
  household: msg('diagnosis.types.vulnerabilidad_en_el_hogar'),
  recurring: msg('diagnosis.types.gastos_prescindibles_recurrentes'),
  obligations: msg('diagnosis.types.pagos_y_cambios_proximos'),
  sustainability: msg('diagnosis.types.estabilidad_financiera'),
} as const);
export type DimensionId = keyof typeof dimensionLabels;

/** `no_signals` is not a clean bill of health; unknown is `not_assessable`. */
export type DimensionState =
  'attention' | 'watch' | 'no_signals' | 'not_assessable';

export const stateLabels: Record<DimensionState, string> = localised({
  attention: msg('diagnosis.types.necesita_atencion'),
  watch: msg('common.a_vigilar'),
  no_signals: msg('diagnosis.types.no_vemos_senales_en_lo'),
  not_assessable: msg('diagnosis.types.no_se_puede_valorar'),
});

/** When it matters, independent from how much (`severity`). */
export type Urgency = 'immediate' | 'near' | 'ongoing' | 'undetermined';
export const urgencyLabels: Record<Urgency, string> = localised({
  immediate: msg('diagnosis.types.atender_ya'),
  near: msg('diagnosis.types.en_los_proximos_meses'),
  ongoing: msg('diagnosis.types.se_mantiene_en_el_tiempo'),
  undetermined: msg('diagnosis.types.sin_fecha_conocida'),
});
export const severityLabels: Record<Severity, string> = localised({
  critical: msg('diagnosis.types.muy_grave'),
  high: msg('diagnosis.types.grave'),
  moderate: msg('diagnosis.types.moderado'),
});
/** Priority order of a problem, 1 first. Not a grade of the person. */
export type Level = 1 | 2 | 3 | 4 | 5 | 6;

/** What kind of claim it is. Kinds are never mixed in one sentence. */
export type StatementKind =
  'fact' | 'calculation' | 'estimate' | 'possible' | 'unknown';

/** What the sentence does in a problem: a cause is only ever `possible_cause`. */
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

/**
 * One sentence and what it rests on. `text` is already in the language in use;
 * `sensitive` marks personal content that a shared view must not carry.
 */
export interface Statement {
  kind: StatementKind;
  role: StatementRole;
  text: string;
  /** `answer:id`, `calc:perspective.name` or `finding:id`. */
  refs: string[];
  sensitive: boolean;
}

/** A finding of P03, or one added by P04, in a common shape before grouping. */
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

/** Why an area cannot be valued. Unknown is never read as zero. */
export type BlockReason =
  | 'missing'
  | 'withheld'
  | 'not_asked'
  | 'contradiction'
  | 'unshared_split'
  /** Personal answers that a shared view never reads. */
  | 'private'
  | 'no_rule';

/** One thing that stops or limits a dimension, with its `answer:` references. */
export interface Blocker {
  reason: BlockReason;
  refs: string[];
  text: string;
}

/** One area for one perspective; `incomplete` can go with any `state`. */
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

/**
 * Signals that share a cause, told once. `level` is the base priority and
 * `effectiveLevel` the one after an `override`. Amounts in `impact` overlap and
 * must never be added together.
 */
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

/** A headline number taken from P02. Units are given per field. */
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

/** An arithmetic "what if" over declared figures, never a forecast. */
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

/** Only what the data supports; it never offsets a problem. */
export interface Strength {
  id: string;
  text: string;
  refs: string[];
}

/** A debt as declared. Null means not known, not zero. */
export interface DebtLine {
  id: string;
  label: string;
  balance: Range | null;
  payment: Range | null;
  /** Declared TAE, shown and never classified. */
  rate: string;
  refs: string[];
}

/** The same money per month and per year. */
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

/**
 * One perspective for one audience. A household is never the sum of people's
 * private views, and a shared view is built without their personal answers.
 */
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

/** `asOf` is `AAAA-MM`, given by the caller so results are reproducible. */
export interface Diagnosis {
  asOf: string;
  views: View[];
}
