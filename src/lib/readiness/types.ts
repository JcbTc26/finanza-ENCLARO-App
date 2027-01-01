import type { Perspective } from '../assessment';
import type { Audience } from '../diagnosis/types';

/*
 * P07.2. Four separate descriptions: none is added to, or averaged with,
 * another. There is no score and no investor profile.
 */
export type ReadinessState =
  'stabilise' | 'insufficient' | 'protect' | 'foundations';

/** "none_observed" never means that a loss is affordable or safe. */
export type CapacityValue =
  'limited' | 'conditioned' | 'none_observed' | 'not_assessable';

/** A reason or a piece of missing information, with what it rests on. */
export interface Factor {
  code: string;
  text: string;
  /** `answer:`, `calc:` and `finding:` references, as in the diagnosis. */
  refs: string[];
  /** Figures behind it, as the finding states them. */
  evidence?: { label: string; value: string }[];
}

/** Economic room to bear a loss; not tolerance and not knowledge. */
export interface Capacity {
  value: CapacityValue;
  limitations: Factor[];
  missing: Factor[];
  note: string;
}

/** What the figures say about one perspective, for one audience. */
export interface ReadinessView {
  audience: Audience;
  perspective: Perspective;
  readiness: {
    state: ReadinessState;
    label: string;
    reasons: Factor[];
    missing: Factor[];
  };
  /** Economic limitations only: nothing from the optional questions. */
  capacity: Capacity;
}

/** Optional P07.1 questions. Stable ids: answers are keyed by them. */
export type QuestionId =
  | 'rk_horizon'
  | 'rk_loss_effect'
  | 'rk_drop_reaction'
  | 'rk_drop_bearable'
  | 'rk_know_inflation'
  | 'rk_know_diversification'
  | 'rk_know_risk'
  | 'rk_know_liquidity'
  | 'rk_know_costs'
  | 'rk_know_loss';

/** Financial education topics a knowledge question or text is about. */
export type Concept =
  | 'inflation'
  | 'diversification'
  | 'risk_return'
  | 'liquidity'
  | 'costs'
  | 'capital_loss';

/** Options are matched by `id`; their labels follow the language. */
export interface Question {
  id: QuestionId;
  group: 'capacity' | 'tolerance' | 'knowledge';
  text: string;
  options: { id: string; label: string }[];
  concept?: Concept;
  /** Knowledge only. */
  correct?: string;
}

/** Answers to the optional questions, kept in memory by the caller. */
export type OptionalAnswers = Partial<Record<QuestionId, string>>;

/** Sources that back the educational texts. */
export type SourceId =
  'ecb_inflation' | 'fpt_steps' | 'fpt_invest' | 'fpt_2027' | 'eu_costs';

/** `read` is when it was checked, shown so that age can be judged. */
export interface Source {
  id: SourceId;
  title: string;
  url: string;
  /** Date it was read. */
  read: string;
}

/** A general explanation, identical for everyone. */
export interface Explanation {
  concept: Concept;
  title: string;
  text: string;
  /** False keeps it out of any public build. */
  verified: boolean;
  sources: SourceId[];
}

/** Learning topics of P07.1. */
export type PathwayId =
  | 'stability'
  | 'objectives'
  | 'inflation'
  | 'risk_return'
  | 'diversification'
  | 'liquidity'
  | 'costs_loss';

/** Education, not a route to any product; the limit is always shown. */
export interface Pathway {
  id: PathwayId;
  title: string;
  /** Empty when the explanations of its concepts say it all. */
  explains: string;
  /** The limit or risk that is always said with it. */
  limit: string;
  concepts: Concept[];
  /** False keeps it out of any public build. */
  verified: boolean;
  sources: SourceId[];
}

/** A concept worth revisiting. It is not a mark and is never counted. */
export interface Clarification {
  concept: Concept;
  question: QuestionId;
  reason: 'other_answer' | 'unsure';
}

/** Belongs to whoever answered. Never part of a shared view. */
export interface PersonalAssessment {
  perspective: Perspective;
  /** Economic limitations plus horizon and effect of a loss. */
  capacity: Capacity;
  /** Declared preferences in the person's own words, or null if skipped. */
  tolerance: {
    answers: { question: QuestionId; text: string; answer: string }[];
    notes: string[];
  } | null;
  clarify: Clarification[];
}

/** The four descriptions stay separate: no score and no investor profile. */
export interface Readiness {
  version: string;
  views: ReadinessView[];
  personal: PersonalAssessment;
  /** The optional questions that apply, in order. Never required. */
  questions: Question[];
  /** The same content in the same order for everyone. */
  pathways: Pathway[];
  explanations: Explanation[];
}
