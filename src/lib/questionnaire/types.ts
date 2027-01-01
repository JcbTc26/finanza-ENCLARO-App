import { localised, msg } from '../i18n';
import type { Answer, AnswerStatus, AssessmentMode } from '../assessment';
import type { Topic } from '../detection/triggers';
import type { MoneyInput, Period } from './money';

/** Questionnaire blocks. The ids follow docs/P01-QUESTIONNAIRE-SPEC.md. */
export const sections = localised({
  Q01: msg('questionnaire.types.tu_hogar'),
  Q02: msg('questionnaire.types.ingresos'),
  Q03: msg('questionnaire.types.gastos'),
  Q04: msg('questionnaire.types.deudas'),
  Q05: msg('questionnaire.types.ahorro'),
  Q06: msg('questionnaire.types.bienes'),
  Q07: msg('questionnaire.types.habitos'),
  Q08: msg('questionnaire.types.imprevistos'),
  Q11: msg('questionnaire.types.para_entenderlo_mejor'),
  Q09: msg('questionnaire.types.aclaraciones'),
  Q10: msg('questionnaire.types.revision'),
} as const);
export type SectionId = keyof typeof sections;

export type AnswerType =
  'money' | 'single' | 'multi' | 'yesno' | 'count' | 'percent' | 'month';

/** Original answer as given: text for numbers, ids for options. */
export type RawValue = MoneyInput | string | string[];
export type Answers = Readonly<Record<string, Answer<RawValue>>>;
export type MissingStatus = Exclude<AnswerStatus, 'known'>;

export interface Option {
  id: string;
  label: string;
  /** Cannot be combined with other options in a multiple choice. */
  exclusive?: boolean;
}

export type RepeatKind =
  | 'adult'
  | 'dependant'
  | 'debt'
  | 'asset'
  /** One per adult for each debt or asset. */
  | 'debtShare'
  | 'assetShare';

/**
 * One subject a question is repeated for: an adult, dependant, debt or asset.
 */
export interface Instance {
  key: string;
  /** Anonymous label: "Adulto B", "Dependiente 1", "Préstamo personal 2". */
  label: string;
  /** True when it refers to the person answering. */
  self: boolean;
  /** Debt or asset type. */
  type?: string;
  /** Debt or asset key, for per-adult shares. */
  parent?: string;
}

/** What `applies` and text functions may read. */
export interface Context {
  mode: AssessmentMode;
  instance: Instance;
  /** Only answers to questions that currently apply are visible. */
  known: (id: string, key?: string) => RawValue | undefined;
  adults: Instance[];
}

type Text = string | ((c: Context) => string);

/**
 * When a question is asked. `essential` feeds the figures; `detail` follows
 * them and says why; `extra` is voluntary.
 */
export type Tier = 'essential' | 'detail' | 'extra';

/**
 * Facts, never thresholds. They only read essential answers, so a detail answer
 * cannot move questions in front of the one on screen.
 */
export interface Signals {
  deficit: boolean;
  creditUse: boolean;
  arrears: boolean;
  noSaving: boolean;
  irregular: boolean;
  incomeDown: boolean;
  singleEarner: boolean;
  /** Income, expenses or instalments are not fully known. */
  marginUnknown: boolean;
  combinedAdults: boolean;
  /** Lines of investigation the figures justify. */
  investigate: ReadonlySet<Topic>;
}

/** Why a detail question is asked, or null to leave it as voluntary. */
export type Reason = (s: Signals) => string | null;

/** Questions that share a screen. Each keeps its own answer. */
export type GroupId =
  | 'basics'
  | 'daily'
  | 'other'
  | 'months'
  | 'debt'
  | 'counts'
  | 'home'
  | 'family'
  | 'work'
  | 'incomeDetail'
  | 'outlook'
  | 'personal'
  | 'debtTerms'
  | 'share'
  | 'others'
  | 'credit'
  | 'cash'
  | 'restricted'
  | 'cushion'
  | 'assetCounts'
  | 'asset'
  | 'habits'
  | 'habits2'
  | 'resilience'
  | 'support'
  | 'housingCost'
  | 'vehicle'
  | 'small'
  | 'subscriptions'
  | 'spendOut'
  | 'spendBuy'
  | 'spendKeep'
  | 'season'
  | 'pay'
  | 'incomeChange'
  | 'annual'
  | 'debtOwner'
  | 'saving'
  | 'habits3'
  | 'backup'
  | 'vehicleCost';

export interface Question {
  id: string;
  /** Optional parts the person may add up instead of giving the total. */
  breakdown?: { id: string; label: string }[];
  section: SectionId;
  type: AnswerType;
  text: Text;
  help?: Text;
  options?: Option[] | ((c: Context) => Option[]);
  /** Human description of the condition, used in the specification. */
  appliesText?: string;
  applies?: (c: Context) => boolean;
  required?: boolean;
  /** Ways of not giving the datum that make sense here. */
  allow?: MissingStatus[];
  /** Money only: periods on offer. None means a balance or a value. */
  periods?: Period[];
  min?: number;
  max?: number;
  /** Absent means essential. */
  detail?: Reason;
  /** True when the answer is not needed: already derivable or not relevant. */
  redundant?: (s: Signals) => boolean;
  group?: GroupId;
  /** Field label when the question shares a screen. */
  short?: Text;
  relevance: string;
  /** What the assessment cannot do without it. */
  missing: string;
  critical?: boolean;
}

export interface Block {
  repeat?: RepeatKind;
  questions: Question[];
}

export interface Step {
  id: string;
  question: Question;
  instance: Instance;
  text: string;
  help: string | undefined;
  options: Option[];
  short: string | undefined;
  tier: Tier;
  /** Only for detail steps. */
  reason: string | undefined;
}
