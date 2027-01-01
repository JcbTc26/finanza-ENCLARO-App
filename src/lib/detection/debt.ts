import { intlTag } from '../i18n/locale';
import { localised, msg, t } from '../i18n';
import type { Instance } from '../questionnaire/types';
import {
  euros,
  money,
  PARTIAL_ESSENTIAL,
  percent,
  short,
  CARD_EXCLUDED,
  value,
  type Base,
} from './base';
import { debtRefs, flowRefs, incomeRefs } from './budget';
import { screening } from './sources';

const credit: Record<string, string> = localised({
  sometimes: msg('detection.debt.alguna_vez'),
  often: msg('detection.debt.varias_veces_al_ano'),
  monthly: msg('detection.debt.casi_todos_los_meses'),
});
const causes: Record<string, string> = localised({
  income: msg('detection.debt.los_ingresos_no_alcanzan'),
  irregular: msg('detection.debt.los_ingresos_cambian'),
  unexpected: msg('detection.debt.hay_gastos_imprevistos'),
  timing: msg('detection.debt.las_fechas_de_cobro_y'),
  spending: msg('detection.debt.se_gasta_mas_de_lo'),
});

/**
 * Arrears, revolving credit, cash advances, credit for essentials and burden.
 */
export function debt(base: Base): void {
  const { facts } = base.questionnaire;
  const main = base.main.perspective;
  const own = base.scopes[0]!.perspective;
  const name = (d: Instance) => d.label;
  const balance = (d: Instance) => {
    const b = base.amount('debt_balance', d.key);
    const rate = base.known('debt_rate', d.key);
    return {
      label: d.label,
      value: [
        b
          ? t('detection.debt.quedan', euros(b))
          : t('detection.debt.saldo_sin_conocer'),
        typeof rate === 'string'
          ? t('detection.debt.tae', rate)
          : t('detection.debt.tae_sin_indicar'),
      ].join(', '),
    };
  };

  const late = facts.debts.filter(
    (d) => base.known('debt_arrears', d.key) === 'yes',
  );
  if (late.length) {
    base.emit({
      rule: 'debt.arrears',
      category: 'debt',
      perspective: main,
      status: 'problem',
      severity: 'critical',
      refs: ['debt_arrears', 'debt_balance', 'debt_rate'],
      title: t('detection.debt.hay_pagos_atrasados'),
      what: t(
        'detection.debt.indicas_atrasos_en',
        late.map(name).join(', ').toLowerCase(),
      ),
      why: t('detection.debt.los_atrasos_suelen_anadir_intereses'),
      evidence: late.map(balance),
      missing: [t('detection.debt.importe_atrasado_y_desde_cuando')],
      changes: [t('detection.debt.que_los_pagos_ya_esten')],
    });
  }

  // Bills past their date are a different thing from what is merely owed.
  if (base.known('other_overdue') === 'yes') {
    const overdue = base.amount('other_overdue_amount');
    base.emit({
      rule: 'debt.overdue_bills',
      category: 'debt',
      perspective: main,
      status: 'problem',
      severity: 'critical',
      refs: ['other_overdue', 'other_overdue_amount', 'other_liabilities'],
      title: t('detection.debt.hay_impuestos_o_recibos_vencidos'),
      what: overdue
        ? t('detection.debt.indicas_vencidos_y_sin_pagar', euros(overdue))
        : t('detection.debt.indicas_que_hay_pagos_vencidos'),
      why: t('detection.debt.pueden_sumar_recargos_o_provocar'),
      evidence: overdue
        ? [
            {
              label: t('detection.debt.vencido_sin_pagar'),
              value: euros(overdue),
            },
          ]
        : [],
      missing: overdue ? [] : [t('detection.debt.cuanto_esta_vencido')],
      changes: [t('detection.debt.que_ya_esten_pagados_o')],
    });
  }

  const unknownArrears = facts.debts.filter(
    (d) => !['yes', 'no'].includes(base.known('debt_arrears', d.key) as string),
  );
  if (!Array.isArray(base.known('debt_types')) || unknownArrears.length) {
    base.emit({
      rule: 'debt.insufficient',
      category: 'debt',
      perspective: main,
      status: 'insufficient',
      refs: ['debt_types', 'debt_arrears'],
      title: t('detection.debt.no_sabemos_como_estan_las'),
      what: t('detection.debt.falta_saber_que_deudas_hay'),
      why: t('detection.debt.los_atrasos_cambian_mucho_la'),
      missing: unknownArrears.length
        ? unknownArrears.map((d) =>
            t('detection.debt.atrasos_en', d.label.toLowerCase()),
          )
        : [t('detection.debt.que_deudas_hay')],
      changes: [t('detection.debt.con_ese_dato_se_podra')],
    });
  }

  const use = base.known('credit_essentials') as string;
  if (credit[use]) {
    const regular = use !== 'sometimes';
    const why = base.known('credit_cause');
    const size = base.amount('credit_amount');
    base.emit({
      rule: 'debt.credit_for_essentials',
      category: 'debt',
      perspective: own,
      status: regular ? 'problem' : 'warning',
      severity: regular ? 'high' : 'moderate',
      refs: ['credit_essentials', 'credit_amount', 'credit_cause'],
      ask: ['credit_amount', 'credit_cause'],
      title: t('detection.debt.se_usa_credito_para_pagar'),
      what: t('detection.debt.indicas_que_usas_credito_para', credit[use]),
      why: t('detection.debt.el_gasto_basico_se_paga'),
      evidence: size
        ? [
            {
              label: t('detection.debt.cantidad_en_un_mes_en'),
              value: euros(size),
            },
          ]
        : [],
      context: Array.isArray(why)
        ? [
            t(
              'detection.debt.motivo_que_indicas',
              (why as string[]).flatMap((c) => causes[c] ?? []).join(', '),
            ),
          ]
        : [],
      missing: size ? [] : [t('detection.debt.cuanto_se_cubre_con_credito')],
      changes: [t('detection.debt.que_haya_sido_algo_puntual')],
    });
  }

  const cards = facts.debts.filter((d) => d.type === 'credit_card');
  const revolving = cards.filter((d) =>
    ['partial', 'minimum'].includes(
      base.known('card_payment', d.key) as string,
    ),
  );
  if (revolving.length) {
    const minimum = revolving.some(
      (d) => base.known('card_payment', d.key) === 'minimum',
    );
    base.emit({
      rule: 'debt.revolving',
      category: 'debt',
      perspective: main,
      status: 'problem',
      severity: minimum ? 'high' : 'moderate',
      refs: ['card_payment', 'debt_balance', 'debt_payment', 'debt_rate'],
      title: minimum
        ? t('detection.debt.en_la_tarjeta_se_paga')
        : t('detection.debt.la_tarjeta_no_se_paga'),
      what: t('detection.debt.parte_del_saldo_queda_aplazado'),
      why: t('detection.debt.el_saldo_aplazado_genera_intereses'),
      evidence: revolving.map(balance),
      missing: revolving.some((d) => !base.known('debt_rate', d.key))
        ? [t('detection.debt.el_interes_tae_de_la')]
        : [],
      changes: [t('detection.debt.que_el_aplazamiento_sea_sin')],
      sources: ['bdeRevolving'],
    });
  }

  const advance = cards.filter(
    (d) => base.known('card_advance', d.key) === 'yes',
  );
  if (advance.length) {
    base.emit({
      rule: 'debt.cash_advance',
      category: 'debt',
      perspective: main,
      status: 'warning',
      severity: 'high',
      refs: ['card_advance'],
      title: t('detection.debt.se_saca_efectivo_a_credito'),
      what: t('detection.debt.indicas_que_se_saca_dinero'),
      why: t('detection.debt.suele_tener_comisiones_e_intereses'),
      evidence: advance.map(balance),
      missing: [t('detection.debt.cuanto_y_con_que_frecuencia')],
      changes: [t('detection.debt.que_sea_algo_excepcional')],
    });
  }

  for (const scope of base.scopes) {
    const income = scope.income;
    if (!scope.debt || !income || income.min <= 0) continue;
    const paid = scope.debt.min;
    if (paid <= screening.debtBurden * income.max) continue;
    base.emit({
      rule: 'debt.high_burden',
      category: 'debt',
      perspective: scope.perspective,
      status: 'warning',
      severity: 'high',
      confidence: 'medium',
      figures: true,
      refs: [...debtRefs, ...incomeRefs],
      calculations: [
        `${scope.perspective}.debtService`,
        `${scope.perspective}.income`,
      ],
      title: t('detection.debt.las_cuotas_representan_una_parte'),
      what: t(
        'detection.debt.las_cuotas_suponen_al_menos',
        percent(paid / income.max),
      ),
      why: t('detection.debt.deja_poco_para_el_resto'),
      evidence: [
        { label: t('detection.debt.cuotas_al_mes'), value: money(paid) },
        {
          label: t('detection.debt.ingresos_netos_al_mes'),
          value: euros(income),
        },
      ],
      context: [t('detection.debt.el_banco_de_espana_considera')],
      missing: [t('detection.debt.ingresos_brutos_para_comparar_igual')],
      changes: [t('detection.debt.que_queden_pocas_cuotas_por')],
      sources: ['bdeDebtBurden'],
    });
  }
}

