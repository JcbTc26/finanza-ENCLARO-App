import { localised, msg, t } from '../i18n';
import { add, euros, money, percent, short, type Base } from './base';
import { debtRefs, incomeRefs, spendingRefs } from './budget';
import { screening } from './sources';
import { mortgagePayments } from './triggers';
import type { Range } from '../questionnaire/money';
import type { Impact } from './types';

const tenures: Record<string, string> = localised({
  rent: msg('detection.costs.vivienda_de_alquiler'),
  mortgage: msg('detection.costs.vivienda_en_propiedad_con_hipoteca'),
  owned: msg('detection.costs.vivienda_en_propiedad_sin_hipoteca'),
  free: msg('detection.costs.vivienda_cedida_o_sin_coste'),
});

const impact = (kind: Impact['kind'], monthly: Range): Impact => ({
  kind,
  monthly,
  annual: { min: monthly.min * 12, max: monthly.max * 12 },
});

/**
 * Housing effort. The 30 % screening value is measured against gross income at
 * source and ENCLARO holds net income, so on its own it only warns.
 */
export function housing(base: Base): void {
  const { facts } = base.questionnaire;
  const scope = base.main;
  const { perspective, income, committed, flow } = scope;
  const rent = base.amount('exp_housing');
  const utilities = base.amount('exp_utilities');
  const mortgage = mortgagePayments(facts, perspective);
  const loan = mortgage.missing.length
    ? null
    : { min: mortgage.min, max: mortgage.max };
  const tenure = base.known('home_tenure') as string | undefined;
  const yearly = base.amount('home_annual');
  const hasMortgage = facts.debts.some((d) => d.type === 'mortgage');

  const chosen = base.known('exp_essential');
  const essential = (id: string) =>
    Array.isArray(chosen) && chosen.includes(id);
  // The part of the housing cost that `committed` already contains.
  const inside =
    (loan?.min ?? 0) +
    (essential('housing') ? (rent?.min ?? 0) : 0) +
    (essential('utilities') ? (utilities?.min ?? 0) : 0);
  const known = [loan?.max ? loan : null, rent, utilities, yearly].filter(
    (r): r is Range => r !== null,
  );
  const whole = known.length ? add(...known) : null;

  const context = [
    ...(tenure ? [tenures[tenure]!] : []),
    ...(facts.dependants.length
      ? [t('detection.costs.personas_dependientes', facts.dependants.length)]
      : []),
    ...(base.known('home_alternative') === 'no'
      ? [t('detection.costs.indicas_que_no_hay_una')]
      : []),
    ...(base.known('home_alternative') === 'yes'
      ? [t('detection.costs.indicas_que_si_hay_una')]
      : []),
  ];
  const evidence = [
    ...(loan?.max
      ? [{ label: t('detection.costs.hipoteca_al_mes'), value: euros(loan) }]
      : []),
    ...(rent
      ? [
          {
            label: t('detection.costs.alquiler_o_comunidad_al_mes'),
            value: euros(rent),
          },
        ]
      : []),
    ...(utilities
      ? [
          {
            label: t('detection.costs.suministros_al_mes'),
            value: euros(utilities),
          },
        ]
      : []),
    ...(whole
      ? [
          {
            label: t('detection.costs.coste_de_vivienda_conocido_al'),
            value: euros(whole),
          },
        ]
      : []),
    ...(income
      ? [
          {
            label: t('detection.costs.ingresos_netos_al_mes'),
            value: euros(income),
          },
        ]
      : []),
  ];
  const common = {
    category: 'housing' as const,
    perspective,
    figures: true,
    refs: [
      'home_tenure',
      'home_annual',
      'home_alternative',
      ...incomeRefs,
      ...spendingRefs,
      ...debtRefs,
    ],
    ask: ['home_tenure', 'home_annual', 'home_alternative'],
    context,
    evidence,
    missing: [
      ...(tenure ? [] : [t('detection.costs.si_la_vivienda_es_de')]),
      ...(yearly || tenure === 'free'
        ? []
        : [t('detection.costs.impuestos_seguro_y_arreglos_de')]),
    ],
  };

  if (
    income &&
    committed &&
    inside > 0 &&
    income.max < committed.min &&
    income.max >= committed.min - inside
  ) {
    base.emit({
      ...common,
      rule: 'housing.compromises_essentials',
      status: 'problem',
      severity: 'critical',
      title: t('detection.costs.con_la_vivienda_los_ingresos'),
      what: t(
        'detection.costs.los_ingresos_llegarian_para_el',
        money(committed.min - income.max),
      ),
      why: t('detection.costs.la_vivienda_esta_comprometiendo_otros'),
      evidence: [
        ...evidence,
        {
          label: t('detection.costs.gastos_esenciales_y_cuotas_al'),
          value: euros(committed),
        },
      ],
      changes: [
        t('detection.costs.ingresos_que_no_se_hayan'),
        t('detection.costs.que_otra_persona_pague_parte'),
      ],
    });
    return;
  }

  // Rent or mortgage instalment only, as the source measures it.
  const paying =
    tenure === 'owned' || tenure === 'free'
      ? null
      : tenure === 'rent'
        ? rent
        : tenure === 'mortgage' || (loan?.max ?? 0) > 0
          ? loan
          : hasMortgage
            ? null
            : rent;
  if (!paying || !income || income.min <= 0) return;
  const share = paying.min / income.max;
  if (share <= screening.housingEffort) return;
  base.emit({
    ...common,
    rule: 'housing.high_effort',
    status: 'warning',
    severity: flow && flow.min < 0 ? 'high' : 'moderate',
    confidence: tenure ? 'medium' : 'low',
    title: t('detection.costs.la_vivienda_representa_una_parte'),
    what: t(
      'detection.costs.el_supone_al_menos_el',
      tenure === 'rent'
        ? t('common.alquiler')
        : tenure === 'mortgage' || (loan?.max ?? 0) > 0
          ? t('detection.costs.pago_de_la_hipoteca')
          : t('detection.costs.pago_de_vivienda'),
      percent(share),
    ),
    why: t('detection.costs.puede_dejar_menos_margen_para'),
    context: [
      ...context,
      ...(flow && flow.min >= 0
        ? [t('detection.costs.con_lo_declarado_aun_quedan', euros(flow))]
        : []),
      t('detection.costs.el_banco_de_espana_observa'),
    ],
    changes: [
      t('detection.costs.ingresos_estables_y_margen_suficiente'),
      t('detection.costs.que_no_haya_una_alternativa'),
    ],
    sources: ['bdeHousingEffort'],
  });
}

