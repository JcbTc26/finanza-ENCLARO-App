import { t } from '../i18n';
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
  scope.perspective === 'individual'
    ? t('detection.budget.tus_cifras')
    : t('detection.budget.cifras_del_hogar');

const figures = (scope: Scope) => [
  ...(scope.income
    ? [
        {
          label: t('detection.budget.ingresos_netos_al_mes'),
          value: euros(scope.income),
        },
      ]
    : []),
  ...(scope.view.expenses.status === 'complete'
    ? [
        {
          label: t('detection.budget.gastos_al_mes'),
          value: euros(scope.view.expenses.value),
        },
      ]
    : []),
  ...(scope.debt
    ? [
        {
          label: t('detection.budget.cuotas_de_deudas_al_mes'),
          value: euros(scope.debt),
        },
      ]
    : []),
  ...(scope.flow
    ? [{ label: t('detection.budget.margen_al_mes'), value: euros(scope.flow) }]
    : []),
];

const habitRefs = ['impulse', 'unneeded', 'budget'];

function habits(base: Base): string[] {
  const often = (id: string) =>
    ['often', 'always'].includes(base.known(id) as string);
  const notes: string[] = [];
  if (often('impulse'))
    notes.push(
      t('detection.budget.indicas_compras_no_planificadas_frecuentes'),
    );
  if (often('unneeded')) {
    notes.push(t('detection.budget.indicas_compras_que_luego_no'));
  }
  if (base.known('budget') === 'no')
    notes.push(t('detection.budget.no_sigues_un_presupuesto'));
  return notes;
}

function circumstances(base: Base, scope: Scope): string[] {
  const { facts } = base.questionnaire;
  const notes: string[] = [];
  if (facts.dependants.length) {
    notes.push(
      t('detection.budget.personas_dependientes', facts.dependants.length),
    );
  }
  if (
    facts.adults.some(
      (a) => facts.known('income_regularity', a.key) === 'irregular',
    )
  ) {
    notes.push(t('detection.budget.los_ingresos_cambian_se_usa'));
  }
  const cover = facts.known('deficit_cover');
  if (Array.isArray(cover) && scope.flow && scope.flow.max < 0) {
    const how: Record<string, string> = {
      savings: t('detection.budget.con_ahorros'),
      credit: t('detection.budget.con_credito'),
      family: t('detection.budget.con_ayuda_de_otras_personas'),
      unpaid: t('detection.budget.dejando_pagos_pendientes'),
    };
    const list = (cover as string[]).flatMap((c) => how[c] ?? []);
    if (list.length) {
      notes.push(
        t(
          'detection.budget.la_diferencia_se_cubre',
          list.join(t('detection.budget.y')),
        ),
      );
    }
  }
  return notes;
}

/** Commitments against resources, and whether anything is left to save. */
export function budget(base: Base): void {
  const household = base.scopes.find((s) => s.perspective === 'household');
  for (const scope of base.scopes) {
    const { perspective, income, committed, floor, flow } = scope;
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
        title: t('detection.budget.no_sabemos_si_el_dinero'),
        what: t(
          'detection.budget.faltan_datos_para_comparar_ingresos',
          whose(scope),
        ),
        why: t('detection.budget.sin_esa_comparacion_no_se'),
        missing: base.gaps(scope.view.income, scope.view.cashFlow),
        changes: [t('detection.budget.con_los_datos_que_faltan')],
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
          context: [...common.context, PARTIAL_ESSENTIAL()],
          title: t('detection.budget.los_ingresos_no_cubren_los'),
          what: t(
            'detection.budget.solo_con_lo_que_se',
            money(floor.min - income.max),
          ),
          why: t('detection.budget.pueden_quedar_sin_pagar_gastos'),
          evidence: [
            ...figures(scope),
            {
              label: t('detection.budget.gastos_esenciales_y_cuotas_conocidos'),
              value: euros(floor),
            },
          ],
          changes: [t('detection.budget.ingresos_que_no_se_hayan')],
        });
      }
      continue;
    }

    const needs = floor;
    const uncovered = needs !== null && income.max < needs.min;
    if (uncovered || flow.max < 0) {
      const shared = {
        ...common,
        status: 'problem' as const,
        context: [
          ...common.context,
          ...(uncovered && !committed ? [PARTIAL_ESSENTIAL()] : []),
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
          title: t('detection.budget.los_ingresos_no_cubren_los'),
          what: t(
            'detection.budget.cada_mes_faltan_al_menos',
            money(needs!.min - income.max),
          ),
          why: t('detection.budget.pueden_quedar_sin_pagar_gastos'),
          evidence: [
            ...figures(scope),
            {
              label: t('detection.budget.gastos_esenciales_y_cuotas'),
              value: euros(needs!),
            },
          ],
          changes: [
            t('detection.budget.ingresos_que_no_se_hayan'),
            t('detection.budget.algun_gasto_marcado_como_esencial'),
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
          title: t('detection.budget.los_gastos_superan_a_los'),
          what: t(
            'detection.budget.cada_mes_faltan_al_menos_2',
            money(-flow.max),
            whose(scope),
          ),
          why: t('detection.budget.la_diferencia_tiene_que_salir'),
          evidence: figures(scope),
          changes: [
            t('detection.budget.ingresos_que_no_se_hayan'),
            t('detection.budget.gastos_puntuales_contados_como_si'),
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
        title: t('detection.budget.algunos_meses_podria_faltar_dinero'),
        what: t(
          'detection.budget.segun_los_importes_que_has',
          money(flow.min),
          money(flow.max),
        ),
        why: t('detection.budget.en_el_peor_caso_los'),
        evidence: figures(scope),
        changes: [t('detection.budget.cifras_exactas_en_lugar_de')],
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
          title: t('detection.budget.no_hay_capacidad_de_ahorro'),
          what: t('detection.budget.en_un_mes_normal_no', euros(flow)),
          why: t('detection.budget.sin_ahorro_cualquier_imprevisto_se'),
          evidence: [
            ...figures(scope),
            { label: t('detection.budget.ahorro_declarado'), value: money(0) },
          ],
          ...(own && { personal: habits(base) }),
          missing: [t('detection.budget.en_que_se_va_el')],
          changes: [t('detection.budget.gastos_que_no_se_hayan')],
        });
      }
    }
  }
}
