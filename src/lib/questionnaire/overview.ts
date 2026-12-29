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
    : `entre ${formatEuros(min)} y ${formatEuros(max)}`;
const months = ({ min, max }: Range) => {
  const show = (n: number) => (n / 100).toLocaleString('es-ES');
  return min === max
    ? `${show(min)} meses`
    : `entre ${show(min)} y ${show(max)} meses`;
};

const rows: [keyof View, string, (r: Range) => string][] = [
  ['income', 'Ingresos al mes', euros],
  ['expenses', 'Gastos al mes', euros],
  ['debtService', 'Cuotas de deudas al mes', euros],
  ['cashFlow', 'Margen al mes (ingresos menos gastos y cuotas)', euros],
  ['availableCash', 'Dinero disponible', euros],
  [
    'essentialAndDebtCoverage',
    'Gasto imprescindible y cuotas que cubre ese dinero',
    months,
  ],
];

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
          ? 'No se sabe qué parte de tu aportación a lo común es imprescindible.'
          : outcome.status !== 'complete' && missing.length === 0
            ? outcome.reason
            : null,
      };
    });
  const groups = [
    ...(result.individual
      ? [{ title: 'Tus cifras', figures: figures(result.individual) }]
      : []),
    ...(result.household
      ? [{ title: 'El hogar', figures: figures(result.household) }]
      : []),
  ];

  const detail = steps.filter((s) => s.tier === 'detail' && !seen.has(s.id));
  const pending = new Map<string, Set<string>>();
  for (const step of detail) {
    const section = sections[step.question.section];
    pending.set(section, (pending.get(section) ?? new Set()).add(step.reason!));
  }

  const notes = [
    'Son cifras provisionales calculadas solo con lo que has indicado. No ponen nota ni recomiendan nada.',
  ];
  if (facts.debts.some((d) => d.type === 'credit_card')) {
    notes.push(
      'Si una tarjeta se paga entera cada mes y sus compras ya están en los gastos, pueden contarse dos veces.',
    );
  }
  if (
    facts.adults.some(
      (a) => facts.known('income_regularity', a.key) === 'irregular',
    )
  ) {
    notes.push(
      'Con ingresos que cambian, las cifras van del peor al mejor de los tres últimos meses.',
    );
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