const needs: Record<string, string> = localised({
  work: msg('detection.costs.para_trabajar'),
  care: msg('detection.costs.para_cuidar_o_llevar_a'),
  access: msg('detection.costs.por_movilidad_o_discapacidad'),
});

/**
 * Total cost of keeping a vehicle, including its instalment and yearly costs.
 */
export function vehicle(base: Base): void {
  if (!base.asked('vehicle_need')) return;
  const scope = base.main;
  const { perspective, income } = scope;
  const loan = base.amount('vehicle_loan');
  const running = base.amount('vehicle_running');
  const fixed = base.amount('vehicle_fixed');
  const need = base.known('vehicle_need') as string | undefined;
  const parts = [
    [t('detection.costs.financiacion_al_mes'), loan],
    [t('detection.costs.uso_al_mes'), running],
    [t('detection.costs.seguro_impuestos_y_mantenimiento_al'), fixed],
  ] as const;
  const known = parts.flatMap(([, range]) => range ?? []);
  const total = known.length ? add(...known) : null;
  if (total && total.max === 0 && known.length === 3) return;

  // A breakdown cannot exceed what it is part of.
  const transport = base.amount('exp_transport');
  const annual = base.amount('exp_annual');
  const exceeds =
    (running && transport && running.min > transport.max) ||
    (fixed && annual && fixed.min > annual.max);
  const unknown = [
    ...parts.flatMap(([label, range]) => (range ? [] : [`${label}.`])),
    ...(need ? [] : [t('detection.costs.para_que_hace_falta_el')]),
  ];
  const common = {
    category: 'vehicle' as const,
    perspective,
    figures: true,
    refs: [
      'vehicle_need',
      'vehicle_loan',
      'vehicle_running',
      'vehicle_fixed',
      'exp_transport',
      'exp_annual',
      ...incomeRefs,
    ],
    ask: ['vehicle_need', 'vehicle_loan', 'vehicle_running', 'vehicle_fixed'],
    evidence: [
      ...parts.flatMap(([label, range]) =>
        range ? [{ label, value: euros(range) }] : [],
      ),
      ...(total
        ? [
            {
              label: t('detection.costs.coste_conocido_al_mes'),
              value: euros(total),
            },
          ]
        : []),
      ...(income
        ? [
            {
              label: t('detection.costs.ingresos_netos_al_mes'),
              value: euros(income),
            },
          ]
        : []),
    ],
    context: [
      ...(need && needs[need]
        ? [t('detection.costs.lo_necesitas', needs[need])]
        : []),
      t('detection.costs.no_incluye_la_perdida_de'),
      ...(exceeds
        ? [t('detection.costs.lo_desglosado_supera_el_transporte')]
        : []),
    ],
    changes: [t('detection.costs.cuanto_queda_por_pagar_por')],
    ...(total && { impact: impact('cost', total) }),
  };

  if (!total || unknown.length || exceeds) {
    base.emit({
      ...common,
      rule: 'vehicle.insufficient',
      status: 'insufficient',
      title: t('detection.costs.no_sabemos_cuanto_pesa_el'),
      what: total
        ? t('detection.costs.lo_conocido_suma_al_mes', euros(total))
        : t('detection.costs.faltan_los_costes_del_vehiculo'),
      why: t('detection.costs.la_cuota_de_un_prestamo'),
      missing: unknown,
    });
    return;
  }

  const missing = short(scope);
  const unsaved = base.amount('saving_monthly')?.max === 0;
  if (!missing && !unsaved) return;
  if (need === 'optional') {
    base.emit({
      ...common,
      rule: 'vehicle.compromises_budget',
      status: missing ? 'problem' : 'warning',
      severity: missing ? 'high' : 'moderate',
      title: t('detection.costs.el_vehiculo_tiene_un_peso'),
      what: t(
        'detection.costs.el_vehiculo_cuesta_al_mes',
        euros(total),
        missing
          ? t('detection.costs.cada_mes_falta_dinero')
          : t('detection.costs.no_queda_ahorro'),
      ),
      why: t('detection.costs.es_un_coste_fijo_importante'),
    });
  } else {
    base.emit({
      ...common,
      rule: 'vehicle.necessary_cost',
      status: 'context',
      title: t('detection.costs.el_vehiculo_supone_un_coste'),
      what: t('detection.costs.cuesta_al_mes_y_lo', euros(total)),
      why: t('detection.costs.cuenta_en_el_presupuesto_pero'),
    });
  }
}

