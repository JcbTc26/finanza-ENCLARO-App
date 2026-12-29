import { euros, money, PARTIAL_ESSENTIAL, type Base, type Scope } from './base';

const incomeRefs = [
  'income_has',
  'income_net',
  'income_month1',
  'income_month2',
  'income_month3',
  'income_extra',
  'dependant_income',
];
export const spendingRefs = [
  'exp_housing',
  'exp_utilities',
  'exp_food',
  'exp_transport',
  'exp_health',
  'exp_education',
  'exp_care',
  'exp_subscriptions',
  'exp_leisure',
  'exp_other',
  'exp_annual',
  'exp_essential',
  'exp_personal',
  'exp_personal_essential',
  'exp_contribution',
];
const debtRefs = [
  'debt_types',
  'debt_payment',
  'debt_payer',
  'debt_share',
  'debt_pays',
];
export const flowRefs = [...incomeRefs, ...spendingRefs, ...debtRefs];
export { debtRefs, incomeRefs };

const whose = (scope: Scope) =>
  scope.perspective === 'individual' ? 'tus cifras' : 'cifras del hogar';

const figures = (scope: Scope) => [
  ...(scope.income
    ? [{ label: 'Ingresos netos al mes', value: euros(scope.income) }]
    : []),
  ...(scope.view.expenses.status === 'complete'
    ? [{ label: 'Gastos al mes', value: euros(scope.view.expenses.value) }]
    : []),
  ...(scope.debt
    ? [{ label: 'Cuotas de deudas al mes', value: euros(scope.debt) }]
    : []),
  ...(scope.flow ? [{ label: 'Margen al mes', value: euros(scope.flow) }] : []),
];

const doubled =
  'Hay una tarjeta que se paga entera: si sus compras ya están en los gastos, se cuentan dos veces y el descuadre podría no existir.';

const habitRefs = ['impulse', 'unneeded', 'budget'];

function habits(base: Base): string[] {
  const often = (id: string) =>
    ['often', 'always'].includes(base.known(id) as string);
  const notes: string[] = [];
  if (often('impulse'))
    notes.push('Indicas compras no planificadas frecuentes.');
  if (often('unneeded')) {
    notes.push('Indicas compras que luego no se usan o no se necesitan.');
  }
  if (base.known('budget') === 'no') notes.push('No sigues un presupuesto.');
  return notes;
}

function circumstances(base: Base, scope: Scope): string[] {
  const { facts } = base.questionnaire;
  const notes: string[] = [];
  if (facts.dependants.length) {
    notes.push(`Personas dependientes: ${facts.dependants.length}.`);
  }
  if (
    facts.adults.some(
      (a) => facts.known('income_regularity', a.key) === 'irregular',
    )
  ) {
    notes.push(
      'Los ingresos cambian: se usa el peor y el mejor de tres meses.',
    );
  }
  const cover = facts.known('deficit_cover');
  if (Array.isArray(cover) && scope.flow && scope.flow.max < 0) {
    const how: Record<string, string> = {
      savings: 'con ahorros',
      credit: 'con crédito',
      family: 'con ayuda de otras personas',
      unpaid: 'dejando pagos pendientes',
    };
    const list = (cover as string[]).flatMap((c) => how[c] ?? []);
    if (list.length) {
      notes.push(`La diferencia se cubre ${list.join(' y ')}.`);
    }
  }
  return notes;
}