/** Cash against essentials and instalments, and against a monthly shortfall. */
export function liquidity(base: Base): void {
  const { facts } = base.questionnaire;
  // Cash is declared for everyone at home; one person's share has no
  // essential total to compare with.
  const scope = base.main;
  const { perspective, cash, committed, floor, flow } = scope;
  const refs = [
    'cash',
    'restricted',
    'restricted_amount',
    'upcoming',
    ...flowRefs,
  ];
  const common = {
    category: 'liquidity' as const,
    perspective,
    refs,
    calculations: [`${perspective}.availableCash`],
  };
  if (!cash) {
    base.emit({
      ...common,
      rule: 'liquidity.insufficient',
      status: 'insufficient',
      title: t('detection.debt.no_sabemos_cuanto_dinero_hay'),
      what: t('detection.debt.falta_el_dinero_en_cuentas'),
      why: t('detection.debt.sin_ese_dato_no_se'),
      missing: base.gaps(scope.view.availableCash),
      changes: [t('detection.debt.con_ese_dato_se_podra_2')],
    });
    return;
  }

  const context: string[] = [];
  const worth = value(scope.view.netWorth);
  if (worth && worth.min > 0) {
    context.push(t('detection.debt.el_patrimonio_es_positivo_pero'));
  }
  const soon = base.amount('upcoming');
  if (soon && soon.max > 0) {
    context.push(t('detection.debt.en_los_proximos_tres_meses', euros(soon)));
  }
  if (facts.dependants.length) {
    context.push(
      t('detection.debt.personas_dependientes', facts.dependants.length),
    );
  }
  if (
    facts.adults.some(
      (a) => facts.known('income_regularity', a.key) === 'irregular',
    )
  ) {
    context.push(t('detection.debt.con_ingresos_irregulares_conviene_mirar'));
  }
  const evidence = [
    { label: t('detection.debt.dinero_disponible'), value: euros(cash) },
    ...(floor
      ? [
          {
            label: t('detection.debt.gastos_esenciales_y_cuotas_al'),
            value: euros(floor),
          },
        ]
      : []),
  ];

  const gap = short(scope) ? -flow!.max : 0;
  if (gap > 0 && cash.max < gap) {
    base.emit({
      ...common,
      rule: 'liquidity.cannot_cover_shortfall',
      status: 'problem',
      severity: 'critical',
      figures: true,
      title: t('detection.debt.el_dinero_disponible_no_cubre'),
      what: t('detection.debt.faltan_al_menos_al_mes', money(gap), euros(cash)),
      why: t('detection.debt.algun_pago_de_este_mes'),
      evidence: [
        ...evidence,
        { label: t('detection.debt.margen_al_mes'), value: euros(flow!) },
      ],
      context,
      changes: [t('detection.debt.un_cobro_proximo_o_dinero')],
    });
  } else if (floor && cash.max < screening.bufferMonths * floor.min) {
    const months = cash.max / floor.min;
    // Said of the worst case: with a range, a month may not be covered.
    const monthShort = cash.min < floor.max;
    base.emit({
      ...common,
      rule: 'liquidity.low_buffer',
      status: 'warning',
      severity: months < 1 ? 'high' : 'moderate',
      confidence: 'medium',
      title: t('detection.debt.el_colchon_de_seguridad_es'),
      what: t(
        'detection.debt.el_dinero_disponible_cubre_como',
        months.toLocaleString(intlTag(), { maximumFractionDigits: 1 }),
      ),
      why: monthShort
        ? t('detection.debt.un_mes_sin_ingresos_podria')
        : t('detection.debt.alcanza_para_un_primer_tiempo'),
      evidence,
      context: [
        ...context,
        ...(committed ? [] : [PARTIAL_ESSENTIAL()]),
        ...(scope.cardExcluded ? [CARD_EXCLUDED()] : []),
        t('detection.debt.la_orientacion_de_finanzas_para'),
      ],
      changes: [t('detection.debt.ahorro_accesible_que_no_se')],
      sources: ['bdeEmergencyFund'],
    });
  } else if (!committed) {
    base.emit({
      ...common,
      rule: 'liquidity.insufficient',
      status: 'insufficient',
      title: t('detection.debt.no_sabemos_cuanto_tiempo_daria'),
      what: t('detection.debt.falta_parte_del_gasto_esencial'),
      why: t('detection.debt.el_mismo_saldo_puede_ser'),
      evidence,
      missing: base.gaps(scope.view.essentialExpenses, scope.view.debtService),
      changes: [t('detection.debt.con_esos_datos_se_sabra')],
    });
  }
}