/** Small recurring purchases; their cost is context, never judged by itself. */
export function smallSpending(base: Base): void {
  const count = base.known('small_count');
  if (typeof count !== 'string' || Number(count) === 0) return;
  const each = base.amount('small_each');
  const perspective = base.scopes[0]!.perspective;
  const common = {
    category: 'spending' as const,
    perspective,
    refs: ['small_count', 'small_each', 'small_value'],
    ask: ['small_each', 'small_value'],
    context: [t('detection.costs.es_parte_del_gasto_ya')],
  };
  if (!each) {
    base.emit({
      ...common,
      rule: 'spending.insufficient',
      status: 'insufficient',
      title: t('detection.costs.no_sabemos_cuanto_suman_las'),
      what: t('detection.costs.indicas_unas_a_la_semana', count),
      why: t('detection.costs.sin_el_importe_no_se'),
      missing: [t('detection.costs.cuanto_suele_costar_cada_una')],
      changes: [t('detection.costs.con_el_importe_se_calculara')],
    });
    return;
  }
  const times = Number(count) * 52;
  const monthly = {
    min: Math.round((each.min * times) / 12),
    max: Math.round((each.max * times) / 12),
  };
  const worth = base.known('small_value');
  const worthIt = worth === 'yes';
  const total = impact(worth === 'no' ? 'possible_saving' : 'cost', monthly);
  base.emit({
    ...common,
    rule: 'spending.small_recurring',
    status: worthIt ? 'context' : 'warning',
    severity: 'moderate',
    confidence: 'medium',
    title: t('detection.costs.compras_pequenas_que_se_repiten'),
    what: t(
      'detection.costs.unas_a_la_semana_suman',
      count,
      euros(monthly),
      euros(total.annual),
    ),
    why: worthIt
      ? t('detection.costs.indicas_que_te_merecen_la')
      : t('detection.costs.sumadas_pueden_pesar_cuando_el'),
    evidence: [
      { label: t('detection.costs.compras_a_la_semana'), value: count },
      { label: t('detection.costs.importe_habitual'), value: euros(each) },
    ],
    missing: worth ? [] : [t('detection.costs.si_te_merecen_la_pena')],
    changes: [t('detection.costs.es_una_estimacion_tuya_apuntarlas')],
    impact: total,
  });
}

