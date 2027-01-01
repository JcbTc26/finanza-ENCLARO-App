import { localised, msg, t } from '../i18n';
import { mortgagePayments } from './triggers';
import { euros, money, short, type Base, type Scope } from './base';
import { spendingRefs } from './budget';
import type { Finding } from './types';
import type { Range } from '../questionnaire/money';
import { spendParts } from '../questionnaire/catalog';

/*
 * P05.2A: what each expense is, and whether it can be afforded, read from the
 * whole situation. No amount or share of income decides anything by itself.
 */

export const spendingClasses = localised({
  essential: msg('detection.spending.esencial'),
  committed: msg('detection.spending.comprometido_por_contrato'),
  optimisable: msg('detection.spending.necesario_con_posible_margen'),
  discretionary: msg('detection.spending.discrecional'),
  excessive: msg('detection.spending.dificil_de_sostener_hoy'),
  underused: msg('detection.spending.posible_ineficiencia'),
  unknown: msg('detection.spending.faltan_datos_para_clasificarlo'),
} as const);
export type SpendingClass = keyof typeof spendingClasses;

export const reducibilityLabels = localised({
  confirmed: msg('detection.spending.indicas_que_se_puede_reducir'),
  potential: msg('detection.spending.quiza_se_pueda_ajustar'),
  declared_essential: msg('detection.spending.lo_marcas_como_esencial_depende'),
  insufficient: msg('detection.spending.faltan_datos_para_valorarlo'),
  protected: msg('detection.spending.no_se_propone_recortarlo'),
  valued: msg('detection.spending.quieres_mantenerlo'),
} as const);
export type Reducibility = keyof typeof reducibilityLabels;

export type Pressure = 'incompatible' | 'fragile' | 'none' | 'unknown';

/** An affordable expense is not a problem, and is named as such. */
export const classLabel = (kind: SpendingClass, pressure: Pressure) =>
  kind === 'discretionary' && pressure === 'none'
    ? t('detection.spending.discrecional_y_asumible')
    : spendingClasses[kind];

export interface SpendingItem {
  /** Catalogue category, or a part of one. */
  id: string;
  label: string;
  class: SpendingClass;
  reducibility: Reducibility;
  /** A month, in cents. Null means "not known". */
  amount: Range | null;
  /** False when it is already inside another item: never added to it. */
  additive: boolean;
  why: string;
  alternatives: string[];
  /** The category this is a detail of: both are never cut at once. */
  within?: string;
  /** What one occasion costs, when the person said how often. */
  perTime?: number;
}

/** A hypothetical or declared change, to compare. Never an achieved saving. */
export interface SpendingScenario {
  id: 'declared' | 'less_often';
  label: string;
  monthly: Range;
}

export interface SpendingAnalysis {
  scenarios: SpendingScenario[];
  pressure: Pressure;
  /** Facts behind the pressure, ready to read. */
  reasons: string[];
  items: SpendingItem[];
}

const parts: Record<
  (typeof spendParts)[number][0],
  { within: string; times?: string; alternatives: string[] }
> = localised({
  out_amount: {
    within: 'leisure',
    times: 'out_times',
    alternatives: [
      msg('detection.spending.salir_menos_veces_al_mes'),
      msg('detection.spending.elegir_sitios_o_planes_mas'),
    ],
  },
  delivery_amount: {
    within: 'food',
    times: 'delivery_times',
    alternatives: [
      msg('detection.spending.pedir_menos_veces'),
      msg('detection.spending.recoger_el_pedido_o_cocinar'),
    ],
  },
  shopping_amount: {
    within: 'other',
    alternatives: [
      msg('detection.spending.aplazar_las_compras_que_no'),
      msg('detection.spending.fijar_un_tope_al_mes'),
    ],
  },
  tech_amount: {
    within: 'other',
    alternatives: [
      msg('detection.spending.aplazar_la_compra_o_alargar'),
      msg('detection.spending.comparar_opciones_reacondicionadas_o_mas'),
    ],
  },
  holiday_amount: {
    within: 'annual',
    alternatives: [
      msg('detection.spending.ajustar_fechas_duracion_o_destino'),
      msg('detection.spending.apartar_el_dinero_antes_en'),
    ],
  },
});

