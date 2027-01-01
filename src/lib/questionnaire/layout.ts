import { localised, msg, t } from '../i18n';
import { groupHelp, groupTitles } from './catalog';
import type { AssessmentMode } from '../assessment';
import type { Context, GroupId, Question } from './types';

/*
 * Which questions share a screen. Presentation only: it changes no question,
 * condition, answer or figure. Neighbours with the same group, person and stage
 * are shown together.
 */
const layout: [GroupId, string[]][] = [
  ['home', ['adults', 'living', 'dependants']],
  ['family', ['dependant_duties', 'organisation', 'shared_duties']],
  ['work', ['employment', 'income_has']],
  ['pay', ['income_regularity', 'income_net']],
  ['incomeDetail', ['income_sources', 'income_year']],
  ['incomeChange', ['income_change_when', 'income_expected']],
  ['outlook', ['income_stability', 'income_change']],
  ['annual', ['exp_annual']],
  ['personal', ['exp_personal', 'exp_personal_essential']],
  // Late payments stay apart: a shared debt puts its split in between.
  ['debt', ['debt_payer']],
  ['debtTerms', ['debt_rate', 'card_payment']],
  ['debtOwner', ['debt_owner', 'debt_liable']],
  [
    'share',
    [
      'debt_part_basis',
      'debt_part_pct',
      'debt_part_amount',
      'debt_pays',
      'asset_part_basis',
      'asset_part_pct',
      'asset_part_amount',
    ],
  ],
  [
    'others',
    [
      'other_liabilities',
      'other_liabilities_own',
      'other_overdue',
      'other_overdue_amount',
      'credit_essentials',
    ],
  ],
  ['credit', ['credit_amount', 'credit_cause']],
  ['cash', ['cash', 'cash_own', 'cash_joint']],
  ['saving', ['saving_monthly', 'saving_own']],
  ['restricted', ['restricted', 'restricted_amount', 'restricted_own']],
  ['cushion', ['reserve', 'unexpected_cover']],
  ['asset', ['asset_value', 'asset_owner']],
  // Choice questions are tall: two to a screen.
  ['habits', ['impulse', 'unneeded']],
  ['habits2', ['overspend', 'avoidance']],
  ['habits3', ['hidden', 'budget']],
  ['resilience', ['loss_months', 'drop30']],
  ['support', ['support', 'surprises']],
  ['backup', ['one_payer', 'earner_backup']],
  // Tenure goes alone: it decides which of the other two apply.
  ['housingCost', ['home_annual', 'home_alternative']],
  ['vehicle', ['vehicle_need', 'vehicle_loan']],
  ['vehicleCost', ['vehicle_running', 'vehicle_fixed']],
  ['small', ['small_count', 'small_each', 'small_value']],
  ['subscriptions', ['subs_issues', 'subs_waste', 'subs_cancel']],
  ['season', ['season_low', 'season_income']],
  [
    'spendOut',
    ['out_amount', 'out_times', 'delivery_amount', 'delivery_times'],
  ],
  ['spendBuy', ['shopping_amount', 'tech_amount', 'holiday_amount']],
  ['spendKeep', ['spend_committed', 'spend_valued']],
];
const byId = new Map(
  layout.flatMap(([group, ids]) => ids.map((id) => [id, group] as const)),
);

export function groupOf(
  question: Question,
  mode: AssessmentMode,
): GroupId | undefined {
  // In a household it only applies to a single adult, so it must not sit next
  // to the question that decides that: it would vanish while being read.
  if (question.id === 'living' && mode !== 'personal') return undefined;
  if (question.id.startsWith('asset_count_')) return 'assetCounts';
  return byId.get(question.id) ?? question.group;
}

type Title = (c: Context) => string;
const home = (c: Context) => c.mode !== 'personal';
const about = (self: string, other: string) => (c: Context) =>
  c.instance.self
    ? String(self)
    : String(other).replace('{x}', c.instance.label);
const item = (c: Context) => c.instance.label.toLowerCase();

