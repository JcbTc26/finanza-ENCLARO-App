import type { Perspective } from '../assessment';
import type { Range } from '../questionnaire/money';
import type { SourceId } from './sources';

export const categories = {
  budget: 'Presupuesto',
  debt: 'Deudas y crédito',
  liquidity: 'Dinero disponible',
  housing: 'Vivienda',
  vehicle: 'Vehículo',
  spending: 'Gastos pequeños',
  subscriptions: 'Suscripciones',
  income: 'Ingresos',
  household: 'Equilibrio del hogar',
} as const;
export type Category = keyof typeof categories;

/**
 * `problem` follows from the figures or facts declared. `warning` is a
 * screening signal or something that could happen. Neither is a score.
 */
export type Status = 'problem' | 'warning' | 'insufficient' | 'context';
/** How much it matters if true. Independent from confidence. */
export type Severity = 'critical' | 'high' | 'moderate';
/** How far the data behind it can be trusted. Never a probability. */
export type Confidence = 'high' | 'medium' | 'low';

export interface Evidence {
  label: string;
  value: string;
}

/** A monthly amount and its annual equivalent. Always an estimate. */
export interface Impact {
  kind: 'cost' | 'possible_saving';
  monthly: Range;
  annual: Range;
}

export interface Finding {
  /** Stable: `rule:perspective`, plus the member when it is about one. */
  id: string;
  rule: string;
  category: Category;
  perspective: Perspective;
  status: Status;
  /** Null for context and insufficient information. */
  severity: Severity | null;
  confidence: Confidence;
  title: string;
  /** What is happening. */
  what: string;
  /** Why it could be a problem. */
  why: string;
  evidence: Evidence[];
  /** Step ids of the answers it rests on. */
  answers: string[];
  /** P02 results it rests on, as `perspective.name`. */
  calculations: string[];
  missing: string[];
  context: string[];
  /**
   * The respondent's own habits, in their words. Only ever filled in the
   * individual perspective: the household view must never carry them.
   */
  personal?: string[];
  /** What would change the conclusion. */
  changes: string[];
  /** Step ids of related questions still without an answer. */
  followUps: string[];
  impact: Impact | null;
  sources: SourceId[];
}