interface Category {
  label: string;
  class: SpendingClass;
  why: string;
  alternatives: string[];
}

const categories: Record<string, Category> = localised({
  housing: {
    label: msg('detection.spending.vivienda'),
    class: 'essential',
    why: msg('detection.spending.es_una_necesidad_y_cambiarla'),
    alternatives: [msg('detection.spending.revisar_que_parte_del_coste')],
  },
  utilities: {
    label: msg('detection.spending.suministros'),
    class: 'optimisable',
    why: msg('detection.spending.son_necesarios_a_veces_se'),
    alternatives: [
      msg('detection.spending.comparar_tarifas_de_luz_agua'),
      msg('detection.spending.juntar_servicios_repetidos_cuando_salga'),
    ],
  },
  food: {
    label: msg('detection.spending.alimentacion'),
    class: 'optimisable',
    why: msg('detection.spending.es_una_necesidad_se_puede'),
    alternatives: [
      msg('detection.spending.planificar_la_compra_y_comparar'),
      msg('detection.spending.si_hay_comida_a_domicilio'),
    ],
  },
  transport: {
    label: msg('detection.spending.transporte'),
    class: 'optimisable',
    why: msg('detection.spending.suele_ser_necesario_a_veces'),
    alternatives: [msg('detection.spending.comparar_abonos_horarios_u_otras')],
  },
  health: {
    label: msg('detection.spending.salud'),
    class: 'essential',
    why: msg('detection.spending.la_salud_no_se_recorta'),
    alternatives: [],
  },
  education: {
    label: msg('detection.spending.educacion'),
    class: 'essential',
    why: msg('detection.spending.suele_responder_a_compromisos_que'),
    alternatives: [],
  },
  care: {
    label: msg('detection.spending.cuidados'),
    class: 'essential',
    why: msg('detection.spending.hay_personas_que_dependen_de'),
    alternatives: [],
  },
  subscriptions: {
    label: msg('detection.spending.suscripciones'),
    class: 'discretionary',
    why: msg('detection.spending.se_repite_cada_mes_aunque'),
    alternatives: [
      msg('detection.spending.dejar_las_que_no_se'),
      msg('detection.spending.juntar_servicios_que_se_solapen'),
      msg('detection.spending.alternarlas_en_lugar_de_tener'),
    ],
  },
  leisure: {
    label: msg('detection.spending.ocio'),
    class: 'discretionary',
    why: msg('detection.spending.se_puede_ajustar_sin_renunciar'),
    alternatives: [
      msg('detection.spending.salir_o_pedir_fuera_menos'),
      msg('detection.spending.fijar_un_tope_al_mes'),
      msg('detection.spending.elegir_planes_mas_baratos_o'),
      msg('detection.spending.aplazar_viajes_y_compras_no'),
    ],
  },
  other: {
    label: msg('detection.spending.otros_gastos'),
    class: 'unknown',
    why: msg('detection.spending.no_sabemos_que_incluye_puede'),
    alternatives: [msg('detection.spending.separar_lo_necesario_de_lo')],
  },
  annual: {
    label: msg('detection.spending.gastos_anuales_o_imprevistos'),
    class: 'unknown',
    why: msg('detection.spending.mezcla_seguros_e_impuestos_con'),
    alternatives: [msg('detection.spending.separar_lo_obligatorio_de_lo')],
  },
});

/** Personal answers about one's own purchases stay out of the home. */
const limitedOut = (base: Base, scope: Scope) =>
  scope.perspective === 'household' &&
  base.questionnaire.facts.mode === 'combined';

const has = (found: Finding[], scope: Scope, ...rules: string[]) =>
  found.some(
    (f) =>
      f.perspective === scope.perspective &&
      rules.includes(f.rule) &&
      (f.status === 'problem' || f.status === 'warning'),
  );

