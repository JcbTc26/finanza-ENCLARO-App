import { t } from '../i18n';
import { sharedExpenses } from '../questionnaire/totals';
import type { Instance } from '../questionnaire/types';
import {
  add,
  euros,
  money,
  PARTIAL_ESSENTIAL,
  percent,
  short,
  CARD_EXCLUDED,
  type Base,
} from './base';
import { debtRefs, incomeRefs, spendingRefs } from './budget';

const whoIs = (adult: Instance) =>
  adult.self
    ? t('detection.people.tus_ingresos')
    : t('detection.people.los_de', adult.label);

/** Irregular, falling or insecure income. */
export function income(base: Base): void {
  const { facts } = base.questionnaire;
  const scope = base.main;
  const { perspective, floor, committed, cash } = scope;
  const earners =
    perspective === 'individual' ? facts.adults.slice(0, 1) : facts.adults;
  const total = scope.income;
  const refs = [
    ...incomeRefs,
    'season_low',
    'season_income',
    'cash',
    ...spendingRefs,
  ];

  const irregular = earners.filter(
    (a) => base.known('income_regularity', a.key) === 'irregular',
  );
  const seasonal = earners.filter(
    (a) => base.known('season_low', a.key) === 'yes',
  );
  const noSeason = seasonal.filter((a) => !base.amount('season_income', a.key));
  if (noSeason.length) {
    base.emit({
      rule: 'income.season_unknown',
      category: 'income',
      perspective,
      status: 'insufficient',
      refs,
      title: t('detection.people.no_sabemos_cuanto_se_ingresa'),
      what: t('detection.people.indicas_que_hay_epocas_con'),
      why: t('detection.people.los_tres_ultimos_meses_pueden'),
      missing: [t('detection.people.cuanto_se_ingresa_al_mes')],
      changes: [t('detection.people.con_esa_cifra_se_podra')],
    });
  }

  if (total && floor && (irregular.length || seasonal.length)) {
    // Worst month seen, with each seasonal low in place of that person's own.
    let worst = total.min;
    for (const adult of seasonal) {
      const low = base.amount('season_income', adult.key);
      const usual = base.monthlyIncome(adult);
      if (low && usual) worst -= Math.max(0, usual.min - low.min);
    }
    const { expenses, debtService } = scope.view;
    const out =
      expenses.status === 'complete' && debtService.status === 'complete'
        ? add(expenses.value, debtService.value)
        : null;
    // Essentials may be covered while the rest is not. Only said when a normal
    // month does cover everything: otherwise the deficit is already raised.
    if (out && worst >= floor.min && worst < out.min && total.min >= out.max) {
      const missing = { min: out.min - worst, max: out.max - worst };
      base.emit({
        rule: 'income.low_period',
        category: 'income',
        perspective,
        status: 'warning',
        severity: 'high',
        confidence: 'medium',
        figures: true,
        refs,
        calculations: [`${perspective}.income`],
        title: t('season.title'),
        what: t('season.what', money(worst), euros(out), euros(missing)),
        why: t('season.why'),
        evidence: [
          { label: t('season.income_low'), value: money(worst) },
          { label: t('season.income_normal'), value: euros(total) },
          { label: t('season.outgoings'), value: euros(out) },
          { label: t('season.gap'), value: euros(missing) },
          ...(cash
            ? [
                {
                  label: t('detection.people.dinero_disponible'),
                  value: euros(cash),
                },
              ]
            : []),
        ],
        context: [t('detection.people.la_media_de_tres_meses')],
        missing: seasonal.length
          ? [t('detection.people.cuantos_meses_dura_la_temporada')]
          : [t('detection.people.si_hay_epocas_del_ano')],
        changes: [t('detection.people.que_los_meses_bajos_sean')],
      });
    }
    if (worst < floor.min && total.max >= floor.min) {
      const gap = floor.min - worst;
      const bridged = cash === null || cash.min >= gap;
      base.emit({
        rule: 'income.low_period',
        category: 'income',
        perspective,
        status: bridged ? 'warning' : 'problem',
        severity: 'high',
        confidence: 'medium',
        figures: true,
        refs,
        calculations: [`${perspective}.income`],
        title: t('detection.people.en_los_meses_bajos_los'),
        what: t(
          'detection.people.en_un_mes_bajo_entran',
          money(worst),
          money(floor.min),
        ),
        why: t('detection.people.hace_falta_dinero_guardado_para'),
        evidence: [
          {
            label: t('detection.people.ingreso_en_un_mes_bajo'),
            value: money(worst),
          },
          {
            label: t('detection.people.ingreso_en_los_meses_vistos'),
            value: euros(total),
          },
          {
            label: t('detection.people.gastos_esenciales_y_cuotas_al'),
            value: euros(floor),
          },
          ...(cash
            ? [
                {
                  label: t('detection.people.dinero_disponible'),
                  value: euros(cash),
                },
              ]
            : []),
        ],
        context: [
          t('detection.people.la_media_de_tres_meses'),
          ...(committed ? [] : [PARTIAL_ESSENTIAL()]),
          ...(scope.cardExcluded ? [CARD_EXCLUDED()] : []),
        ],
        missing: seasonal.length
          ? [t('detection.people.cuantos_meses_dura_la_temporada')]
          : [t('detection.people.si_hay_epocas_del_ano')],
        changes: [t('detection.people.que_los_meses_bajos_sean')],
      });
    }
  }

  for (const adult of earners) {
    const key = adult.key;
    if (base.known('income_change', key) === 'down') {
      const next = base.amount('income_expected', key);
      const usual = base.monthlyIncome(adult);
      const after =
        next && total && usual ? total.max - usual.max + next.max : null;
      const short = after !== null && floor !== null && after < floor.min;
      base.emit({
        rule: 'income.expected_drop',
        category: 'income',
        perspective,
        member: key,
        status: short ? 'warning' : 'context',
        severity: 'high',
        confidence: 'medium',
        refs: [...refs, 'income_change', 'income_expected'],
        ask: ['income_expected'],
        title: t('detection.people.se_espera_que_bajen_los'),
        what: short
          ? t('detection.people.tras_el_cambio_entrarian_como', money(after!))
          : t('detection.people.indicas_que_van_a_bajar', whoIs(adult)),
        why: t('detection.people.lo_que_hoy_alcanza_puede'),
        missing: next
          ? []
          : [t('detection.people.cuanto_se_espera_ingresar_despues')],
        changes: [t('detection.people.que_el_cambio_no_llegue')],
      });
    }
    if (base.known('income_stability', key) === 'unstable') {
      base.emit({
        rule: 'income.insecure',
        category: 'income',
        perspective,
        member: key,
        status: 'context',
        confidence: 'medium',
        refs: ['income_stability', 'employment'],
        title: t('detection.people.ingresos_poco_estables'),
        what: t('detection.people.indicas_que_son_poco_estables', whoIs(adult)),
        why: t('detection.people.conviene_tenerlo_en_cuenta_al'),
        changes: [t('detection.people.un_contrato_o_una_fuente')],
      });
    }
  }
  if (base.known('one_payer') === 'yes') {
    base.emit({
      rule: 'income.single_payer',
      category: 'income',
      perspective,
      status: 'context',
      refs: ['one_payer', 'income_sources'],
      title: t('detection.people.todo_el_ingreso_depende_de'),
      what: t('detection.people.indicas_que_todo_el_ingreso'),
      why: t('detection.people.si_se_corta_no_hay'),
      changes: [t('detection.people.otra_fuente_de_ingresos')],
    });
  }
}