const issues: Record<string, string> = localised({
  duplicate: msg('detection.costs.servicios_repetidos'),
  unused: msg('detection.costs.alguno_casi_sin_usar'),
  premium: msg('detection.costs.un_plan_superior_al_necesario'),
});

/** Subscriptions the user reports as unused or duplicated. */
export function subscriptions(base: Base): void {
  const chosen = base.known('subs_issues');
  if (!Array.isArray(chosen) || chosen.includes('none')) return;
  const waste = base.amount('subs_waste');
  const all = base.amount('exp_subscriptions');
  const cancel = base.known('subs_cancel');
  const exceeds = Boolean(waste && all && waste.min > all.max);
  const list = (chosen as string[]).flatMap((c) => issues[c] ?? []).join(', ');
  const common = {
    category: 'subscriptions' as const,
    perspective: base.main.perspective,
    refs: ['subs_issues', 'subs_waste', 'subs_cancel', 'exp_subscriptions'],
    ask: ['subs_waste', 'subs_cancel'],
  };
  if (!waste) {
    base.emit({
      ...common,
      rule: 'subscriptions.insufficient',
      status: 'insufficient',
      title: t('detection.costs.hay_suscripciones_que_pueden_sobrar'),
      what: t('detection.costs.indicas', list),
      why: t('detection.costs.sin_el_importe_no_se_2'),
      missing: [t('detection.costs.cuanto_suman_al_mes')],
      changes: [t('detection.costs.con_el_importe_se_calculara_2')],
    });
    return;
  }
  const tight = short(base.main) || base.amount('saving_monthly')?.max === 0;
  base.emit({
    ...common,
    rule: 'subscriptions.unused_or_duplicate',
    status: tight ? 'problem' : 'warning',
    severity: 'moderate',
    ...(exceeds && { confidence: 'low' as const }),
    title: t('detection.costs.hay_suscripciones_que_no_se'),
    what: t('detection.costs.indicas_por_al_mes', list, euros(waste)),
    why: t('detection.costs.es_un_gasto_que_se'),
    evidence: [
      { label: t('detection.costs.lo_que_sobra_al_mes'), value: euros(waste) },
      ...(all
        ? [
            {
              label: t('detection.costs.todas_las_suscripciones'),
              value: euros(all),
            },
          ]
        : []),
    ],
    context: [
      ...(cancel === 'later'
        ? [t('detection.costs.hay_permanencia_el_ahorro_no')]
        : []),
      ...(cancel === 'no'
        ? [t('detection.costs.indicas_que_no_se_pueden')]
        : []),
      ...(exceeds
        ? [t('detection.costs.supera_lo_indicado_en_suscripciones')]
        : []),
    ],
    missing: cancel ? [] : [t('detection.costs.si_se_pueden_dar_de')],
    changes: [t('detection.costs.que_se_sigan_usando_mas')],
    impact: impact(
      cancel === 'now' && !exceeds ? 'possible_saving' : 'cost',
      waste,
    ),
  });
}