function pressureOf(base: Base, scope: Scope, found: Finding[]) {
  const incompatible: string[] = [];
  const fragile: string[] = [];
  const { facts } = base.questionnaire;

  if (
    has(found, scope, 'budget.essentials_uncovered') ||
    has(found, scope, 'housing.compromises_essentials')
  ) {
    incompatible.push(t('detection.spending.los_ingresos_no_cubren_los'));
  } else if (short(scope)) {
    incompatible.push(t('detection.spending.cada_mes_sale_mas_dinero'));
  }
  if (has(found, scope, 'debt.arrears', 'debt.overdue_bills')) {
    incompatible.push(t('detection.spending.hay_pagos_atrasados'));
  }
  const upcoming = scope === base.main ? base.amount('upcoming') : null;
  if (
    upcoming &&
    scope.cash &&
    scope.flow &&
    upcoming.min > scope.cash.max + 3 * Math.max(0, scope.flow.max)
  ) {
    incompatible.push(t('detection.spending.los_pagos_de_los_proximos'));
  }

  if (has(found, scope, 'budget.possible_deficit')) {
    fragile.push(t('detection.spending.algunos_meses_podria_faltar_dinero'));
  }
  if (has(found, scope, 'liquidity.low_buffer', 'budget.no_saving')) {
    fragile.push(t('detection.spending.queda_poco_margen_para_un'));
  }
  if (
    facts.adults.some(
      (a) => facts.known('income_regularity', a.key) === 'irregular',
    )
  ) {
    fragile.push(t('detection.spending.los_ingresos_cambian_de_un'));
  }

  const pressure: Pressure = incompatible.length
    ? 'incompatible'
    : !scope.flow
      ? 'unknown'
      : fragile.length
        ? 'fragile'
        : 'none';
  return { pressure, reasons: [...incompatible, ...fragile] };
}

/**
 * Classifies spending by what can be afforded, not by what is being bought.
 * What the user marked as essential is never called excessive, and a combined
 * household view never reads one person's own purchases.
 */