/**
 * Differences between members. A shared view must not expose one person's
 * own answers.
 */
export function household(base: Base): void {
  const { facts } = base.questionnaire;
  const { mode, adults } = facts;
  if (mode === 'personal' || adults.length < 2) return;
  const home = base.main;
  const incomes = adults.map((adult) => ({
    adult,
    income: base.monthlyIncome(adult),
  }));

  // What is left if the largest income stops.
  if (home.floor && incomes.every((i) => i.income)) {
    const top = incomes.reduce((a, b) =>
      b.income!.min > a.income!.min ? b : a,
    );
    const rest = home.income ? home.income.max - top.income!.max : null;
    if (rest !== null && top.income!.min > 0 && rest < home.floor.min) {
      base.emit({
        rule: 'household.single_income_dependency',
        category: 'household',
        perspective: 'household',
        status: 'warning',
        severity: 'high',
        figures: true,
        refs: [...incomeRefs, ...spendingRefs, ...debtRefs, 'earner_backup'],
        ask: ['earner_backup'],
        calculations: ['household.incomeConcentration'],
        title: t('detection.people.el_hogar_depende_sobre_todo'),
        what: t(
          'detection.people.sin_quedarian_al_mes_menos',
          top.adult.self
            ? t('detection.people.tu_ingreso')
            : t('detection.people.el_de', top.adult.label),
          money(rest),
          euros(home.floor),
        ),
        why: t('detection.people.una_baja_un_despido_o'),
        evidence: [
          {
            label: t('detection.people.ingreso_principal'),
            value: euros(top.income!),
          },
          {
            label: t('detection.people.resto_de_ingresos'),
            value: money(rest),
          },
          {
            label: t('detection.people.gastos_esenciales_y_cuotas_al'),
            value: euros(home.floor),
          },
        ],
        context: [
          ...(home.committed ? [] : [PARTIAL_ESSENTIAL()]),
          ...(home.cardExcluded ? [CARD_EXCLUDED()] : []),
          ...(facts.dependants.length
            ? [
                t(
                  'detection.people.personas_dependientes',
                  facts.dependants.length,
                ),
              ]
            : []),
          ...(base.known('earner_backup') === 'yes'
            ? [t('detection.people.indicas_que_otra_persona_podria')]
            : []),
        ],
        missing: [t('detection.people.prestaciones_o_seguros_que_entrarian')],
        changes: [t('detection.people.ahorro_o_ingresos_que_cubran')],
      });
    }
  }

  const individual = base.scopes.find((s) => s.perspective === 'individual');
  if (individual && short(individual) && home.flow && home.flow.min >= 0) {
    base.emit({
      rule: 'household.individual_vulnerability',
      category: 'household',
      perspective: 'individual',
      status: 'problem',
      severity: 'high',
      figures: true,
      refs: [...incomeRefs, ...spendingRefs, ...debtRefs],
      calculations: ['individual.cashFlow', 'household.cashFlow'],
      title: t('detection.people.el_hogar_cubre_sus_gastos'),
      what: t(
        'detection.people.en_conjunto_quedan_al_mes',
        euros(home.flow),
        money(-individual.flow!.max),
      ),
      why: t('detection.people.dependes_de_lo_que_aporten'),
      evidence: [
        {
          label: t('detection.people.tus_ingresos_al_mes'),
          value: euros(individual.income!),
        },
        {
          label: t('detection.people.tu_margen_al_mes'),
          value: euros(individual.flow!),
        },
        {
          label: t('detection.people.margen_del_hogar'),
          value: euros(home.flow),
        },
      ],
      missing: [t('detection.people.si_otras_personas_te_pasan')],
      changes: [t('detection.people.que_haya_traspasos_entre_vosotros')],
    });
  }

  // Each person against their own spending and the instalments they pay.
  for (const { adult, income } of incomes) {
    // The respondent in combined mode is covered by their own margin.
    if (mode === 'combined' && adult.self) continue;
    const own = base.amount('exp_personal', adult.key);
    if (!income || !own) continue;
    const paid = facts.debts.flatMap((d) => {
      const payer = base.known('debt_payer', d.key);
      const range =
        payer === adult.key
          ? base.amount('debt_payment', d.key)
          : payer === 'shared_home' || payer === 'shared_outside'
            ? base.amount('debt_pays', `${d.key}.${adult.key}`)
            : null;
      return range ?? [];
    });
    const needs = add(own, ...paid);
    if (income.max >= needs.min) continue;
    base.emit({
      rule: 'household.member_shortfall',
      category: 'household',
      perspective: 'household',
      member: adult.key,
      status: 'warning',
      severity: 'moderate',
      figures: true,
      refs: [...incomeRefs, 'exp_personal', ...debtRefs],
      title: t('detection.people.los_ingresos_de_no_cubren', adult.label),
      what: t(
        'detection.people.ingresa_y_entre_gastos_propios',
        euros(income),
        euros(needs),
      ),
      why: t('detection.people.depende_de_otras_personas_del'),
      evidence: [
        {
          label: t('detection.people.ingresos_netos_al_mes'),
          value: euros(income),
        },
        {
          label: t('detection.people.gastos_propios_y_cuotas'),
          value: euros(needs),
        },
      ],
      missing: [t('detection.people.cuanto_aporta_a_los_gastos')],
      changes: [t('detection.people.que_reciba_dinero_que_no')],
    });
  }

  // Only the respondent's contribution is known, so only that is compared.
  const contribution = base.amount('exp_contribution');
  const common = sharedExpenses(facts).monthly();
  const mine = incomes[0]!.income;
  if (
    mode === 'combined' &&
    contribution &&
    common.missing.length === 0 &&
    common.max > 0 &&
    mine &&
    home.income &&
    home.income.min > 0
  ) {
    const paying = contribution.min / common.max;
    const others = Math.max(0, home.income.min - mine.min);
    const earning = mine.max / (mine.max + others);
    if (paying > earning) {
      base.emit({
        rule: 'household.unequal_contribution',
        category: 'household',
        perspective: 'individual',
        status: 'context',
        figures: true,
        refs: ['exp_contribution', ...incomeRefs, ...spendingRefs],
        title: t('detection.people.aportas_a_lo_comun_mas'),
        what: t(
          'detection.people.cubres_al_menos_el_de',
          percent(paying),
          percent(earning),
        ),
        why: t('detection.people.no_es_un_problema_por'),
        evidence: [
          {
            label: t('detection.people.tu_aportacion'),
            value: euros(contribution),
          },
          {
            label: t('detection.people.gastos_comunes'),
            value: money(common.max),
          },
          { label: t('detection.people.tus_ingresos_2'), value: euros(mine) },
          {
            label: t('detection.people.ingresos_del_hogar'),
            value: euros(home.income),
          },
        ],
        missing: [t('detection.people.cuanto_aporta_cada_persona_y')],
        changes: [t('detection.people.otros_pagos_que_asuma_la')],
      });
    }
  }
}
