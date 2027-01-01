import { localised, msg } from './i18n';
/**
 * Assessment-mode domain model. Framework independent: no DOM, no React.
 * It describes what each mode will need; it holds no questions, calculations
 * or scoring. See docs/METHODOLOGY.md.
 */
export const assessmentModes = ['personal', 'household', 'combined'] as const;
export type AssessmentMode = (typeof assessmentModes)[number];

export type Perspective = 'individual' | 'household';

/** Information areas per perspective. Areas are topics, not questions. */
export const informationAreas = localised({
  individual: [
    msg('assessment.ingresos_personales'),
    msg('assessment.gastos_personales'),
    msg('assessment.deudas_personales'),
    msg('assessment.ahorro_y_liquidez'),
    msg('assessment.patrimonio_y_obligaciones'),
  ],
  household: [
    msg('assessment.miembros_del_hogar'),
    msg('assessment.fuentes_de_ingresos_de_cada'),
    msg('assessment.gastos_compartidos_y_personales'),
    msg('assessment.deudas_individuales_y_compartidas'),
    msg('assessment.ahorro_del_hogar'),
    msg('assessment.patrimonio_individual_y_compartido'),
    msg('assessment.personas_dependientes_y_obligaciones_del'),
  ],
} as const satisfies Record<Perspective, readonly string[]>);

export interface ModeDefinition {
  title: string;
  description: string;
  summary: string;
  /** Each perspective is collected and assessed on its own. */
  perspectives: readonly Perspective[];
  /** Analyses that only make sense with both perspectives. */
  crossAnalyses: readonly string[];
}

export const modeDefinitions: Record<AssessmentMode, ModeDefinition> =
  localised({
    personal: {
      title: msg('assessment.finanzas_personales'),
      description: msg('assessment.solo_tus_ingresos_gastos_deudas'),
      summary: msg('assessment.tus_ingresos_gastos_deudas_ahorro'),
      perspectives: ['individual'],
      crossAnalyses: [],
    },
    household: {
      title: msg('assessment.finanzas_familiares'),
      description: msg('assessment.la_economia_de_tu_hogar'),
      summary: msg('assessment.miembros_ingresos_gastos_deudas_ahorro'),
      perspectives: ['household'],
      crossAnalyses: [],
    },
    combined: {
      title: msg('assessment.evaluacion_personal_y_familiar'),
      description: msg('assessment.tus_finanzas_y_las_del'),
      summary: msg('assessment.tu_diagnostico_el_del_hogar'),
      perspectives: ['individual', 'household'],
      crossAnalyses: [
        msg('assessment.comparacion_entre_tus_finanzas_y'),
        msg('assessment.dependencias_y_desequilibrios_financieros'),
      ],
    },
  });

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