export function analyseSpending(
  base: Base,
  scope: Scope,
  found: Finding[],
): SpendingAnalysis {
  const { facts } = base.questionnaire;
  const { pressure, reasons } = pressureOf(base, scope, found);
  const chosen = base.known('exp_essential');
  const declared = (id: string) => Array.isArray(chosen) && chosen.includes(id);
  const tight = pressure === 'incompatible';
  const items: SpendingItem[] = [];
  const limited = limitedOut(base, scope);

  /** Discretionary money, judged against what can be afforded. */
  const optional = (
    id: string,
    label: string,
    amount: Range | null,
    why: string,
    alternatives: string[],
    additive = true,
  ): SpendingItem => ({
    id,
    label,
    class: !amount
      ? 'unknown'
      : tight && !declared(id)
        ? 'excessive'
        : 'discretionary',
    reducibility: !amount
      ? 'insufficient'
      : declared(id)
        ? 'declared_essential'
        : 'potential',
    amount,
    additive,
    why: !tight
      ? why
      : declared(id)
        ? t('detection.spending.con_la_situacion_actual_conviene')
        : t('detection.spending.hoy_compite_con_gastos_esenciales'),
    alternatives,
  });

  // Shared categories are declared once, where the common costs are.
  if (scope === base.main) {
    for (const [id, category] of Object.entries(categories)) {
      if (id === 'care' && !facts.dependants.length) continue;
      const amount = base.amount(`exp_${id}`);
      if (amount?.max === 0) continue;
      if (!amount && !base.asked(`exp_${id}`)) continue;
      if (category.class === 'discretionary') {
        items.push(
          optional(
            id,
            category.label,
            amount,
            category.why,
            category.alternatives,
          ),
        );
        continue;
      }
      const cheaper =
        id === 'housing' && base.known('home_alternative') === 'yes';
      const kind = cheaper ? 'optimisable' : category.class;
      items.push({
        id,
        label: category.label,
        class: kind,
        reducibility: !amount
          ? 'insufficient'
          : kind === 'essential'
            ? 'protected'
            : kind === 'unknown'
              ? 'insufficient'
              : declared(id)
                ? 'declared_essential'
                : 'potential',
        amount,
        additive: true,
        why: cheaper
          ? t('detection.spending.indicas_que_hay_una_opcion')
          : category.why,
        alternatives: category.alternatives,
      });
    }
  }

  // One's own spending, when there is a separate figure for it.
  if (scope.perspective === 'individual' && facts.adults.length > 1) {
    const all = base.amount('exp_personal', 'a1');
    const needed = base.amount('exp_personal_essential', 'a1');
    if (all && all.max > 0) {
      const rest = needed && {
        min: Math.max(0, all.min - needed.max),
        max: Math.max(0, all.max - needed.min),
      };
      if (!rest || rest.max > 0) {
        items.push(
          optional(
            'personal',
            t('detection.spending.gastos_solo_tuyos_no_esenciales'),
            rest,
            t('detection.spending.lo_que_no_has_indicado'),
            [t('detection.spending.reducir_la_frecuencia_o_fijar')],
          ),
        );
      }
    }
  }

  const mortgage = mortgagePayments(facts, scope.perspective);
  const instalments = scope.debt;
  if (instalments && instalments.max > 0) {
    items.push({
      id: 'instalments',
      label: mortgage.max
        ? t('detection.spending.hipoteca_y_otras_cuotas')
        : t('detection.spending.cuotas_de_deudas'),
      class: 'committed',
      reducibility: 'protected',
      amount: instalments,
      additive: true,
      why: t('detection.spending.estan_comprometidas_dejar_de_pagarlas'),
      alternatives: [],
    });
  }

  if (scope === base.main) {
    items.push(...details(base, items, tight));
    const car = found.find(
      (f) =>
        f.perspective === scope.perspective &&
        (f.rule === 'vehicle.compromises_budget' ||
          f.rule === 'vehicle.necessary_cost') &&
        f.impact,
    );
    if (car?.impact) {
      const needed = car.rule === 'vehicle.necessary_cost';
      items.push({
        id: 'vehicle',
        label: t('detection.spending.vehiculo'),
        class: 'optimisable',
        reducibility: needed ? 'declared_essential' : 'potential',
        amount: car.impact.monthly,
        additive: false,
        why: needed
          ? t('detection.spending.lo_necesitas_se_pueden_comparar')
          : t('detection.spending.su_coste_esta_repartido_entre'),
        alternatives: [
          t('detection.spending.comparar_seguro_uso_y_financiacion'),
        ],
      });
    }
  }

  // Parts of the figures above: shown, never added.
  if (!limited && scope === base.main) {
    const issues = base.known('subs_issues');
    const waste = base.amount('subs_waste');
    if (Array.isArray(issues) && !issues.includes('none')) {
      const cancel = base.known('subs_cancel');
      items.push({
        id: 'subscriptions_waste',
        label: t('detection.spending.suscripciones_sin_uso_o_repetidas'),
        class: cancel === 'later' ? 'committed' : 'underused',
        within: 'subscriptions',
        reducibility: !waste
          ? 'insufficient'
          : cancel === 'now'
            ? 'confirmed'
            : cancel === 'no'
              ? 'protected'
              : 'potential',
        amount: waste,
        additive: false,
        why:
          cancel === 'later'
            ? t('detection.spending.hay_permanencia_se_podra_dejar')
            : t('detection.spending.se_paga_por_algo_que'),
        alternatives: [t('detection.spending.dar_de_baja_o_cambiar')],
      });
    }
    const count = Number(base.known('small_count') ?? 0);
    const each = base.amount('small_each');
    if (count > 0) {
      const worth = base.known('small_value');
      const amount = each && {
        min: Math.round((each.min * count * 52) / 12),
        max: Math.round((each.max * count * 52) / 12),
      };
      items.push({
        id: 'small_spending',
        label: t('detection.spending.compras_pequenas_frecuentes'),
        class:
          tight && worth !== 'yes'
            ? 'excessive'
            : worth === 'no'
              ? 'underused'
              : 'discretionary',
        reducibility: !amount
          ? 'insufficient'
          : worth === 'no'
            ? 'confirmed'
            : worth === 'yes'
              ? 'protected'
              : 'potential',
        amount,
        additive: false,
        why:
          worth === 'yes'
            ? t('detection.spending.indicas_que_te_merecen_la')
            : t('detection.spending.se_repiten_y_suman_mas'),
        alternatives: [t('detection.spending.hacerlas_menos_a_menudo_o')],
      });
    }
  }

  return { pressure, reasons, items, scenarios: scenariosOf(items) };
}

