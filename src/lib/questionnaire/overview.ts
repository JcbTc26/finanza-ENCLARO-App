import { intlTag } from '../i18n/locale';
import { localised, msg, t } from '../i18n';
import { calculate, type Outcome, type View } from './calculations';
import type { Questionnaire } from './engine';
import { formatEuros, type Range } from './money';
import { sections, type Step } from './types';

/*
 * The preliminary view after the essential stage. It only formats P02 results:
 * a figure is shown when it is complete, and nothing is rated or advised.
 */
export interface Figure {
  id: string;
  label: string;
  /** Null unless every datum it needs is known. */
  value: string | null;
  /** Questions that would complete it. */
  missing: Step[];
  /** Why no answer would complete it. */
  blocked: string | null;
}

export interface Overview {
  groups: { title: string; figures: Figure[] }[];
  /** Why the detail stage asks more, by section. */
  pending: { section: string; reasons: string[] }[];
  /** Detail steps still without an answer. */
  next: Step | undefined;
  notes: string[];
}

const euros = ({ min, max }: Range) =>
  min === max
    ? formatEuros(min)
    : t('questionnaire.overview.entre_y', formatEuros(min), formatEuros(max));
const months = ({ min, max }: Range) => {
  const show = (n: number) => (n / 100).toLocaleString(intlTag());
  return min === max
    ? t('common.meses', show(min))
    : t('questionnaire.overview.entre_y_meses', show(min), show(max));
};

const rows: [keyof View, string, (r: Range) => string][] = localised([
  ['income', msg('questionnaire.overview.ingresos_netos_al_mes'), euros],
  ['expenses', msg('questionnaire.overview.gastos_al_mes'), euros],
  ['debtService', msg('questionnaire.overview.cuotas_de_deudas_al_mes'), euros],
  [
    'cashFlow',
    msg('questionnaire.overview.margen_mensual_ingresos_menos_gastos'),
    euros,
  ],
  ['availableCash', msg('questionnaire.overview.dinero_disponible'), euros],
  [
    'essentialAndDebtCoverage',
    msg('questionnaire.overview.tiempo_que_cubre_los_gastos'),
    months,
  ],
]);

export function buildOverview(
  questionnaire: Questionnaire,
  seen: ReadonlySet<string>,
): Overview {
  const { steps, facts } = questionnaire;
  const result = calculate(facts);
  const find = (label: string) => {
    const id = label.replace(/^income_month(?=:|$)/, 'income_month1');
    return steps.find((s) => s.id === id);
  };
  const figures = (view: View): Figure[] =>
    rows.map(([id, label, show]) => {
      const outcome = view[id] as Outcome;
      // By design, not a gap: completing other data would not help.
      const unclassified =
        outcome.status !== 'complete' &&
        outcome.missing.includes('contribution_not_classified');
      const missing =
        outcome.status === 'complete' || unclassified
          ? []
          : [...new Set(outcome.missing.flatMap((m) => find(m) ?? []))];
      return {
        id,
        label,
        value: outcome.status === 'complete' ? show(outcome.value) : null,
        missing,
        blocked: unclassified
          ? t('questionnaire.overview.no_se_sabe_que_parte')
          : outcome.status !== 'complete' && missing.length === 0
            ? outcome.reason
            : null,
      };
    });
  const groups = [
    ...(result.individual
      ? [
          {
            title: t('questionnaire.overview.tus_cifras'),
            figures: figures(result.individual),
          },
        ]
      : []),
    ...(result.household
      ? [
          {
            title: t('questionnaire.overview.el_hogar'),
            figures: figures(result.household),
          },
        ]
      : []),
  ];

  const detail = steps.filter((s) => s.tier === 'detail' && !seen.has(s.id));
  const pending = new Map<string, Set<string>>();
  for (const step of detail) {
    const section = sections[step.question.section];
    pending.set(section, (pending.get(section) ?? new Set()).add(step.reason!));
  }

  const notes = [t('questionnaire.overview.son_cifras_provisionales_solo_con')];
  if (facts.debts.some((d) => d.type === 'credit_card')) {
    notes.push(t('questionnaire.overview.si_una_tarjeta_se_paga'));
  }
  if (
    facts.adults.some(
      (a) => facts.known('income_regularity', a.key) === 'irregular',
    )
  ) {
    notes.push(t('questionnaire.overview.con_ingresos_que_cambian_las'));
  }
  return {
    groups,
    pending: [...pending].map(([section, reasons]) => ({
      section,
      reasons: [...reasons],
    })),
    next: detail[0],
    notes,
  };
}
