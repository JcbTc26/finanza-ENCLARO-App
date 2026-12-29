/**
 * Assessment-mode domain model. Framework independent: no DOM, no React.
 * It describes what each mode will need; it holds no questions, calculations
 * or scoring. See docs/METHODOLOGY.md.
 */
export const assessmentModes = ['personal', 'household', 'combined'] as const;
export type AssessmentMode = (typeof assessmentModes)[number];

export type Perspective = 'individual' | 'household';

/** Information areas per perspective. Areas are topics, not questions. */
export const informationAreas = {
  individual: [
    'Ingresos personales',
    'Gastos personales',
    'Deudas personales',
    'Ahorro y liquidez',
    'Patrimonio y obligaciones',
  ],
  household: [
    'Miembros del hogar',
    'Fuentes de ingresos de cada persona',
    'Gastos compartidos y personales',
    'Deudas individuales y compartidas',
    'Ahorro del hogar',
    'Patrimonio individual y compartido',
    'Personas dependientes y obligaciones del hogar',
  ],
} as const satisfies Record<Perspective, readonly string[]>;

export interface ModeDefinition {
  title: string;
  description: string;
  summary: string;
  /** Each perspective is collected and assessed on its own. */
  perspectives: readonly Perspective[];
  /** Analyses that only make sense with both perspectives. */
  crossAnalyses: readonly string[];
}

export const modeDefinitions: Record<AssessmentMode, ModeDefinition> = {
  personal: {
    title: 'Finanzas personales',
    description: 'Solo tus ingresos, gastos, deudas y ahorro.',
    summary: 'Tus ingresos, gastos, deudas, ahorro y patrimonio.',
    perspectives: ['individual'],
    crossAnalyses: [],
  },
  household: {
    title: 'Finanzas familiares',
    description: 'La economía de tu hogar y de quienes viven en él.',
    summary: 'Miembros, ingresos, gastos, deudas, ahorro y dependientes.',
    perspectives: ['household'],
    crossAnalyses: [],
  },
  combined: {
    title: 'Evaluación personal y familiar',
    description: 'Tus finanzas y las del hogar, por separado y comparadas.',
    summary: 'Tu diagnóstico, el del hogar y cómo se relacionan.',
    perspectives: ['individual', 'household'],
    crossAnalyses: [
      'Comparación entre tus finanzas y las del hogar',
      'Dependencias y desequilibrios financieros',
    ],
  },
};

export function isAssessmentMode(value: unknown): value is AssessmentMode {
  return assessmentModes.includes(value as AssessmentMode);
}

/**
 * Any datum the questionnaire asks for. Only `known` carries a value, so a
 * missing amount can never be read as zero.
 */
export type Answer<T> =
  | { status: 'known'; value: T }
  | { status: 'unknown' }
  | { status: 'declined' }
  | { status: 'not_applicable' };

export type AnswerStatus = Answer<never>['status'];

export function knownValue<T>(answer: Answer<T>): T | undefined {
  return answer.status === 'known' ? answer.value : undefined;
}

/** Data quality, recorded apart from anything about financial health. */
export type Completeness = Record<AnswerStatus, number>;

export function summarizeCompleteness(
  answers: readonly Answer<unknown>[],
): Completeness {
  const counts: Completeness = {
    known: 0,
    unknown: 0,
    declined: 0,
    not_applicable: 0,
  };
  for (const answer of answers) counts[answer.status] += 1;
  return counts;
}

/**
 * Who an expense, debt or asset belongs to. A shared item has no default
 * split: the shares are an answer of their own and may be unknown.
 */
export type Ownership =
  | { kind: 'individual'; memberId: string }
  | {
      kind: 'shared';
      memberIds: readonly string[];
      shares: Answer<Readonly<Record<string, number>>>;
    };

/** A household member may have no income, or it may not be known. */
export interface HouseholdMember {
  id: string;
  isDependant: Answer<boolean>;
  hasIncome: Answer<boolean>;
}
