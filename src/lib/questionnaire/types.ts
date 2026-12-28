import type { Answer, AnswerStatus, AssessmentMode } from '../assessment';
import type { MoneyInput, Period } from './money';

export const sections = {
  Q01: 'Tu hogar',
  Q02: 'Ingresos',
  Q03: 'Gastos',
  Q04: 'Deudas',
  Q05: 'Ahorro y liquidez',
  Q06: 'Patrimonio',
  Q07: 'Hábitos',
  Q08: 'Capacidad de resistencia',
  Q09: 'Aclaraciones',
  Q10: 'Revisión',
} as const;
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

export interface Context {
  mode: AssessmentMode;
  instance: Instance;
  /** Only answers to questions that currently apply are visible. */
  known: (id: string, key?: string) => RawValue | undefined;
  adults: Instance[];
}

type Text = string | ((c: Context) => string);

export interface Question {
  id: string;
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
}