/** Commitments against resources, and whether anything is left to save. */
export function budget(base: Base): void {
  const household = base.scopes.find((s) => s.perspective === 'household');
  for (const scope of base.scopes) {
    const { perspective, income, committed, floor, flow, cardFull } = scope;
    const common = {
      category: 'budget' as const,
      perspective,
      figures: true,
      calculations: [`${perspective}.cashFlow`],
      context: circumstances(base, scope),
    };
    if (!flow || !income) {
      base.emit({
        ...common,
        rule: 'budget.insufficient',
        status: 'insufficient',
        refs: flowRefs,
        title: 'No sabemos si el dinero alcanza cada mes',
        what: `Faltan datos para comparar ingresos, gastos y cuotas (${whose(scope)}).`,
        why: 'Sin esa comparación no se puede saber si hay descuadre.',
        missing: base.gaps(scope.view.income, scope.view.cashFlow),
        changes: ['Con los datos que faltan se podrá calcular el margen.'],
      });
      // What is already known may not be covered: that much can be said.
      if (income && floor && income.max < floor.min) {
        base.emit({
          ...common,
          rule: 'budget.essentials_uncovered',
          status: 'problem',
          severity: 'critical',
          refs: [...flowRefs, 'deficit_cover'],
          calculations: [`${perspective}.income`],
          context: [...common.context, PARTIAL_ESSENTIAL],
          title: 'Los ingresos no cubren los gastos esenciales y las cuotas',
          what: `Solo con lo que se conoce, cada mes faltan al menos ${money(floor.min - income.max)} para los gastos esenciales y las cuotas.`,
          why: 'Pueden quedar sin pagar gastos básicos o pagos comprometidos.',
          evidence: [
            ...figures(scope),
            {
              label: 'Gastos esenciales y cuotas conocidos',
              value: euros(floor),
            },
          ],
          changes: ['Ingresos que no se hayan indicado.'],
        });
      }
      continue;
    }

    // Here the card is counted, and the doubt shows as low confidence.
    const needs = floor && {
      min: floor.min + cardFull,
      max: floor.max + cardFull,
    };
    const uncovered = needs !== null && income.max < needs.min;
    if (uncovered || flow.max < 0) {
      // Does the gap depend on instalments that may be counted twice?
      const fragile =
        cardFull > 0 &&
        (uncovered ? income.max >= floor!.min : flow.max + cardFull >= 0);
      const shared = {
        ...common,
        status: 'problem' as const,
        ...(fragile && {
          confidence: 'low' as const,
          missing: [
            'Si la cuota de la tarjeta repite compras ya contadas en los gastos.',
          ],
        }),
        context: [
          ...common.context,
          ...(fragile ? [doubled] : []),
          ...(uncovered && !committed ? [PARTIAL_ESSENTIAL] : []),
        ],
      };
      if (uncovered) {
        base.emit({
          ...shared,
          rule: 'budget.essentials_uncovered',
          severity: 'critical',
          refs: [...flowRefs, 'deficit_cover'],
          calculations: [
            `${perspective}.income`,
            `${perspective}.essentialExpenses`,
            `${perspective}.debtService`,
          ],
          title: 'Los ingresos no cubren los gastos esenciales y las cuotas',
          what: `Cada mes faltan al menos ${money(needs!.min - income.max)} para pagar lo que has marcado como esencial y las cuotas.`,
          why: 'Pueden quedar sin pagar gastos básicos o pagos comprometidos.',
          evidence: [
            ...figures(scope),
            { label: 'Gastos esenciales y cuotas', value: euros(needs!) },
          ],
          changes: [
            'Ingresos que no se hayan indicado.',
            'Algún gasto marcado como esencial que no lo sea.',
          ],
        });
      } else if (
        // The household view explains this case better.
        !(
          perspective === 'individual' &&
          household?.flow &&
          household.flow.min >= 0
        )
      ) {
        base.emit({
          ...shared,
          rule: 'budget.deficit',
          severity: 'high',
          refs: [...flowRefs, 'deficit_cover'],
          title: 'Los gastos superan a los ingresos',
          what: `Cada mes faltan al menos ${money(-flow.max)} (${whose(scope)}).`,
          why: 'La diferencia tiene que salir de ahorros, crédito, ayuda o pagos pendientes.',
          evidence: figures(scope),
          changes: [
            'Ingresos que no se hayan indicado.',
            'Gastos puntuales contados como si fueran de todos los meses.',
          ],
        });
      }
    } else if (flow.min < 0) {
      base.emit({
        ...common,
        rule: 'budget.possible_deficit',
        status: 'warning',
        severity: 'high',
        confidence: 'medium',
        refs: flowRefs,
        title: 'Algunos meses podría faltar dinero',
        what: `Según los importes que has dado, el margen va de ${money(flow.min)} a ${money(flow.max)}.`,
        why: 'En el peor caso los gastos y cuotas superan a los ingresos.',
        evidence: figures(scope),
        changes: ['Cifras exactas en lugar de intervalos.'],
      });
    } else {
      const split =
        perspective === 'individual' &&
        base.questionnaire.facts.adults.length > 1;
      const id = split ? 'saving_own' : 'saving_monthly';
      const own = perspective === 'individual';
      if (base.amount(id)?.max === 0) {
        base.emit({
          ...common,
          rule: 'budget.no_saving',
          status: 'warning',
          severity: 'moderate',
          // Habits are personal: the household view neither reads nor asks them.
          refs: [...flowRefs, id, ...(own ? habitRefs : [])],
          ask: own ? habitRefs : [],
          title: 'No hay capacidad de ahorro al final del mes',
          what: `En un mes normal no queda ahorro, y las cifras dejan un margen de ${euros(flow)}.`,
          why: 'Sin ahorro, cualquier imprevisto se paga con deuda o ayuda.',
          evidence: [
            ...figures(scope),
            { label: 'Ahorro declarado', value: money(0) },
          ],
          ...(own && { personal: habits(base) }),
          missing: ['En qué se va el margen: puede haber gastos sin contar.'],
          changes: ['Gastos que no se hayan indicado.'],
        });
      }
    }
  }
}