const titles: Record<GroupId, Title> = localised({
  ...(groupTitles as Record<GroupId, Title>),
  debt: (c) => t('questionnaire.layout.sobre_esta_deuda', item(c)),
  home: () => t('questionnaire.layout.convivencia'),
  family: () => t('questionnaire.layout.organizacion_del_dinero_en_casa'),
  work: about(
    msg('questionnaire.layout.tu_trabajo_y_tus_ingresos'),
    msg('questionnaire.layout.trabajo_e_ingresos_de_x'),
  ),
  incomeDetail: about(
    msg('questionnaire.layout.mas_informacion_sobre_tus_ingresos'),
    msg('questionnaire.layout.mas_informacion_sobre_los_ingresos'),
  ),
  pay: about(
    msg('questionnaire.layout.tus_ingresos_netos'),
    msg('questionnaire.layout.ingresos_netos_de_x'),
  ),
  incomeChange: about(
    msg('questionnaire.layout.el_cambio_que_esperas'),
    msg('questionnaire.layout.el_cambio_en_los_ingresos'),
  ),
  annual: () => t('questionnaire.layout.gastos_no_mensuales'),
  outlook: about(
    msg('questionnaire.layout.estabilidad_de_tus_ingresos'),
    msg('questionnaire.layout.los_ingresos_de_x_mas'),
  ),
  personal: about(
    msg('questionnaire.layout.tus_gastos_personales'),
    msg('questionnaire.layout.gastos_personales_de_x'),
  ),
  debtTerms: (c) => t('questionnaire.layout.condiciones_de', item(c)),
  debtOwner: (c) => t('questionnaire.layout.de_quien_es', item(c)),
  share: (c) => {
    const [thing = '', who = ''] = c.instance.label.split(' · ');
    return c.instance.self
      ? t('questionnaire.layout.tu_parte_de', thing.toLowerCase())
      : t('questionnaire.layout.la_parte_de_en', who, thing.toLowerCase());
  },
  others: () => t('questionnaire.layout.otras_deudas_y_pagos'),
  credit: () => t('questionnaire.layout.cuando_hace_falta_credito'),
  cash: (c) =>
    home(c)
      ? t('questionnaire.layout.dinero_disponible_en_casa')
      : t('questionnaire.layout.tu_dinero'),
  saving: () => t('questionnaire.layout.capacidad_de_ahorro'),
  restricted: () => t('questionnaire.layout.dinero_que_no_se_puede'),
  cushion: () => t('questionnaire.layout.para_imprevistos'),
  assetCounts: () => t('questionnaire.layout.cuantos_hay_de_cada_tipo'),
  asset: (c) => t('questionnaire.layout.sobre', item(c)),
  habits: () => t('questionnaire.layout.habitos_de_compra'),
  habits2: () => t('questionnaire.layout.gastos_y_cuentas'),
  habits3: () => t('questionnaire.layout.como_te_organizas'),
  resilience: () => t('questionnaire.layout.ante_una_bajada_de_ingresos'),
  support: () => t('questionnaire.layout.imprevistos_y_apoyos'),
  backup: () => t('questionnaire.layout.si_falta_un_ingreso'),
  housingCost: () => t('questionnaire.layout.tu_vivienda'),
  vehicle: () => t('questionnaire.layout.el_vehiculo'),
  vehicleCost: () => t('questionnaire.layout.lo_que_cuesta_el_vehiculo'),
  small: () => t('questionnaire.layout.compras_pequenas'),
  subscriptions: () => t('questionnaire.layout.suscripciones'),
  spendOut: () => t('questionnaire.layout.salidas_y_comida_a_domicilio'),
  spendBuy: () => t('questionnaire.layout.compras_y_vacaciones'),
  spendKeep: () => t('questionnaire.layout.compromisos_y_preferencias'),
  season: about(
    msg('questionnaire.layout.temporadas_con_menos_ingresos'),
    msg('questionnaire.layout.meses_de_menores_ingresos_de'),
  ),
});
export const titleOf = (group: GroupId, context: Context) =>
  titles[group](context);
export const helpOf = (group: GroupId, context: Context) =>
  groupHelp[group]?.(context);