/** The optional detail of categories already declared. */
function details(
  base: Base,
  items: SpendingItem[],
  tight: boolean,
): SpendingItem[] {
  const list = (id: string) => {
    const chosen = base.known(id);
    return Array.isArray(chosen) ? (chosen as string[]) : [];
  };
  const committed = list('spend_committed');
  const valued = list('spend_valued');
  return spendParts.flatMap(([id, label]) => {
    const amount = base.amount(id);
    if (!amount || amount.max === 0) return [];
    const { within, times, alternatives } = parts[id];
    const parent = base.amount(`exp_${within}`);
    if (!parent || parent.max === 0) return [];
    // Details of one category cannot add up to more than the category.
    const together = spendParts.reduce(
      (n, [other]) =>
        parts[other].within === within ? n + (base.amount(other)?.min ?? 0) : n,
      0,
    );
    const exceeds = together > parent.max;
    const booked = committed.includes(id);
    const kept = valued.includes(id);
    const count = times ? Number(base.known(times) ?? 0) : 0;
    const category = items.find((i) => i.id === within);
    const counted =
      category?.class === 'discretionary' || category?.class === 'excessive';
    const item: SpendingItem = {
      id,
      label,
      class: exceeds
        ? 'unknown'
        : booked
          ? 'committed'
          : tight && !kept
            ? 'excessive'
            : 'discretionary',
      reducibility: exceeds
        ? 'insufficient'
        : booked
          ? 'protected'
          : kept
            ? 'valued'
            : 'potential',
      amount,
      additive: !counted && !exceeds,
      within,
      why: exceeds
        ? t('detection.spending.supera_lo_indicado_en_su')
        : booked
          ? t('detection.spending.ya_esta_comprometido_no_se')
          : tight
            ? kept
              ? t('detection.spending.quieres_mantenerlo_pero_hoy_compite')
              : t('detection.spending.hoy_compite_con_gastos_esenciales')
            : kept
              ? t('detection.spending.cabe_en_la_situacion_actual')
              : t('detection.spending.se_puede_ajustar_si_te'),
      alternatives: booked
        ? [t('detection.spending.tenerlo_en_cuenta_antes_de')]
        : alternatives,
    };
    if (count > 0 && !exceeds && !booked) {
      item.perTime = Math.round(amount.min / count);
    }
    return [item];
  });
}

function scenariosOf(items: SpendingItem[]): SpendingScenario[] {
  const out: SpendingScenario[] = [];
  const declared = items.filter(
    (i) =>
      (i.id === 'subscriptions_waste' || i.id === 'small_spending') &&
      i.reducibility === 'confirmed' &&
      i.amount,
  );
  if (declared.length) {
    out.push({
      id: 'declared',
      label: t(
        'detection.spending.dejar_lo_que_indicas_que',
        declared
          .map((i) => i.label.toLowerCase())
          .join(t('detection.spending.y')),
      ),
      monthly: total(declared),
    });
  }
  const often = items.filter(
    (i) => i.perTime && i.reducibility === 'potential',
  );
  if (often.length) {
    const sum = often.reduce((n, i) => n + i.perTime!, 0);
    out.push({
      id: 'less_often',
      label: t(
        'detection.spending.una_vez_menos_al_mes',
        often.map((i) => i.label.toLowerCase()).join(t('detection.spending.y')),
      ),
      monthly: { min: sum, max: sum },
    });
  }
  return out;
}

/** Discretionary money that could be looked at, each euro counted once. */
export const adjustable = (items: SpendingItem[]) =>
  items.filter(
    (i) =>
      i.additive &&
      (i.class === 'discretionary' || i.class === 'excessive') &&
      i.reducibility === 'potential' &&
      i.amount !== null &&
      i.amount.max > 0,
  );

export const total = (items: SpendingItem[]): Range => ({
  min: items.reduce((n, i) => n + i.amount!.min, 0),
  max: items.reduce((n, i) => n + i.amount!.max, 0),
});

/** Affordable detail a person could adjust: context, never a problem. */
function opportunity(base: Base, scope: Scope, items: SpendingItem[]) {
  const list = items.filter(
    (i) =>
      i.within && i.perTime !== undefined && i.reducibility === 'potential',
  );
  const open = items.filter(
    (i) =>
      spendParts.some(([id]) => id === i.id) && i.reducibility === 'potential',
  );
  if (!open.length) return;
  const sum = total(open);
  base.emit({
    category: 'spending',
    perspective: scope.perspective,
    rule: 'spending.optimisation',
    status: 'context',
    refs: [...detailRefs],
    title: t('detection.spending.hay_gasto_que_podrias_ajustar'),
    what: t(
      'detection.spending.suman_al_mes_al_ano',
      open.map((i) => `${i.label}: ${euros(i.amount!)}`).join('; '),
      euros(sum),
      euros({ min: sum.min * 12, max: sum.max * 12 }),
    ),
    why: t('detection.spending.cabe_en_la_situacion_actual_2'),
    context: list.map((i) =>
      t(
        'detection.spending.una_vez_menos_al_mes_2',
        i.label,
        money(i.perTime!),
        money(i.perTime! * 12),
      ),
    ),
  });
}

const detailRefs = [
  ...spendParts.map(([id]) => id as string),
  'out_times',
  'delivery_times',
  'spend_committed',
  'spend_valued',
];

/**
 * Says so when discretionary spending does not fit the situation. With a
 * comfortable month nothing is raised, whatever the amount.
 */
export function spending(base: Base, found: Finding[]): void {
  for (const scope of base.scopes) {
    const { pressure, reasons, items } = analyseSpending(base, scope, found);
    if (pressure !== 'incompatible' && pressure !== 'fragile') {
      opportunity(base, scope, items);
      continue;
    }
    const list = items.filter(
      (i) =>
        i.additive &&
        (i.class === 'discretionary' || i.class === 'excessive') &&
        i.amount !== null &&
        i.amount.max > 0,
    );
    if (!list.length) continue;
    const sum = total(list);
    const annual = { min: sum.min * 12, max: sum.max * 12 };
    const tight = pressure === 'incompatible';
    const contested = list.some((i) => i.reducibility === 'declared_essential');
    base.emit({
      category: 'spending',
      perspective: scope.perspective,
      rule: 'spending.affordability',
      status: tight ? 'warning' : 'context',
      severity: 'moderate',
      figures: true,
      refs: [...spendingRefs, ...detailRefs],
      title: tight
        ? t('detection.spending.hay_gasto_no_imprescindible_que')
        : t('detection.spending.hay_gasto_no_imprescindible_a'),
      what: t(
        'detection.spending.suman_al_mes_al_ano',
        list.map((i) => `${i.label}: ${euros(i.amount!)}`).join('; '),
        euros(sum),
        euros(annual),
      ),
      why: tight
        ? t('detection.spending.este_gasto_compite_con_lo', reasons.join(' '))
        : t(
            'detection.spending.conviene_saber_que_se_podria',
            reasons.join(' '),
          ),
      evidence: list.map((i) => ({ label: i.label, value: euros(i.amount!) })),
      context: [
        ...(contested
          ? [t('detection.spending.parte_la_has_marcado_como')]
          : []),
        ...(base.questionnaire.facts.dependants.length
          ? [
              t(
                'detection.spending.personas_dependientes',
                base.questionnaire.facts.dependants.length,
              ),
            ]
          : []),
        t('detection.spending.no_es_un_juicio_sobre'),
      ],
      changes: [t('detection.spending.gastos_que_sean_necesarios_aunque')],
      impact: { kind: 'cost', monthly: sum, annual },
    });
  }
}
