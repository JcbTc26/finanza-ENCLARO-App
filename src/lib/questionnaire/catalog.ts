import { later, localised, msg, t } from '../i18n';
import { parseAmount, type Period } from './money';
import type {
  Block,
  Context,
  GroupId,
  Option,
  Question,
  Reason,
  Signals,
} from './types';

/*
 * The question catalogue. Order matters: a condition may only look at earlier
 * questions. docs/P01-QUESTIONNAIRE-SPEC.md is generated from this file.
 */
const all = ['unknown', 'declined'] as const;
const withNA = ['unknown', 'declined', 'not_applicable'] as const;
const opts = (...list: [string, string][]): Option[] =>
  localised(list.map(([id, label]) => ({ id, label })));
const none = (label: string): Option =>
  localised({ id: 'none', label, exclusive: true });

const isShared = (owner: unknown) =>
  owner === 'shared' || owner === 'shared_outside';
const household = (c: Context) => c.mode !== 'personal';
const many = (c: Context) => household(c) && c.adults.length > 1;
const notAlone = (c: Context) => {
  const living = c.known('living');
  return living !== undefined && living !== 'alone';
};
const num = (value: unknown) => (typeof value === 'string' ? Number(value) : 0);
const has = (value: unknown, id: string) =>
  Array.isArray(value) && value.includes(id);
const hasDependants = (c: Context) => num(c.known('dependants')) > 0;

/** "¿Tienes…?" for the respondent, "¿Tiene Adulto B…?" for anyone else. */
const who = (self: string, other: string) => (c: Context) =>
  c.instance.self
    ? String(self)
    : String(other).replace('{x}', c.instance.label);

const recurring: Period[] = [
  'monthly',
  'weekly',
  'fortnightly',
  'quarterly',
  'semiannual',
  'annual',
];
const salary: Period[] = [
  'monthly',
  'pays14',
  'weekly',
  'fortnightly',
  'annual',
  'custom',
];
const monthly: Period[] = ['monthly'];

const because =
  (reason: string): Reason =>
  () =>
    String(reason);
/** Signs that money is not reaching. */
const tension: Reason = (s) =>
  s.deficit
    ? t('questionnaire.catalog.los_gastos_y_cuotas_superan')
    : s.creditUse
      ? t('questionnaire.catalog.se_usa_credito_para_pagar')
      : s.arrears
        ? t('questionnaire.catalog.hay_pagos_atrasados')
        : s.noSaving
          ? t('questionnaire.catalog.no_queda_ahorro_a_final')
          : null;
/** Signs that income is less dependable. */
const shaky: Reason = (s) =>
  s.irregular
    ? t('questionnaire.catalog.los_ingresos_cambian_de_un')
    : s.incomeDown
      ? t('questionnaire.catalog.se_espera_que_bajen_los')
      : s.singleEarner
        ? t('questionnaire.catalog.solo_una_persona_del_hogar')
        : null;
const exposed: Reason = (s) => tension(s) ?? shaky(s);
const voluntary: Reason = () => null;

const ownership = localised(
  because(msg('questionnaire.catalog.hace_falta_saber_que_parte')),
);
const wealth = localised(
  because(msg('questionnaire.catalog.todavia_no_sabemos_que_bienes')),
);
const resilience = localised(
  because(msg('questionnaire.catalog.las_cifras_no_dicen_como')),
);
const credit = localised(
  because(msg('questionnaire.catalog.se_usa_credito_para_pagar')),
);
const changes = localised(
  because(msg('questionnaire.catalog.se_esperan_cambios_en_los')),
);

/** A follow-up: asked only when its line of investigation is open. */
const follow = (
  topic: Parameters<Signals['investigate']['has']>[0],
  reason: string,
) => ({
  section: 'Q11' as const,
  detail: because(reason),
  redundant: (s: Signals) => !s.investigate.has(topic),
  required: true,
});

const hasVehicle = (c: Context) => has(c.known('asset_types'), 'vehicle');
function hasSubscriptionIssue(c: Context): boolean {
  const issues = c.known('subs_issues');
  return Array.isArray(issues) && !issues.includes('none');
}
function unsteady(c: Context): boolean {
  return (
    c.known('income_has') === 'yes' &&
    (c.known('income_regularity') === 'irregular' ||
      ['temporary', 'self'].includes(c.known('employment') as string))
  );
}

/* P05.2B: parts of figures already declared. Optional and never added. */
const positive = (value: unknown) => {
  const money = value as { min?: string; max?: string } | undefined;
  return (parseAmount(money?.max ?? money?.min ?? '') ?? 0) > 0;
};
const spendDetail = {
  section: 'Q11' as const,
  detail: ((s) =>
    s.investigate.has('small')
      ? t('questionnaire.catalog.ayuda_a_ver_donde_hay')
      : null) as Reason,
};
const spentOn = (parent: string) => (c: Context) =>
  positive(c.known(`exp_${parent}`));

export const spendParts = localised([
  ['out_amount', msg('questionnaire.catalog.bares_restaurantes_y_salidas')],
  ['delivery_amount', msg('questionnaire.catalog.comida_a_domicilio')],
  ['shopping_amount', msg('questionnaire.catalog.ropa_accesorios_y_lujo')],
  ['tech_amount', msg('questionnaire.catalog.electronica')],
  ['holiday_amount', msg('questionnaire.catalog.vacaciones')],
] as const);
const answeredParts = (ids: readonly string[]) => (c: Context) =>
  spendParts.filter(([id]) => ids.includes(id) && positive(c.known(id)));
const committable = ['shopping_amount', 'tech_amount', 'holiday_amount'];
const everyPart = spendParts.map(([id]) => id);

const spendQuestions: Question[] = localised([
  {
    ...spendDetail,
    id: 'out_amount',
    type: 'money',
    periods: ['monthly', 'weekly'],
    allow: [...all],
    appliesText: msg('questionnaire.catalog.hay_gasto_en_ocio'),
    applies: spentOn('leisure'),
    text: msg('questionnaire.catalog.del_ocio_cuanto_es_en'),
    short: msg('questionnaire.catalog.del_ocio_bares_restaurantes_y'),
    help: msg('questionnaire.catalog.es_parte_de_lo_ya'),
    relevance: msg('questionnaire.catalog.detalle_del_ocio'),
    missing: msg('questionnaire.catalog.el_ocio_se_lee_en'),
  },
  {
    ...spendDetail,
    id: 'out_times',
    type: 'count',
    min: 0,
    max: 100,
    allow: [...all],
    appliesText: msg('questionnaire.catalog.hay_gasto_en_salidas'),
    applies: (c) => positive(c.known('out_amount')),
    text: msg('questionnaire.catalog.cuantas_salidas_son_al_mes'),
    short: msg('questionnaire.catalog.salidas_al_mes'),
    relevance: msg('questionnaire.catalog.permite_calcular_lo_que_supone'),
    missing: msg('questionnaire.catalog.no_se_calculara_el_efecto'),
  },
  {
    ...spendDetail,
    id: 'delivery_amount',
    type: 'money',
    periods: ['monthly', 'weekly'],
    allow: [...all],
    appliesText: msg('questionnaire.catalog.hay_gasto_en_alimentacion'),
    applies: spentOn('food'),
    text: msg('questionnaire.catalog.de_la_alimentacion_cuanto_es'),
    short: msg('questionnaire.catalog.de_la_alimentacion_comida_a'),
    help: msg('questionnaire.catalog.es_parte_de_lo_ya'),
    relevance: msg('questionnaire.catalog.separa_la_comida_basica_de'),
    missing: msg('questionnaire.catalog.la_alimentacion_se_lee_en'),
  },
  {
    ...spendDetail,
    id: 'delivery_times',
    type: 'count',
    min: 0,
    max: 100,
    allow: [...all],
    appliesText: msg('questionnaire.catalog.hay_comida_a_domicilio'),
    applies: (c) => positive(c.known('delivery_amount')),
    text: msg('questionnaire.catalog.cuantos_pedidos_son_al_mes'),
    short: msg('questionnaire.catalog.pedidos_al_mes'),
    relevance: msg('questionnaire.catalog.permite_calcular_lo_que_supone_2'),
    missing: msg('questionnaire.catalog.no_se_calculara_el_efecto_2'),
  },
  {
    ...spendDetail,
    id: 'shopping_amount',
    type: 'money',
    periods: ['monthly', 'annual'],
    allow: [...all],
    appliesText: msg('questionnaire.catalog.hay_otros_gastos'),
    applies: spentOn('other'),
    text: msg('questionnaire.catalog.de_otros_gastos_cuanto_es'),
    short: msg('questionnaire.catalog.de_otros_gastos_ropa_accesorios'),
    relevance: msg('questionnaire.catalog.detalle_de_otros_gastos'),
    missing: msg('questionnaire.catalog.los_otros_gastos_se_leen'),
  },
  {
    ...spendDetail,
    id: 'tech_amount',
    type: 'money',
    periods: ['monthly', 'annual'],
    allow: [...all],
    appliesText: msg('questionnaire.catalog.hay_otros_gastos'),
    applies: spentOn('other'),
    text: msg('questionnaire.catalog.de_otros_gastos_cuanto_es_2'),
    short: msg('questionnaire.catalog.de_otros_gastos_electronica'),
    relevance: msg('questionnaire.catalog.detalle_de_otros_gastos'),
    missing: msg('questionnaire.catalog.los_otros_gastos_se_leen'),
  },
  {
    ...spendDetail,
    id: 'holiday_amount',
    type: 'money',
    periods: ['annual', 'monthly'],
    allow: [...all],
    appliesText: msg('questionnaire.catalog.hay_gastos_anuales'),
    applies: spentOn('annual'),
    text: msg('questionnaire.catalog.de_los_gastos_anuales_cuanto'),
    short: msg('questionnaire.catalog.de_los_gastos_anuales_vacaciones'),
    relevance: msg('questionnaire.catalog.separa_las_vacaciones_de_seguros'),
    missing: msg('questionnaire.catalog.los_gastos_anuales_se_leen'),
  },
  {
    ...spendDetail,
    id: 'spend_committed',
    type: 'multi',
    allow: [...all],
    appliesText: msg(
      'questionnaire.catalog.hay_compras_o_vacaciones_detalladas',
    ),
    applies: (c) => answeredParts(committable)(c).length > 0,
    options: (c) => [
      ...opts(
        ...answeredParts(committable)(c).map(
          ([id, label]): [string, string] => [id, label],
        ),
      ),
      none(t('questionnaire.catalog.ninguno')),
    ],
    text: msg('questionnaire.catalog.alguno_esta_ya_comprometido'),
    short: msg('questionnaire.catalog.ya_comprometido'),
    help: msg('questionnaire.catalog.una_reserva_pagada_una_compra'),
    relevance: msg('questionnaire.catalog.lo_comprometido_no_se_puede'),
    missing: msg('questionnaire.catalog.se_tratara_como_no_comprometido'),
  },
  {
    ...spendDetail,
    id: 'spend_valued',
    type: 'multi',
    allow: [...all],
    appliesText: msg('questionnaire.catalog.hay_algun_gasto_detallado'),
    applies: (c) => answeredParts(everyPart)(c).length > 0,
    options: (c) => [
      ...opts(
        ...answeredParts(everyPart)(c).map(([id, label]): [string, string] => [
          id,
          label,
        ]),
      ),
      none(t('questionnaire.catalog.ninguno')),
    ],
    text: msg('questionnaire.catalog.cuales_quieres_mantener_como_estan'),
    short: msg('questionnaire.catalog.quiero_mantener'),
    relevance: msg('questionnaire.catalog.no_se_propone_recortar_lo'),
    missing: msg('questionnaire.catalog.no_se_conoceran_tus_preferencias'),
  },
]);

export const groupTitles: Partial<Record<GroupId, (c: Context) => string>> =
  localised({
    basics: (c) =>
      household(c)
        ? t('questionnaire.catalog.en_casa_cuanto_gastais_en')
        : t('questionnaire.catalog.cuanto_gastas_en_vivienda_suministros'),
    daily: (c) =>
      household(c)
        ? t('questionnaire.catalog.en_casa_cuanto_gastais_en_2')
        : t('questionnaire.catalog.cuanto_gastas_en_transporte_salud'),
    other: (c) =>
      household(c)
        ? t('questionnaire.catalog.en_casa_cuanto_gastais_en_3')
        : t('questionnaire.catalog.cuanto_gastas_en_otros_conceptos'),
    months: who(
      msg('questionnaire.catalog.cuanto_cobraste_en_los_tres'),
      msg('questionnaire.catalog.cuanto_cobro_x_en_los'),
    ),
    debt: (c) =>
      t(
        'questionnaire.catalog.saldo_y_cuota_de',
        c.instance.label.toLowerCase(),
      ),
    counts: () => t('questionnaire.catalog.cuantas_deudas_de_cada_tipo'),
  });

export const groupHelp: Partial<Record<GroupId, (c: Context) => string>> = {
  basics: (c) => expenseHelp(c),
  daily: (c) => expenseHelp(c),
  other: (c) => expenseHelp(c),
  months: () => t('questionnaire.catalog.importe_neto_despues_de_impuestos'),
};

const frequency = localised(
  opts(
    ['never', msg('questionnaire.catalog.nunca')],
    ['sometimes', msg('common.a_veces')],
    ['often', msg('common.a_menudo')],
    ['always', msg('questionnaire.catalog.casi_siempre')],
  ),
);
const months = localised(
  opts(
    ['under1', msg('questionnaire.catalog.menos_de_un_mes')],
    ['1to3', msg('questionnaire.catalog.entre_uno_y_tres_meses')],
    ['3to6', msg('questionnaire.catalog.entre_tres_y_seis_meses')],
    ['over6', msg('questionnaire.catalog.mas_de_seis_meses')],
  ),
);

export const debtTypes = localised(
  opts(
    ['mortgage', msg('questionnaire.catalog.hipoteca')],
    ['personal_loan', msg('questionnaire.catalog.prestamo_personal')],
    ['credit_card', msg('questionnaire.catalog.tarjeta_de_credito')],
    ['deferred', msg('questionnaire.catalog.compra_a_plazos')],
    [
      'private',
      msg('questionnaire.catalog.prestamo_de_familiares_o_conocidos'),
    ],
    ['other_debt', msg('questionnaire.catalog.otra_deuda')],
  ),
);
export const assetTypes = localised(
  opts(
    ['home', msg('questionnaire.catalog.vivienda_habitual')],
    ['property', msg('questionnaire.catalog.otros_inmuebles')],
    ['vehicle', msg('questionnaire.catalog.vehiculos')],
    ['term_deposit', msg('questionnaire.catalog.depositos_a_plazo')],
    ['funds', msg('questionnaire.catalog.acciones_y_fondos')],
    ['crypto', msg('questionnaire.catalog.criptomonedas')],
    ['other_asset', msg('questionnaire.catalog.otros_bienes_de_valor')],
  ),
);

/** Types of which there may be several with different owners. */
export const countable = ['property', 'vehicle', 'term_deposit', 'other_asset'];

/** Assumed liquidity classes, pending methodological approval. */
export const liquidityClass: Record<
  string,
  'marketable' | 'restricted' | 'illiquid'
> = {
  funds: 'marketable',
  crypto: 'marketable',
  term_deposit: 'restricted',
  home: 'illiquid',
  property: 'illiquid',
  vehicle: 'illiquid',
  other_asset: 'illiquid',
};

export const expenseCategories = localised([
  ['housing', msg('questionnaire.catalog.vivienda_alquiler_o_comunidad_sin')],
  ['utilities', msg('questionnaire.catalog.suministros_luz_agua_gas_internet')],
  ['food', msg('questionnaire.catalog.alimentacion')],
  ['transport', msg('common.transporte')],
  ['health', msg('common.salud')],
  ['education', msg('questionnaire.catalog.educacion')],
  ['care', msg('questionnaire.catalog.cuidado_de_personas_dependientes')],
  ['subscriptions', msg('common.suscripciones')],
  ['leisure', msg('common.ocio')],
  ['other', msg('questionnaire.catalog.otros_gastos_que_no_hayan')],
] as const);

const noDebts = msg('questionnaire.catalog.no_incluyas_cuotas_de_deudas');

function expenseHelp(c: Context): string {
  if (!household(c)) {
    return t('questionnaire.catalog.de_lo_compartido_pon_solo', noDebts);
  }
  return many(c)
    ? t('questionnaire.catalog.solo_lo_que_pagais_en', noDebts)
    : t('questionnaire.catalog.si_no_hay_un_gasto', noDebts);
}

const expenseShort: Record<string, string> = {
  housing: msg('questionnaire.catalog.vivienda_alquiler_o_comunidad_sin_2'),
  utilities: msg('questionnaire.catalog.suministros_luz_agua_gas_internet_2'),
  food: msg('questionnaire.catalog.alimentacion_2'),
  transport: msg('questionnaire.catalog.transporte'),
  health: msg('questionnaire.catalog.salud'),
  education: msg('questionnaire.catalog.educacion_2'),
  care: msg('questionnaire.catalog.cuidado_de_personas_dependientes_2'),
  subscriptions: msg('questionnaire.catalog.suscripciones'),
  leisure: msg('questionnaire.catalog.ocio'),
  other: msg('questionnaire.catalog.otros_gastos_que_no_hayan_2'),
};

/* The name is read inside `text`, never copied here: see `localised()`. */
const expense = (category: (typeof expenseCategories)[number]): Question => {
  const id = category[0];
  return {
    id: `exp_${id}`,
    group: ['housing', 'utilities', 'food'].includes(id)
      ? 'basics'
      : ['transport', 'health', 'education', 'care'].includes(id)
        ? 'daily'
        : 'other',
    short: expenseShort[id]!,
    section: 'Q03',
    type: 'money',
    periods: recurring,
    required: true,
    critical: ['housing', 'utilities', 'food'].includes(id),
    allow: [...withNA],
    text: (c) =>
      household(c)
        ? t('questionnaire.catalog.cuanto_gasta_el_hogar_en', category[1])
        : t('questionnaire.catalog.cuanto_pagas_tu_en', category[1]),
    help: expenseHelp,
    ...(id === 'care' && {
      appliesText: msg('questionnaire.catalog.hay_al_menos_una_persona'),
      applies: hasDependants,
    }),
    relevance: msg('questionnaire.catalog.parte_del_gasto_mensual_y'),
    missing: msg('questionnaire.catalog.el_gasto_total_queda_incompleto'),
  };
};

const debtName = (c: Context) => c.instance.label.toLowerCase();
/** True when someone else could own, owe or pay. */
const others = (c: Context) => many(c) || notAlone(c);
/** Homes and loans are often co-owned even by people who live alone. */
const coOwnable = ['home', 'property', 'mortgage', 'personal_loan'];
const ownerApplies = (c: Context) =>
  others(c) || coOwnable.includes(c.instance.type ?? '');
const ownerText = msg('questionnaire.catalog.hay_otras_personas_en_casa');
const ownerOf = (c: Context, kind: 'debt' | 'asset') =>
  c.known(`${kind}_owner`) as string | undefined;
const sharedItem = (c: Context, kind: 'debt' | 'asset') =>
  isShared(ownerOf(c, kind));
const splitPayment = (c: Context) =>
  ['shared_home', 'shared_outside'].includes(c.known('debt_payer') as string);

const ownerOptions =
  (own: string, shared: string) =>
  (c: Context): Option[] =>
    household(c)
      ? [
          ...c.adults.map((a) => ({
            id: a.key,
            label: a.self
              ? String(own)
              : t('questionnaire.catalog.de', a.label),
          })),
          ...(c.adults.length > 1
            ? [
                {
                  id: 'shared',
                  label: t('questionnaire.catalog.en_el_hogar', shared),
                },
              ]
            : []),
          {
            id: 'shared_outside',
            label: t('questionnaire.catalog.con_alguien_de_fuera', shared),
          },
        ]
      : opts(
          ['a1', t('questionnaire.catalog.solo', String(own).toLowerCase())],
          ['shared', t('questionnaire.catalog.con_otra_persona', shared)],
        );

const payerOptions = (c: Context): Option[] => [
  ...c.adults.map((a) => ({
    id: a.key,
    label: a.self
      ? t('questionnaire.catalog.la_pago_yo')
      : t('questionnaire.catalog.la_paga', a.label),
  })),
  ...(c.adults.length > 1
    ? [
        {
          id: 'shared_home',
          label: t('questionnaire.catalog.entre_varias_personas_del_hogar'),
        },
      ]
    : []),
  {
    id: 'shared_outside',
    label: household(c)
      ? t('questionnaire.catalog.a_medias_con_alguien_de')
      : t('questionnaire.catalog.la_pagamos_entre_varias_personas'),
  },
  { id: 'outside', label: t('questionnaire.catalog.la_paga_otra_persona') },
];

/** The three questions that say which part of a shared item is whose. */
const part = (kind: 'debt' | 'asset'): Question[] => {
  const section = kind === 'debt' ? 'Q04' : 'Q06';
  const what = (c: Context) => c.instance.label.split(' · ')[0]!.toLowerCase();
  const whose = (c: Context) =>
    c.instance.self
      ? t('questionnaire.catalog.te_corresponde')
      : t(
          'questionnaire.catalog.corresponde_a',
          c.instance.label.split(' · ')[1],
        );
  const applies = (c: Context) => sharedItem(c, kind);
  const appliesText = msg(
    'questionnaire.catalog.compartido_por_cada_persona_adulta',
  );
  const missing = msg('questionnaire.catalog.esa_parte_queda_sin_atribuir');
  return [
    {
      id: `${kind}_part_basis`,
      detail: ownership,
      section,
      type: 'single',
      required: true,
      allow: [...all],
      appliesText,
      applies,
      text: (c) =>
        t(
          'questionnaire.catalog.como_quieres_decir_que_parte',
          whose(c),
          what(c),
        ),
      help: msg('questionnaire.catalog.no_se_hace_ningun_reparto'),
      options: opts(
        ['percent', msg('questionnaire.catalog.en_porcentaje')],
        ['amount', msg('questionnaire.catalog.en_euros')],
      ),
      relevance: msg('questionnaire.catalog.parte_economica_de_cada_persona'),
      missing,
    },
    {
      id: `${kind}_part_pct`,
      detail: ownership,
      section,
      type: 'percent',
      max: 100,
      required: true,
      allow: [...all],
      appliesText: msg('questionnaire.catalog.se_conoce_en_porcentaje'),
      applies: (c) => applies(c) && c.known(`${kind}_part_basis`) === 'percent',
      text: (c) =>
        t('questionnaire.catalog.que_porcentaje_de', whose(c), what(c)),
      relevance: msg('questionnaire.catalog.parte_economica_de_cada_persona'),
      missing,
    },
    {
      id: `${kind}_part_amount`,
      detail: ownership,
      section,
      type: 'money',
      required: true,
      allow: [...all],
      appliesText: msg('questionnaire.catalog.se_conoce_en_euros'),
      applies: (c) => applies(c) && c.known(`${kind}_part_basis`) === 'amount',
      text: (c) =>
        t('questionnaire.catalog.cuantos_euros_de', whose(c), what(c)),
      relevance: msg('questionnaire.catalog.parte_economica_de_cada_persona'),
      missing,
    },
  ];
};

export const blocks: Block[] = localised([
  {
    questions: [
      {
        id: 'adults',
        section: 'Q01',
        type: 'count',
        required: true,
        min: 1,
        max: 8,
        allow: ['declined'],
        appliesText: msg('questionnaire.catalog.modos_hogar_y_combinado'),
        applies: household,
        text: (c) =>
          c.mode === 'combined'
            ? t(
                'questionnaire.catalog.contando_contigo_cuantas_personas_adultas',
              )
            : t('questionnaire.catalog.cuantas_personas_adultas_hay_en'),
        help: msg('questionnaire.catalog.no_hacen_falta_nombres'),
        relevance: msg('questionnaire.catalog.define_los_miembros_del_hogar'),
        missing: msg('questionnaire.catalog.solo_se_preguntara_por_una'),
        critical: true,
      },
      {
        id: 'living',
        section: 'Q01',
        type: 'single',
        required: true,
        allow: ['declined'],
        appliesText: msg('questionnaire.catalog.modo_personal_o_una_sola'),
        applies: (c) => c.mode === 'personal' || c.adults.length < 2,
        text: msg('questionnaire.catalog.con_quien_vives'),
        options: opts(
          ['alone', msg('questionnaire.catalog.sin_nadie_mas')],
          ['partner', msg('questionnaire.catalog.con_mi_pareja')],
          ['family', msg('questionnaire.catalog.con_mi_familia')],
          ['flatmates', msg('questionnaire.catalog.en_un_piso_compartido')],
        ),
        relevance: msg('questionnaire.catalog.determina_si_puede_haber_gastos'),
        missing: msg('questionnaire.catalog.no_se_preguntara_por_lo'),
      },
      {
        id: 'dependants',
        section: 'Q01',
        type: 'count',
        required: true,
        min: 0,
        max: 12,
        allow: ['declined'],
        text: (c) =>
          household(c)
            ? t('questionnaire.catalog.cuantas_personas_dependen_del_dinero')
            : t('questionnaire.catalog.cuantas_personas_dependen_de_tu'),
        help: msg('questionnaire.catalog.por_ejemplo_hijas_hijos_o'),
        relevance: msg('questionnaire.catalog.obligaciones_que_no_se_pueden'),
        missing: msg('questionnaire.catalog.no_se_preguntara_por_los'),
        critical: true,
      },
      {
        id: 'dependant_duties',
        detail: because(
          msg('questionnaire.catalog.hay_personas_que_dependen_economicamente'),
        ),
        section: 'Q01',
        type: 'multi',
        required: true,
        allow: ['declined'],
        appliesText: msg('questionnaire.catalog.hay_al_menos_una_persona'),
        applies: hasDependants,
        text: msg('questionnaire.catalog.que_gastos_hay_por_esas'),
        options: [
          ...opts(
            ['childcare', msg('questionnaire.catalog.cuidado_infantil')],
            ['education', msg('questionnaire.catalog.estudios')],
            [
              'care',
              msg('questionnaire.catalog.atencion_a_mayores_o_personas'),
            ],
            [
              'support',
              msg('questionnaire.catalog.pension_o_manutencion_que_se'),
            ],
          ),
          none(msg('questionnaire.catalog.ninguna_de_estas')),
        ],
        relevance: msg('questionnaire.catalog.identifica_obligaciones_fijas'),
        missing: msg(
          'questionnaire.catalog.las_obligaciones_familiares_quedan_sin',
        ),
      },
      {
        id: 'organisation',
        detail: (s) =>
          s.combinedAdults
            ? t('questionnaire.catalog.vamos_a_comparar_tus_cifras')
            : null,
        section: 'Q01',
        type: 'single',
        required: true,
        allow: ['declined', 'not_applicable'],
        appliesText: msg('questionnaire.catalog.no_vive_sin_nadie_mas'),
        applies: (c) => notAlone(c) || many(c),
        text: msg('questionnaire.catalog.como_organizais_el_dinero_en'),
        options: opts(
          ['joint', msg('questionnaire.catalog.todo_en_comun')],
          ['mixed', msg('questionnaire.catalog.una_parte_en_comun_y')],
          ['separate', msg('questionnaire.catalog.cada_cual_lo_suyo')],
        ),
        relevance: msg(
          'questionnaire.catalog.distingue_finanzas_individuales_y_compartidas',
        ),
        missing: msg('questionnaire.catalog.no_se_sabra_cuanto_depende'),
      },
      {
        id: 'shared_duties',
        detail: voluntary,
        section: 'Q01',
        type: 'yesno',
        required: true,
        allow: [...all],
        appliesText: msg('questionnaire.catalog.no_vive_sin_nadie_mas'),
        applies: (c) => notAlone(c) || many(c),
        text: msg('questionnaire.catalog.hay_gastos_o_deudas_a'),
        help: msg('questionnaire.catalog.por_ejemplo_el_alquiler_o'),
        relevance: msg(
          'questionnaire.catalog.responsabilidad_compartida_ante_terceros',
        ),
        missing: msg('questionnaire.catalog.no_se_podra_valorar_la'),
      },
    ],
  },
  {
    repeat: 'adult',
    questions: [
      {
        id: 'employment',
        section: 'Q02',
        type: 'single',
        required: true,
        allow: [...all],
        text: who(
          msg('questionnaire.catalog.cual_es_tu_situacion_laboral'),
          msg('questionnaire.catalog.cual_es_la_situacion_laboral'),
        ),
        options: opts(
          ['permanent', msg('questionnaire.catalog.contrato_indefinido')],
          ['temporary', msg('questionnaire.catalog.contrato_temporal')],
          ['self', msg('questionnaire.catalog.trabajo_por_cuenta_propia')],
          ['unemployed', msg('questionnaire.catalog.en_desempleo')],
          ['retired', msg('questionnaire.catalog.jubilacion')],
          ['student', msg('questionnaire.catalog.estudios')],
          ['other', msg('questionnaire.catalog.otra')],
        ),
        relevance: msg('questionnaire.catalog.estabilidad_de_los_ingresos'),
        missing: msg('questionnaire.catalog.no_se_podra_valorar_la_2'),
      },
      {
        id: 'income_has',
        section: 'Q02',
        type: 'yesno',
        required: true,
        critical: true,
        allow: [...all],
        text: who(
          msg('questionnaire.catalog.tienes_ingresos'),
          msg('questionnaire.catalog.tiene_ingresos_x'),
        ),
        help: msg(
          'questionnaire.catalog.no_incluyas_transferencias_entre_miembros',
        ),
        relevance: msg('questionnaire.catalog.base_de_cualquier_comparacion'),
        missing: msg('questionnaire.catalog.no_se_pueden_comparar_ingresos'),
      },
      {
        id: 'income_sources',
        detail: shaky,
        section: 'Q02',
        type: 'multi',
        required: true,
        allow: [...all],
        appliesText: msg('questionnaire.catalog.la_persona_tiene_ingresos'),
        applies: (c) => c.known('income_has', c.instance.key) === 'yes',
        text: who(
          msg('questionnaire.catalog.de_donde_vienen_tus_ingresos'),
          msg('questionnaire.catalog.de_donde_vienen_los_ingresos'),
        ),
        options: opts(
          ['salary', msg('questionnaire.catalog.nomina')],
          ['business', msg('questionnaire.catalog.negocio_o_actividad_propia')],
          ['pension', msg('questionnaire.catalog.pension')],
          ['benefit', msg('questionnaire.catalog.prestaciones_o_ayudas')],
          ['rental', msg('questionnaire.catalog.alquileres')],
          ['other', msg('questionnaire.catalog.otra_fuente')],
        ),
        relevance: msg('questionnaire.catalog.concentracion_de_ingresos'),
        missing: msg('questionnaire.catalog.no_se_podra_valorar_la_3'),
      },
      {
        id: 'income_regularity',
        section: 'Q02',
        type: 'single',
        required: true,
        critical: true,
        allow: [...all],
        appliesText: msg('questionnaire.catalog.la_persona_tiene_ingresos'),
        applies: (c) => c.known('income_has', c.instance.key) === 'yes',
        text: who(
          msg('questionnaire.catalog.cobras_una_cantidad_parecida_cada'),
          msg('questionnaire.catalog.cobra_x_una_cantidad_parecida'),
        ),
        options: opts(
          ['regular', msg('questionnaire.catalog.si_es_parecida')],
          ['irregular', msg('questionnaire.catalog.no_cambia_bastante')],
        ),
        relevance: msg('questionnaire.catalog.decide_si_basta_un_importe'),
        missing: msg('questionnaire.catalog.no_se_preguntan_importes_y'),
      },
      {
        id: 'income_net',
        section: 'Q02',
        type: 'money',
        periods: salary,
        required: true,
        critical: true,
        allow: [...all],
        appliesText: msg('questionnaire.catalog.ingresos_regulares'),
        applies: (c) =>
          c.known('income_regularity', c.instance.key) === 'regular',
        text: who(
          msg('questionnaire.catalog.cuales_son_tus_ingresos_netos'),
          msg('questionnaire.catalog.cuales_son_los_ingresos_netos'),
        ),
        help: msg('questionnaire.catalog.el_ingreso_principal_tal_como'),
        relevance: msg('questionnaire.catalog.ingreso_mensual_neto'),
        missing: msg('questionnaire.catalog.no_se_pueden_comparar_ingresos'),
      },
      ...[1, 2, 3].map((n): Question => ({
        id: `income_month${n}`,
        group: 'months',
        short: [
          msg('questionnaire.catalog.el_mes_pasado'),
          msg('questionnaire.catalog.hace_dos_meses'),
          msg('questionnaire.catalog.hace_tres_meses'),
        ][n - 1]!,
        section: 'Q02',
        type: 'money',
        required: true,
        critical: true,
        allow: [...all],
        appliesText: msg('questionnaire.catalog.ingresos_irregulares'),
        applies: (c) =>
          c.known('income_regularity', c.instance.key) === 'irregular',
        text: (c) =>
          t(
            'questionnaire.catalog.cuanto',
            c.instance.self
              ? t('common.cobraste')
              : t('questionnaire.catalog.cobro', c.instance.label),
            [
              t('questionnaire.catalog.el_mes_pasado_2'),
              t('questionnaire.catalog.hace_dos_meses_2'),
              t('questionnaire.catalog.hace_tres_meses_2'),
            ][n - 1],
          ),
        help: msg('questionnaire.catalog.importe_neto_despues_de_impuestos'),
        relevance: msg('questionnaire.catalog.variabilidad_de_los_ingresos'),
        missing: msg(
          'questionnaire.catalog.el_ingreso_irregular_queda_incompleto',
        ),
      })),
      {
        id: 'income_year',
        detail: because(
          msg('questionnaire.catalog.los_ingresos_cambian_de_un'),
        ),
        section: 'Q02',
        type: 'money',
        allow: [...all],
        appliesText: msg('questionnaire.catalog.ingresos_irregulares'),
        applies: (c) =>
          c.known('income_regularity', c.instance.key) === 'irregular',
        text: who(
          msg('questionnaire.catalog.cuanto_ingresaste_en_los_ultimos'),
          msg('questionnaire.catalog.cuanto_ingreso_x_en_los'),
        ),
        help: msg('questionnaire.catalog.sirve_para_ver_si_los'),
        relevance: msg(
          'questionnaire.catalog.contexto_historico_de_los_ingresos',
        ),
        missing: msg('questionnaire.catalog.solo_se_conoceran_los_tres'),
      },
      {
        id: 'income_extra',
        section: 'Q02',
        type: 'money',
        periods: recurring,
        allow: [...withNA],
        appliesText: msg('questionnaire.catalog.la_persona_tiene_ingresos'),
        applies: (c) => c.known('income_has', c.instance.key) === 'yes',
        text: who(
          msg('questionnaire.catalog.tienes_algun_otro_ingreso'),
          msg('questionnaire.catalog.tiene_x_algun_otro_ingreso'),
        ),
        help: msg('questionnaire.catalog.solo_lo_que_falte_por'),
        relevance: msg('questionnaire.catalog.ingresos_adicionales'),
        missing: msg('questionnaire.catalog.se_considera_solo_el_ingreso'),
      },
      {
        id: 'income_stability',
        section: 'Q02',
        type: 'single',
        required: true,
        allow: [...all],
        appliesText: msg('questionnaire.catalog.la_persona_tiene_ingresos'),
        applies: (c) => c.known('income_has', c.instance.key) === 'yes',
        text: who(
          msg('questionnaire.catalog.como_valoras_la_estabilidad_de'),
          msg('questionnaire.catalog.como_valoras_la_estabilidad_de_2'),
        ),
        options: opts(
          ['stable', msg('questionnaire.catalog.estables')],
          ['unsure', msg('questionnaire.catalog.con_cierta_incertidumbre')],
          ['unstable', msg('questionnaire.catalog.poco_estables')],
        ),
        relevance: msg(
          'questionnaire.catalog.riesgo_percibido_de_perder_ingresos',
        ),
        missing: msg('questionnaire.catalog.no_se_conocera_la_estabilidad'),
      },
      {
        id: 'income_change',
        section: 'Q02',
        type: 'single',
        required: true,
        allow: [...all],
        text: who(
          msg('questionnaire.catalog.esperas_que_cambien_tus_ingresos'),
          msg('questionnaire.catalog.se_esperan_cambios_en_los_2'),
        ),
        options: opts(
          ['up', msg('questionnaire.catalog.van_a_subir')],
          ['down', msg('questionnaire.catalog.van_a_bajar')],
          ['same', msg('questionnaire.catalog.sin_cambios')],
        ),
        relevance: msg('questionnaire.catalog.cambios_previstos'),
        missing: msg('questionnaire.catalog.no_se_tendran_en_cuenta'),
      },
      {
        id: 'income_change_when',
        detail: changes,
        section: 'Q02',
        type: 'month',
        allow: [...all],
        appliesText: msg('questionnaire.catalog.se_espera_que_los_ingresos'),
        applies: (c) =>
          ['up', 'down'].includes(
            c.known('income_change', c.instance.key) as string,
          ),
        text: msg('questionnaire.catalog.desde_que_mes'),
        relevance: msg('questionnaire.catalog.momento_del_cambio'),
        missing: msg('questionnaire.catalog.no_se_sabra_cuando_ocurre'),
      },
      {
        id: 'income_expected',
        detail: changes,
        section: 'Q02',
        type: 'money',
        periods: salary,
        allow: [...all],
        appliesText: msg('questionnaire.catalog.se_espera_que_los_ingresos'),
        applies: (c) =>
          ['up', 'down'].includes(
            c.known('income_change', c.instance.key) as string,
          ),
        text: who(
          msg('questionnaire.catalog.cuanto_esperas_cobrar_despues_del'),
          msg('questionnaire.catalog.cuanto_se_espera_que_cobre'),
        ),
        help: msg('questionnaire.catalog.importe_neto_despues_de_impuestos_2'),
        relevance: msg(
          'questionnaire.catalog.ingreso_esperado_distinto_del_actual',
        ),
        missing: msg('questionnaire.catalog.no_habra_una_cifra_de'),
      },
    ],
  },
  {
    repeat: 'dependant',
    questions: [
      {
        id: 'dependant_income',
        section: 'Q02',
        type: 'money',
        periods: recurring,
        allow: [...withNA],
        appliesText: msg('questionnaire.catalog.modos_hogar_y_combinado_por'),
        applies: household,
        text: (c) =>
          t(
            'questionnaire.catalog.aporta_algun_dinero_en_casa',
            c.instance.label,
          ),
        help: msg('questionnaire.catalog.por_ejemplo_una_pension'),
        relevance: msg('questionnaire.catalog.ingresos_del_hogar'),
        missing: msg('questionnaire.catalog.no_se_suma_ningun_ingreso'),
      },
    ],
  },
  {
    questions: [
      ...expenseCategories.map(expense),
      {
        id: 'exp_annual',
        group: 'other',
        short: msg(
          'questionnaire.catalog.anuales_o_imprevistos_seguros_impuestos',
        ),
        section: 'Q03',
        type: 'money',
        periods: ['annual', 'quarterly', 'monthly'],
        required: true,
        allow: [...withNA],
        breakdown: [
          { id: 'insurance', label: msg('questionnaire.catalog.seguros') },
          { id: 'taxes', label: msg('questionnaire.catalog.impuestos') },
          { id: 'repairs', label: msg('questionnaire.catalog.reparaciones') },
          { id: 'holidays', label: msg('questionnaire.catalog.vacaciones') },
          {
            id: 'rest',
            label: msg('questionnaire.catalog.otros_gastos_no_mensuales'),
          },
        ],
        text: (c) =>
          household(c)
            ? t('questionnaire.catalog.cuanto_paga_el_hogar_en')
            : t('questionnaire.catalog.cuanto_pagas_en_gastos_anuales'),
        help: msg(
          'questionnaire.catalog.seguros_impuestos_reparaciones_o_vacaciones',
          noDebts,
        ),
        relevance: msg('questionnaire.catalog.gastos_que_suelen_olvidarse_en'),
        missing: msg('questionnaire.catalog.el_gasto_real_puede_ser'),
      },
      {
        id: 'exp_essential',
        section: 'Q03',
        type: 'multi',
        text: msg('questionnaire.catalog.cuales_de_estos_gastos_son'),
        help: msg('questionnaire.catalog.lo_decides_tu'),
        options: (c) => [
          ...expenseCategories
            .filter(([id]) => id !== 'care' || hasDependants(c))
            .map(([id, name]) => ({
              id,
              label:
                name.charAt(0).toUpperCase() + name.slice(1).split(' (')[0]!,
            })),
          none(t('questionnaire.catalog.ninguno')),
        ],
        relevance: msg('questionnaire.catalog.separa_gasto_esencial_del_resto'),
        missing: msg('questionnaire.catalog.no_se_calcula_la_cobertura'),
      },
    ],
  },
  {
    repeat: 'adult',
    questions: [
      {
        id: 'exp_personal',
        section: 'Q03',
        type: 'money',
        periods: recurring,
        required: true,
        critical: true,
        allow: [...all],
        appliesText: msg('questionnaire.catalog.hogar_o_combinado_con_dos'),
        applies: many,
        text: who(
          msg('questionnaire.catalog.cuanto_gastas_al_mes_en'),
          msg('questionnaire.catalog.cuanto_gasta_x_en_cosas'),
        ),
        help: msg('questionnaire.catalog.lo_que_no_sea_gasto', noDebts),
        relevance: msg('questionnaire.catalog.separa_lo_personal_de_lo'),
        missing: msg('questionnaire.catalog.el_gasto_del_hogar_queda'),
      },
      {
        id: 'exp_personal_essential',
        section: 'Q03',
        type: 'money',
        periods: recurring,
        allow: [...all],
        appliesText: msg('questionnaire.catalog.hogar_o_combinado_con_dos'),
        applies: many,
        text: who(
          msg('questionnaire.catalog.de_tus_gastos_personales_cuanto'),
          msg('questionnaire.catalog.de_los_gastos_de_x'),
        ),
        relevance: msg('questionnaire.catalog.separa_gasto_esencial_del_resto'),
        missing: msg('questionnaire.catalog.no_se_calcula_la_cobertura'),
      },
    ],
  },
  {
    questions: [
      {
        id: 'exp_contribution',
        section: 'Q03',
        type: 'money',
        periods: recurring,
        required: true,
        critical: true,
        allow: [...all],
        appliesText: msg('questionnaire.catalog.combinado_con_dos_o_mas'),
        applies: (c) => c.mode === 'combined' && many(c),
        text: msg('questionnaire.catalog.cuanto_aportas_tu_a_los'),
        help: msg('questionnaire.catalog.el_importe_que_aportas_realmente'),
        relevance: msg('questionnaire.catalog.gasto_individual_sin_suponer_un'),
        missing: msg('questionnaire.catalog.no_se_puede_calcular_tu'),
      },
      {
        id: 'debt_types',
        section: 'Q04',
        type: 'multi',
        required: true,
        critical: true,
        allow: [...all],
        text: (c) =>
          household(c)
            ? t('questionnaire.catalog.que_deudas_pendientes_hay_en')
            : t('questionnaire.catalog.que_deudas_pendientes_tienes'),
        help: msg('questionnaire.catalog.cuenta_tambien_lo_que_debas'),
        options: [...debtTypes, none(msg('questionnaire.catalog.ninguna'))],
        relevance: msg('questionnaire.catalog.obligaciones_de_pago'),
        missing: msg('questionnaire.catalog.las_deudas_quedan_sin_conocer'),
      },
      ...debtTypes.map((type): Question => ({
        id: `debt_count_${type.id}`,
        group: 'counts',
        get short() {
          return type.label;
        },
        section: 'Q04',
        type: 'count',
        required: true,
        min: 1,
        max: 6,
        allow: ['declined'],
        appliesText: msg(
          'questionnaire.catalog.se_ha_marcado',
          later(() => type.label),
        ),
        applies: (c) => has(c.known('debt_types'), type.id),
        text: msg(
          'questionnaire.catalog.cuantas_deudas_de_este_tipo',
          later(() => type.label.toLowerCase()),
        ),
        relevance: msg(
          'questionnaire.catalog.distingue_deudas_individuales_y_compartidas',
        ),
        missing: msg('questionnaire.catalog.se_preguntara_por_una_sola'),
      })),
    ],
  },
  {
    repeat: 'debt',
    questions: [
      {
        id: 'debt_balance',
        group: 'debt',
        short: msg('questionnaire.catalog.importe_pendiente'),
        section: 'Q04',
        type: 'money',
        required: true,
        critical: true,
        allow: [...all],
        text: (c) =>
          t('questionnaire.catalog.cual_es_el_importe_pendiente', debtName(c)),
        relevance: msg('questionnaire.catalog.pasivo_pendiente'),
        missing: msg(
          'questionnaire.catalog.el_endeudamiento_total_queda_incompleto',
        ),
      },
      {
        id: 'debt_payment',
        group: 'debt',
        short: msg('questionnaire.catalog.cuota_completa_0_si_ahora'),
        section: 'Q04',
        type: 'money',
        periods: ['monthly', 'quarterly', 'annual'],
        required: true,
        critical: true,
        allow: [...all],
        text: (c) =>
          t('questionnaire.catalog.cual_es_la_cuota_de', debtName(c)),
        help: msg('questionnaire.catalog.la_cuota_entera_si_ahora'),
        relevance: msg('questionnaire.catalog.carga_mensual_de_la_deuda'),
        missing: msg('questionnaire.catalog.no_se_conocera_la_carga'),
      },
      {
        id: 'debt_rate',
        short: msg('questionnaire.catalog.tae_el_coste_anual'),
        detail: because(msg('questionnaire.catalog.hay_deudas_y_el_interes')),
        section: 'Q04',
        type: 'percent',
        allow: [...all],
        text: (c) =>
          t('questionnaire.catalog.que_interes_tae_tiene', debtName(c)),
        help: msg('questionnaire.catalog.la_tae_indica_el_coste'),
        relevance: msg('questionnaire.catalog.coste_del_credito'),
        missing: msg('questionnaire.catalog.no_se_podra_valorar_lo'),
      },
      {
        id: 'debt_owner',
        short: msg('questionnaire.catalog.a_nombre_de_quien_esta'),
        detail: ownership,
        section: 'Q04',
        type: 'single',
        required: true,
        critical: true,
        allow: [...all],
        appliesText: ownerText,
        applies: ownerApplies,
        text: (c) =>
          t('questionnaire.catalog.a_nombre_de_quien_esta_2', debtName(c)),
        help: msg('questionnaire.catalog.quien_tiene_que_responder_si'),
        options: ownerOptions(
          msg('questionnaire.catalog.tuya'),
          msg('questionnaire.catalog.compartida'),
        ),
        relevance: msg('questionnaire.catalog.responsabilidad_legal'),
        missing: msg('questionnaire.catalog.no_se_asigna_a_nadie'),
      },
      {
        id: 'debt_liable',
        short: msg('questionnaire.catalog.quien_responde_en_casa'),
        detail: ownership,
        section: 'Q04',
        type: 'multi',
        required: true,
        allow: [...all],
        appliesText: msg(
          'questionnaire.catalog.hogar_con_varias_personas_adultas',
        ),
        applies: (c) =>
          many(c) &&
          (ownerOf(c, 'debt') === 'shared_outside' ||
            (ownerOf(c, 'debt') === 'shared' && c.adults.length > 2)),
        text: (c) =>
          t(
            'questionnaire.catalog.que_personas_del_hogar_responden',
            debtName(c),
          ),
        options: (c) =>
          c.adults.map((a) => ({
            id: a.key,
            label: a.self ? t('questionnaire.catalog.tu') : a.label,
          })),
        relevance: msg(
          'questionnaire.catalog.responsabilidad_legal_de_cada_persona',
        ),
        missing: msg('questionnaire.catalog.no_se_sabra_a_quien'),
      },
      {
        id: 'debt_payer',
        short: msg('questionnaire.catalog.quien_paga_la_cuota'),
        section: 'Q04',
        type: 'single',
        required: true,
        critical: true,
        allow: [...all],
        appliesText: ownerText,
        applies: ownerApplies,
        text: (c) =>
          t(
            'questionnaire.catalog.quien_paga_habitualmente_la_cuota',
            debtName(c),
          ),
        help: msg('questionnaire.catalog.puede_ser_otra_persona_distinta'),
        options: payerOptions,
        relevance: msg('questionnaire.catalog.carga_mensual_de_cada_persona'),
        missing: msg('questionnaire.catalog.no_se_sabra_quien_soporta'),
      },
      {
        id: 'debt_share',
        section: 'Q04',
        type: 'money',
        periods: monthly,
        required: true,
        critical: true,
        allow: [...all],
        appliesText: msg('questionnaire.catalog.la_cuota_se_paga_entre'),
        applies: (c) => c.mode !== 'household' && splitPayment(c),
        text: msg('questionnaire.catalog.cuanto_pagas_tu_de_esa'),
        help: msg('questionnaire.catalog.no_se_presupone_un_reparto'),
        relevance: msg('questionnaire.catalog.tu_carga_individual'),
        missing: msg('questionnaire.catalog.tu_carga_de_deuda_queda'),
      },
      {
        id: 'card_payment',
        short: msg('questionnaire.catalog.como_pagas_la_tarjeta'),
        section: 'Q04',
        type: 'single',
        required: true,
        allow: [...all],
        appliesText: msg('questionnaire.catalog.la_deuda_es_una_tarjeta'),
        applies: (c) => c.instance.type === 'credit_card',
        text: msg('questionnaire.catalog.como_pagas_normalmente_esta_tarjeta'),
        options: opts(
          ['full', msg('questionnaire.catalog.todo_el_saldo_cada_mes')],
          ['partial', msg('questionnaire.catalog.una_parte')],
          ['minimum', msg('questionnaire.catalog.solo_el_minimo')],
        ),
        relevance: msg('questionnaire.catalog.deuda_revolvente'),
        missing: msg('questionnaire.catalog.no_se_sabra_si_la'),
      },
      {
        id: 'debt_arrears',
        short: msg('questionnaire.catalog.hay_algun_pago_atrasado'),
        section: 'Q04',
        type: 'yesno',
        required: true,
        critical: true,
        allow: [...all],
        text: (c) =>
          t('questionnaire.catalog.hay_algun_pago_atrasado_en', debtName(c)),
        relevance: msg('questionnaire.catalog.impagos'),
        missing: msg('questionnaire.catalog.no_se_podra_saber_si'),
      },
    ],
  },
  {
    repeat: 'debtShare',
    questions: [
      ...part('debt'),
      {
        id: 'debt_pays',
        section: 'Q04',
        type: 'money',
        periods: monthly,
        required: true,
        allow: [...all],
        appliesText: msg('questionnaire.catalog.la_cuota_se_paga_entre_2'),
        applies: (c) => household(c) && !c.instance.self && splitPayment(c),
        text: (c) =>
          t(
            'questionnaire.catalog.cuanto_paga_al_mes_de',
            c.instance.label.split(' · ')[1],
            c.instance.label.split(' · ')[0]!.toLowerCase(),
          ),
        relevance: msg('questionnaire.catalog.carga_de_cada_persona'),
        missing: msg('questionnaire.catalog.la_cuota_que_asume_el'),
      },
    ],
  },
  {
    questions: [
      {
        id: 'other_liabilities',
        section: 'Q04',
        type: 'money',
        required: true,
        allow: [...all],
        text: msg(
          'questionnaire.catalog.tienes_otros_importes_pendientes_como',
        ),
        help: msg('questionnaire.catalog.lo_que_falte_por_contar'),
        relevance: msg('questionnaire.catalog.pasivo_no_financiero'),
        missing: msg(
          'questionnaire.catalog.puede_haber_obligaciones_sin_contar',
        ),
      },
      {
        id: 'other_liabilities_own',
        section: 'Q04',
        type: 'money',
        required: true,
        allow: [...all],
        appliesText: msg(
          'questionnaire.catalog.combinado_con_varias_personas_adultas',
        ),
        applies: (c) => {
          const total = c.known('other_liabilities');
          return (
            c.mode === 'combined' &&
            many(c) &&
            typeof total === 'object' &&
            !Array.isArray(total) &&
            parseAmount(total.min) !== 0
          );
        },
        text: msg('questionnaire.catalog.de_eso_cuanto_debes_tu'),
        relevance: msg('questionnaire.catalog.pasivo_individual'),
        missing: msg(
          'questionnaire.catalog.tu_patrimonio_neto_queda_incompleto',
        ),
      },
      {
        id: 'other_overdue',
        section: 'Q04',
        type: 'yesno',
        required: true,
        critical: true,
        allow: [...all],
        text: (c) =>
          household(c)
            ? t('questionnaire.catalog.hay_en_casa_algun_impuesto')
            : t('questionnaire.catalog.tienes_algun_impuesto_o_recibo'),
        help: msg('questionnaire.catalog.uno_cuyo_plazo_ya_ha'),
        relevance: msg('questionnaire.catalog.distingue_lo_atrasado_de_lo'),
        missing: msg('questionnaire.catalog.no_se_sabra_si_hay'),
      },
      {
        id: 'other_overdue_amount',
        section: 'Q04',
        type: 'money',
        required: true,
        allow: [...all],
        appliesText: msg('questionnaire.catalog.hay_algun_impuesto_o_recibo'),
        applies: (c) => c.known('other_overdue') === 'yes',
        text: msg('questionnaire.catalog.cuanto_suma_lo_vencido'),
        help: msg('questionnaire.catalog.es_parte_de_lo_que'),
        relevance: msg('questionnaire.catalog.importe_atrasado'),
        missing: msg('questionnaire.catalog.no_se_conocera_cuanto_esta'),
      },
      {
        id: 'credit_essentials',
        section: 'Q04',
        type: 'single',
        required: true,
        allow: [...all],
        text: msg('questionnaire.catalog.recurres_al_credito_para_pagar'),
        options: opts(
          ['never', msg('questionnaire.catalog.nunca')],
          ['sometimes', msg('questionnaire.catalog.alguna_vez')],
          ['often', msg('questionnaire.catalog.varias_veces_al_ano')],
          ['monthly', msg('questionnaire.catalog.casi_todos_los_meses')],
        ),
        relevance: msg('questionnaire.catalog.senal_de_que_el_presupuesto'),
        missing: msg('questionnaire.catalog.no_se_detectara_el_uso'),
        critical: true,
      },
      {
        id: 'credit_amount',
        detail: credit,
        section: 'Q04',
        type: 'money',
        periods: monthly,
        required: true,
        allow: [...all],
        appliesText: msg(
          'questionnaire.catalog.usa_credito_para_gastos_basicos',
        ),
        applies: (c) =>
          ['sometimes', 'often', 'monthly'].includes(
            c.known('credit_essentials') as string,
          ),
        text: msg('questionnaire.catalog.el_mes_que_pasa_cuanto'),
        relevance: msg('questionnaire.catalog.tamano_del_descuadre'),
        missing: msg('questionnaire.catalog.no_se_conocera_cuanto_falta'),
      },
      {
        id: 'credit_cause',
        detail: credit,
        section: 'Q04',
        type: 'multi',
        required: true,
        allow: [...all],
        appliesText: msg(
          'questionnaire.catalog.usa_credito_para_gastos_basicos',
        ),
        applies: (c) =>
          ['sometimes', 'often', 'monthly'].includes(
            c.known('credit_essentials') as string,
          ),
        text: msg('questionnaire.catalog.cual_suele_ser_el_motivo'),
        options: opts(
          ['income', msg('questionnaire.catalog.los_ingresos_no_alcanzan')],
          ['irregular', msg('questionnaire.catalog.los_ingresos_cambian')],
          ['unexpected', msg('questionnaire.catalog.gastos_imprevistos')],
          ['timing', msg('questionnaire.catalog.las_fechas_de_cobro_y')],
          ['spending', msg('questionnaire.catalog.gasto_mas_de_lo_previsto')],
        ),
        relevance: msg('questionnaire.catalog.origen_del_descuadre'),
        missing: msg('questionnaire.catalog.no_se_conocera_la_causa'),
      },
      {
        id: 'cash',
        section: 'Q05',
        type: 'money',
        required: true,
        critical: true,
        allow: [...all],
        text: (c) =>
          household(c)
            ? t('questionnaire.catalog.entre_todos_cuanto_dinero_hay')
            : t('questionnaire.catalog.cuanto_dinero_tienes_en_cuentas'),
        help: msg('questionnaire.catalog.sin_contar_depositos_a_plazo'),
        relevance: msg('questionnaire.catalog.liquidez_inmediata'),
        missing: msg('questionnaire.catalog.no_se_podra_valorar_la_4'),
      },
      {
        id: 'cash_own',
        section: 'Q05',
        type: 'money',
        required: true,
        allow: [...all],
        appliesText: msg('questionnaire.catalog.combinado_con_dos_o_mas'),
        applies: (c) => c.mode === 'combined' && many(c),
        text: msg('questionnaire.catalog.de_esa_cantidad_cuanto_es'),
        relevance: msg('questionnaire.catalog.liquidez_individual'),
        missing: msg('questionnaire.catalog.no_se_conocera_tu_liquidez'),
      },
      {
        id: 'cash_joint',
        section: 'Q05',
        type: 'money',
        allow: [...all],
        appliesText: msg(
          'questionnaire.catalog.combinado_con_varias_personas_adultas_2',
        ),
        applies: (c) =>
          c.mode === 'combined'
            ? many(c)
            : c.mode === 'personal' && notAlone(c),
        text: (c) =>
          c.mode === 'combined'
            ? t('questionnaire.catalog.de_esa_cantidad_cuanto_esta')
            : t('questionnaire.catalog.aparte_cuanto_hay_en_cuentas'),
        help: msg('questionnaire.catalog.no_se_asigna_a_nadie_2'),
        relevance: msg(
          'questionnaire.catalog.dinero_accesible_pero_compartido',
        ),
        missing: msg('questionnaire.catalog.no_se_distinguira_el_dinero'),
      },
      {
        id: 'saving_monthly',
        section: 'Q05',
        type: 'money',
        periods: monthly,
        required: true,
        allow: [...all],
        text: (c) =>
          household(c)
            ? t('questionnaire.catalog.cuanto_ahorra_el_hogar_en')
            : t('questionnaire.catalog.cuanto_ahorras_en_un_mes'),
        help: msg('questionnaire.catalog.un_mes_habitual_sin_seguros'),
        relevance: msg('questionnaire.catalog.capacidad_de_ahorro_declarada'),
        missing: msg('questionnaire.catalog.no_se_podra_contrastar_el'),
      },
      {
        id: 'saving_own',
        section: 'Q05',
        type: 'money',
        periods: monthly,
        required: true,
        allow: [...all],
        appliesText: msg('questionnaire.catalog.combinado_con_dos_o_mas'),
        applies: (c) => c.mode === 'combined' && many(c),
        text: msg('questionnaire.catalog.de_ese_ahorro_mensual_cuanto'),
        relevance: msg('questionnaire.catalog.ahorro_individual'),
        missing: msg('questionnaire.catalog.no_se_conocera_tu_ahorro'),
      },
      {
        id: 'reserve',
        detail: exposed,
        section: 'Q05',
        type: 'money',
        required: true,
        allow: [...all],
        text: msg('questionnaire.catalog.de_ese_dinero_cuanto_esta'),
        relevance: msg(
          'questionnaire.catalog.colchon_separado_del_gasto_corriente',
        ),
        missing: msg('questionnaire.catalog.no_se_distinguira_el_colchon'),
      },
      {
        id: 'unexpected_cover',
        detail: exposed,
        section: 'Q05',
        type: 'money',
        required: true,
        allow: [...all],
        text: msg('questionnaire.catalog.ante_un_imprevisto_hoy_hasta'),
        help: msg('questionnaire.catalog.si_no_podrias_pagar_nada'),
        relevance: msg('questionnaire.catalog.respuesta_ante_imprevistos'),
        missing: msg('questionnaire.catalog.no_se_podra_valorar_la_5'),
      },
      {
        id: 'restricted',
        section: 'Q05',
        type: 'yesno',
        required: true,
        allow: [...all],
        text: msg('questionnaire.catalog.hay_parte_de_ese_dinero'),
        help: msg('questionnaire.catalog.por_ejemplo_dinero_bloqueado_o'),
        relevance: msg('questionnaire.catalog.disponibilidad_real_del_ahorro'),
        missing: msg('questionnaire.catalog.se_desconoce_si_todo_el'),
      },
      {
        id: 'restricted_amount',
        section: 'Q05',
        type: 'money',
        required: true,
        allow: [...all],
        appliesText: msg('questionnaire.catalog.hay_ahorro_no_disponible'),
        applies: (c) => c.known('restricted') === 'yes',
        text: msg('questionnaire.catalog.cuanto_dinero_no_esta_disponible'),
        relevance: msg('questionnaire.catalog.liquidez_efectiva'),
        missing: msg('questionnaire.catalog.la_liquidez_disponible_queda_sin'),
      },
      {
        id: 'restricted_own',
        section: 'Q05',
        type: 'money',
        required: true,
        allow: [...all],
        appliesText: msg(
          'questionnaire.catalog.combinado_con_varias_personas_adultas_3',
        ),
        applies: (c) =>
          c.mode === 'combined' && many(c) && c.known('restricted') === 'yes',
        text: msg('questionnaire.catalog.cuanto_de_lo_no_disponible'),
        relevance: msg('questionnaire.catalog.liquidez_individual'),
        missing: msg('questionnaire.catalog.no_se_conocera_tu_dinero'),
      },
      {
        id: 'asset_types',
        detail: wealth,
        section: 'Q06',
        type: 'multi',
        required: true,
        allow: [...all],
        text: (c) =>
          household(c)
            ? t('questionnaire.catalog.que_bienes_o_inversiones_hay')
            : t('questionnaire.catalog.que_bienes_o_inversiones_tienes'),
        help: msg('questionnaire.catalog.el_dinero_en_cuentas_ya'),
        options: [...assetTypes, none(msg('questionnaire.catalog.ninguno'))],
        relevance: msg(
          'questionnaire.catalog.patrimonio_separando_lo_liquido_de',
        ),
        missing: msg('questionnaire.catalog.el_patrimonio_queda_sin_conocer'),
      },
      ...assetTypes
        .filter((t) => countable.includes(t.id))
        .map((type): Question => ({
          id: `asset_count_${type.id}`,
          detail: wealth,
          section: 'Q06',
          type: 'count',
          min: 1,
          max: 6,
          appliesText: msg(
            'questionnaire.catalog.se_ha_marcado_y_hay',
            later(() => type.label),
          ),
          applies: (c) => others(c) && has(c.known('asset_types'), type.id),
          text: msg(
            'questionnaire.catalog.cuantos_hay_de_este_tipo',
            later(() => type.label.toLowerCase()),
          ),
          help: msg('questionnaire.catalog.util_si_son_de_personas'),
          relevance: msg('questionnaire.catalog.permite_titulares_distintos'),
          missing: msg('questionnaire.catalog.se_preguntara_por_uno_solo'),
        })),
    ],
  },
  {
    repeat: 'asset',
    questions: [
      {
        id: 'asset_value',
        short: msg('questionnaire.catalog.valor_aproximado'),
        detail: wealth,
        section: 'Q06',
        type: 'money',
        required: true,
        allow: [...all],
        text: (c) =>
          t('questionnaire.catalog.cual_es_el_valor_aproximado', debtName(c)),
        help: msg('questionnaire.catalog.el_valor_completo_aunque_sea'),
        relevance: msg('questionnaire.catalog.activo_del_patrimonio'),
        missing: msg('questionnaire.catalog.el_patrimonio_queda_incompleto'),
      },
      {
        id: 'asset_owner',
        short: msg('questionnaire.catalog.a_nombre_de_quien_esta_3'),
        detail: ownership,
        section: 'Q06',
        type: 'single',
        required: true,
        allow: [...all],
        appliesText: ownerText,
        applies: ownerApplies,
        text: (c) =>
          t('questionnaire.catalog.a_nombre_de_quien_esta_4', debtName(c)),
        options: ownerOptions(
          msg('questionnaire.catalog.tuyo'),
          msg('questionnaire.catalog.compartido'),
        ),
        relevance: msg('questionnaire.catalog.titularidad_legal'),
        missing: msg('questionnaire.catalog.no_se_asigna_a_nadie'),
      },
    ],
  },
  { repeat: 'assetShare', questions: part('asset') },
  {
    questions: [
      ...(
        [
          [
            'impulse',
            msg('questionnaire.catalog.con_que_frecuencia_haces_compras'),
            msg('questionnaire.catalog.gasto_no_planificado'),
          ],
          [
            'unneeded',
            msg('questionnaire.catalog.con_que_frecuencia_compras_algo'),
            msg('questionnaire.catalog.gasto_prescindible'),
          ],
          [
            'overspend',
            msg('questionnaire.catalog.con_que_frecuencia_tus_gastos'),
            msg('questionnaire.catalog.gasto_por_encima_del_ingreso'),
          ],
          [
            'avoidance',
            msg('questionnaire.catalog.con_que_frecuencia_pospones_revisar'),
            msg('questionnaire.catalog.evitacion_financiera'),
          ],
        ] as const
      ).map(([id, text, relevance]): Question => ({
        id,
        section: 'Q07',
        // Spending more than is earned is already a figure when all is known.
        ...(id === 'overspend'
          ? {
              redundant: (s) => !s.marginUnknown,
              detail: because(
                msg(
                  'questionnaire.catalog.faltan_datos_para_comparar_ingresos',
                ),
              ),
            }
          : { detail: tension }),
        type: 'single',
        required: true,
        allow: [...all],
        options: frequency,
        text,
        relevance,
        missing: msg('questionnaire.catalog.no_se_valorara_este_habito'),
      })),
      {
        id: 'hidden',
        detail: tension,
        section: 'Q07',
        type: 'single',
        required: true,
        allow: [...all],
        options: frequency,
        appliesText: msg('questionnaire.catalog.no_vive_sin_nadie_mas'),
        applies: (c) => notAlone(c) || many(c),
        text: msg('questionnaire.catalog.hay_compras_o_deudas_tuyas'),
        help: msg('questionnaire.catalog.solo_sobre_ti_quien_mire'),
        relevance: msg(
          'questionnaire.catalog.obligaciones_ocultas_que_afectan_al',
        ),
        missing: msg('questionnaire.catalog.no_se_valorara_este_habito'),
      },
      {
        id: 'budget',
        detail: tension,
        section: 'Q07',
        type: 'single',
        required: true,
        allow: [...all],
        text: msg('questionnaire.catalog.sigues_un_presupuesto'),
        options: opts(
          ['yes', msg('questionnaire.catalog.si_y_lo_cumplo')],
          ['partly', msg('common.a_medias')],
          ['no', msg('questionnaire.catalog.no_tengo')],
        ),
        relevance: msg('questionnaire.catalog.planificacion_del_gasto'),
        missing: msg('questionnaire.catalog.no_se_valorara_la_planificacion'),
      },
      {
        id: 'credit_compare',
        detail: tension,
        section: 'Q07',
        type: 'single',
        required: true,
        allow: [...withNA],
        appliesText: msg('questionnaire.catalog.hay_alguna_deuda'),
        applies: (c) => debtTypes.some((t) => has(c.known('debt_types'), t.id)),
        text: msg('questionnaire.catalog.antes_de_pedir_credito_comparas'),
        options: opts(
          ['always', msg('questionnaire.catalog.siempre')],
          ['sometimes', msg('common.a_veces')],
          ['never', msg('common.no')],
        ),
        relevance: msg('questionnaire.catalog.forma_de_decidir_sobre_el'),
        missing: msg('questionnaire.catalog.no_se_valorara_este_habito'),
      },
      {
        id: 'loss_months',
        detail: resilience,
        section: 'Q08',
        type: 'single',
        required: true,
        critical: true,
        allow: [...all],
        text: (c) =>
          household(c)
            ? t('questionnaire.catalog.sin_ingresos_cuanto_tiempo_podria')
            : t('questionnaire.catalog.sin_ingresos_cuanto_tiempo_podrias'),
        options: months,
        relevance: msg('questionnaire.catalog.resistencia_ante_la_perdida_de'),
        missing: msg('questionnaire.catalog.no_se_conocera_la_resistencia'),
      },
      {
        id: 'drop30',
        detail: resilience,
        section: 'Q08',
        type: 'single',
        required: true,
        critical: true,
        allow: [...all],
        text: msg('questionnaire.catalog.si_los_ingresos_bajaran_un'),
        options: opts(
          ['fine', msg('questionnaire.catalog.se_podria_pagar_todo')],
          ['cut', msg('questionnaire.catalog.habria_que_recortar_gastos_no')],
          [
            'essentials',
            msg('questionnaire.catalog.costaria_pagar_gastos_basicos'),
          ],
          ['debts', msg('questionnaire.catalog.no_se_podrian_pagar_las')],
        ),
        relevance: msg('questionnaire.catalog.escenario_adverso'),
        missing: msg('questionnaire.catalog.no_se_valorara_el_escenario'),
      },
      {
        id: 'drop30_first',
        detail: because(msg('questionnaire.catalog.con_un_30_menos_costaria')),
        section: 'Q08',
        type: 'multi',
        required: true,
        allow: [...all],
        appliesText: msg('questionnaire.catalog.con_un_30_menos_costaria_2'),
        applies: (c) =>
          ['essentials', 'debts'].includes(c.known('drop30') as string),
        text: msg('questionnaire.catalog.que_pagos_costaria_mas_mantener'),
        options: opts(
          ['housing', msg('questionnaire.catalog.vivienda')],
          ['utilities', msg('questionnaire.catalog.suministros')],
          ['food', msg('questionnaire.catalog.alimentacion_2')],
          ['debts', msg('questionnaire.catalog.deudas')],
          ['dependants', msg('questionnaire.catalog.cuidado_de_dependientes')],
          ['other', msg('questionnaire.catalog.otros')],
        ),
        relevance: msg('questionnaire.catalog.obligaciones_en_riesgo'),
        missing: msg('questionnaire.catalog.no_se_sabra_que_pagos'),
      },
      {
        id: 'support',
        detail: exposed,
        section: 'Q08',
        type: 'yesno',
        required: true,
        allow: [...all],
        text: msg('questionnaire.catalog.en_una_emergencia_alguien_podria'),
        relevance: msg('questionnaire.catalog.apoyo_externo'),
        missing: msg('questionnaire.catalog.no_se_tendra_en_cuenta'),
      },
      {
        id: 'surprises',
        detail: exposed,
        section: 'Q08',
        type: 'single',
        required: true,
        allow: [...all],
        text: msg('questionnaire.catalog.en_el_ultimo_ano_cuantos'),
        options: opts(
          ['none', msg('questionnaire.catalog.ninguno')],
          ['one', msg('questionnaire.catalog.uno')],
          ['several', msg('questionnaire.catalog.varios')],
        ),
        relevance: msg('questionnaire.catalog.frecuencia_de_imprevistos'),
        missing: msg('questionnaire.catalog.no_se_conocera_la_frecuencia'),
      },
      {
        id: 'distress',
        detail: tension,
        section: 'Q08',
        type: 'multi',
        allow: [...all],
        text: msg('questionnaire.catalog.hay_en_marcha_alguna_de'),
        help: (c) =>
          household(c)
            ? t('questionnaire.catalog.es_opcional_lo_que_marques')
            : t('questionnaire.catalog.es_opcional'),
        options: [
          ...opts(
            ['embargo', msg('questionnaire.catalog.un_embargo')],
            [
              'eviction',
              msg('questionnaire.catalog.un_desahucio_una_ejecucion_o'),
            ],
            [
              'insolvency',
              msg('questionnaire.catalog.un_concurso_o_una_exoneracion'),
            ],
          ),
          none(msg('questionnaire.catalog.ninguna')),
        ],
        relevance: msg(
          'questionnaire.catalog.situaciones_graves_que_requieren_ayuda',
        ),
        missing: msg('questionnaire.catalog.no_se_tendran_en_cuenta_2'),
      },
      {
        id: 'one_payer',
        detail: shaky,
        section: 'Q08',
        type: 'yesno',
        required: true,
        allow: [...all],
        appliesText: msg('questionnaire.catalog.modo_personal_con_ingresos_de'),
        applies: (c) =>
          c.mode === 'personal' &&
          (c.known('income_sources', 'a1') as string[] | undefined)?.length ===
            1,
        text: msg('questionnaire.catalog.todos_esos_ingresos_proceden_de'),
        relevance: msg('questionnaire.catalog.concentracion_de_ingresos'),
        missing: msg('questionnaire.catalog.no_se_valorara_la_concentracion'),
      },
      {
        id: 'earner_backup',
        detail: because(
          msg('questionnaire.catalog.solo_una_persona_del_hogar'),
        ),
        section: 'Q08',
        type: 'yesno',
        required: true,
        allow: [...all],
        appliesText: msg('questionnaire.catalog.hogar_con_dos_o_mas'),
        applies: (c) => many(c) && singleEarner(c),
        text: msg('questionnaire.catalog.podria_otra_persona_del_hogar'),
        relevance: msg('questionnaire.catalog.capacidad_de_reaccion'),
        missing: msg('questionnaire.catalog.no_se_tendra_en_cuenta_2'),
      },
    ],
  },
  // Follow-ups for the detection engine. Amounts here break down figures
  // already declared: they are never added to any total.
  {
    questions: [
      {
        ...follow(
          'housing',
          msg('questionnaire.catalog.queremos_entender_cuanto_pesa_la'),
        ),
        id: 'home_tenure',
        type: 'single',
        allow: [...all],
        text: msg('questionnaire.catalog.en_que_situacion_esta_la'),
        options: opts(
          ['rent', msg('questionnaire.catalog.de_alquiler')],
          ['mortgage', msg('questionnaire.catalog.en_propiedad_con_hipoteca')],
          ['owned', msg('questionnaire.catalog.en_propiedad_sin_hipoteca')],
          ['free', msg('questionnaire.catalog.cedida_o_sin_coste')],
        ),
        relevance: msg('questionnaire.catalog.distingue_alquiler_y_propiedad'),
        missing: msg('questionnaire.catalog.no_se_sabra_si_el'),
      },
      {
        ...follow(
          'housing',
          msg('questionnaire.catalog.queremos_entender_cuanto_pesa_la'),
        ),
        id: 'home_annual',
        type: 'money',
        periods: ['annual', 'quarterly', 'monthly'],
        allow: [...withNA],
        appliesText: msg('questionnaire.catalog.la_vivienda_no_es_cedida'),
        applies: (c) => c.known('home_tenure') !== 'free',
        text: msg('questionnaire.catalog.de_los_gastos_anuales_que'),
        help: msg('questionnaire.catalog.ibi_seguro_de_casa_y'),
        relevance: msg('questionnaire.catalog.coste_completo_de_la_vivienda'),
        missing: msg('questionnaire.catalog.el_coste_completo_de_la'),
      },
      {
        ...follow(
          'housing',
          msg('questionnaire.catalog.queremos_entender_cuanto_pesa_la'),
        ),
        id: 'home_alternative',
        type: 'yesno',
        allow: [...all],
        text: msg('questionnaire.catalog.hay_una_opcion_de_vivienda'),
        help: msg('questionnaire.catalog.cuenta_donde_necesitas_vivir_y'),
        relevance: msg('questionnaire.catalog.contexto_no_todo_coste_alto'),
        missing: msg('questionnaire.catalog.no_se_sabra_si_hay_2'),
      },
    ],
  },
  {
    repeat: 'debt',
    questions: [
      {
        ...follow(
          'card',
          msg('questionnaire.catalog.el_dinero_no_esta_alcanzando'),
        ),
        id: 'card_advance',
        type: 'yesno',
        allow: [...all],
        appliesText: msg('questionnaire.catalog.la_deuda_es_una_tarjeta'),
        applies: (c) => c.instance.type === 'credit_card',
        text: msg('questionnaire.catalog.sacas_dinero_en_efectivo_a'),
        relevance: msg(
          'questionnaire.catalog.disposiciones_de_efectivo_a_credito',
        ),
        missing: msg('questionnaire.catalog.no_se_sabra_si_se'),
      },
    ],
  },
  {
    questions: [
      {
        ...follow(
          'vehicle',
          msg('questionnaire.catalog.el_dinero_no_esta_alcanzando_2'),
        ),
        id: 'vehicle_need',
        type: 'single',
        allow: [...all],
        appliesText: msg('questionnaire.catalog.hay_algun_vehiculo'),
        applies: hasVehicle,
        text: msg('questionnaire.catalog.para_que_hace_falta_el'),
        options: opts(
          [
            'work',
            msg('questionnaire.catalog.para_trabajar_sin_otra_alternativa'),
          ],
          ['care', msg('questionnaire.catalog.para_cuidar_o_llevar_a')],
          ['access', msg('questionnaire.catalog.por_movilidad_o_discapacidad')],
          [
            'optional',
            msg('questionnaire.catalog.hay_alternativas_razonables'),
          ],
        ),
        relevance: msg('questionnaire.catalog.contexto_antes_de_valorar_su'),
        missing: msg('questionnaire.catalog.no_se_sabra_si_el_2'),
      },
      {
        ...follow(
          'vehicle',
          msg('questionnaire.catalog.el_dinero_no_esta_alcanzando_2'),
        ),
        id: 'vehicle_loan',
        type: 'money',
        periods: monthly,
        allow: [...all],
        appliesText: msg('questionnaire.catalog.hay_algun_vehiculo'),
        applies: hasVehicle,
        text: msg('questionnaire.catalog.de_las_cuotas_cuanto_al'),
        help: msg('questionnaire.catalog.si_no_hay_financiacion_pon'),
        relevance: msg(
          'questionnaire.catalog.separa_la_financiacion_del_coste',
        ),
        missing: msg('questionnaire.catalog.el_coste_del_vehiculo_queda'),
      },
      {
        ...follow(
          'vehicle',
          msg('questionnaire.catalog.el_dinero_no_esta_alcanzando_2'),
        ),
        id: 'vehicle_running',
        type: 'money',
        periods: ['monthly', 'weekly'],
        allow: [...all],
        appliesText: msg('questionnaire.catalog.hay_algun_vehiculo'),
        applies: hasVehicle,
        text: msg('questionnaire.catalog.cuanto_cuesta_usar_el_vehiculo'),
        help: msg('questionnaire.catalog.combustible_o_luz_aparcamiento_y'),
        relevance: msg('questionnaire.catalog.coste_de_uso_del_vehiculo'),
        missing: msg('questionnaire.catalog.el_coste_del_vehiculo_queda'),
      },
      {
        ...follow(
          'vehicle',
          msg('questionnaire.catalog.el_dinero_no_esta_alcanzando_2'),
        ),
        id: 'vehicle_fixed',
        type: 'money',
        periods: ['annual', 'monthly'],
        allow: [...all],
        appliesText: msg('questionnaire.catalog.hay_algun_vehiculo'),
        applies: hasVehicle,
        breakdown: [
          { id: 'insurance', label: msg('questionnaire.catalog.seguro') },
          { id: 'taxes', label: msg('questionnaire.catalog.impuestos') },
          {
            id: 'garage',
            label: msg('questionnaire.catalog.taller_y_reparaciones'),
          },
        ],
        text: msg('questionnaire.catalog.cuanto_pagas_de_seguro_impuestos'),
        help: msg('questionnaire.catalog.incluye_reparaciones_no_se_suma'),
        relevance: msg('questionnaire.catalog.coste_fijo_del_vehiculo'),
        missing: msg('questionnaire.catalog.el_coste_del_vehiculo_queda'),
      },
      {
        ...follow(
          'small',
          msg('questionnaire.catalog.el_dinero_no_esta_alcanzando_3'),
        ),
        id: 'small_count',
        type: 'count',
        min: 0,
        max: 100,
        allow: [...all],
        text: msg('questionnaire.catalog.en_una_semana_normal_cuantas'),
        help: msg('questionnaire.catalog.cafes_comida_a_domicilio_compras'),
        relevance: msg('questionnaire.catalog.gasto_pequeno_que_se_repite'),
        missing: msg('questionnaire.catalog.no_se_revisaran_las_compras'),
      },
      {
        ...follow(
          'small',
          msg('questionnaire.catalog.el_dinero_no_esta_alcanzando_3'),
        ),
        id: 'small_each',
        type: 'money',
        allow: [...all],
        appliesText: msg('questionnaire.catalog.hay_compras_pequenas'),
        applies: (c) => num(c.known('small_count')) > 0,
        text: msg('questionnaire.catalog.cuanto_suele_costar_cada_una'),
        relevance: msg('questionnaire.catalog.importe_del_gasto_pequeno'),
        missing: msg('questionnaire.catalog.no_se_puede_calcular_cuanto'),
      },
      {
        ...follow(
          'small',
          msg('questionnaire.catalog.el_dinero_no_esta_alcanzando_3'),
        ),
        id: 'small_value',
        type: 'single',
        allow: [...all],
        appliesText: msg('questionnaire.catalog.hay_compras_pequenas'),
        applies: (c) => num(c.known('small_count')) > 0,
        text: msg('questionnaire.catalog.te_merecen_la_pena_esas'),
        options: opts(
          ['yes', msg('questionnaire.catalog.si')],
          ['partly', msg('questionnaire.catalog.solo_en_parte')],
          ['no', msg('common.no')],
        ),
        relevance: msg('questionnaire.catalog.no_todo_gasto_pequeno_sobra'),
        missing: msg('questionnaire.catalog.no_se_sabra_si_hay_3'),
      },
      {
        ...follow(
          'subscriptions',
          msg('questionnaire.catalog.pagas_suscripciones'),
        ),
        id: 'subs_issues',
        type: 'multi',
        allow: [...all],
        text: msg('questionnaire.catalog.se_da_alguna_de_estas'),
        options: [
          ...opts(
            ['duplicate', msg('questionnaire.catalog.hay_servicios_repetidos')],
            ['unused', msg('questionnaire.catalog.alguna_casi_no_se_usa')],
            ['premium', msg('questionnaire.catalog.se_paga_un_plan_superior')],
          ),
          none(msg('questionnaire.catalog.nada_de_esto')),
        ],
        relevance: msg('questionnaire.catalog.suscripciones_que_sobran'),
        missing: msg('questionnaire.catalog.no_se_revisaran_las_suscripciones'),
      },
      {
        ...follow(
          'subscriptions',
          msg('questionnaire.catalog.alguna_suscripcion_puede_sobrar'),
        ),
        id: 'subs_waste',
        type: 'money',
        periods: recurring,
        allow: [...all],
        appliesText: msg(
          'questionnaire.catalog.hay_suscripciones_repetidas_sin_uso',
        ),
        applies: hasSubscriptionIssue,
        text: msg('questionnaire.catalog.cuanto_suman_al_mes_las'),
        help: msg('questionnaire.catalog.es_parte_de_lo_que_2'),
        relevance: msg('questionnaire.catalog.importe_que_podria_sobrar'),
        missing: msg('questionnaire.catalog.no_se_puede_calcular_cuanto_2'),
      },
      {
        ...follow(
          'subscriptions',
          msg('questionnaire.catalog.alguna_suscripcion_puede_sobrar'),
        ),
        id: 'subs_cancel',
        type: 'single',
        allow: [...all],
        appliesText: msg(
          'questionnaire.catalog.hay_suscripciones_repetidas_sin_uso',
        ),
        applies: hasSubscriptionIssue,
        text: msg('questionnaire.catalog.se_pueden_dar_de_baja'),
        options: opts(
          ['now', msg('questionnaire.catalog.si_sin_coste')],
          ['later', msg('questionnaire.catalog.mas_adelante_hay_permanencia')],
          ['no', msg('common.no')],
        ),
        relevance: msg('questionnaire.catalog.solo_cuenta_como_ahorro_lo'),
        missing: msg('questionnaire.catalog.no_se_estimara_ningun_ahorro'),
      },
      ...spendQuestions,
      {
        id: 'upcoming',
        section: 'Q11',
        detail: because(
          msg('questionnaire.catalog.un_pago_grande_cercano_puede'),
        ),
        required: true,
        type: 'money',
        allow: [...all],
        text: msg('questionnaire.catalog.cuanto_suman_los_pagos_grandes'),
        help: msg('questionnaire.catalog.los_que_no_son_de'),
        relevance: msg('questionnaire.catalog.obligaciones_proximas'),
        missing: msg('questionnaire.catalog.no_se_sabra_si_hay_4'),
      },
    ],
  },
  {
    repeat: 'adult',
    questions: [
      {
        ...follow(
          'season',
          msg('questionnaire.catalog.los_ingresos_pueden_variar_durante'),
        ),
        id: 'season_low',
        type: 'yesno',
        allow: [...all],
        appliesText: msg(
          'questionnaire.catalog.con_ingresos_irregulares_temporales_o',
        ),
        applies: unsteady,
        text: who(
          msg('questionnaire.catalog.hay_epocas_del_ano_en'),
          msg('questionnaire.catalog.hay_epocas_del_ano_en_2'),
        ),
        relevance: msg(
          'questionnaire.catalog.estacionalidad_que_tres_meses_no',
        ),
        missing: msg('questionnaire.catalog.no_se_tendra_en_cuenta_3'),
      },
      {
        ...follow(
          'season',
          msg('questionnaire.catalog.los_ingresos_pueden_variar_durante'),
        ),
        id: 'season_income',
        type: 'money',
        periods: monthly,
        allow: [...all],
        appliesText: msg('questionnaire.catalog.hay_temporada_baja'),
        applies: (c) => unsteady(c) && c.known('season_low') === 'yes',
        text: who(
          msg('questionnaire.catalog.en_esos_meses_cuanto_ingresas'),
          msg('questionnaire.catalog.en_esos_meses_cuanto_ingresa'),
        ),
        help: msg('questionnaire.catalog.importe_neto_despues_de_impuestos_2'),
        relevance: msg('questionnaire.catalog.ingreso_en_temporada_baja'),
        missing: msg('questionnaire.catalog.no_se_podra_comparar_la'),
      },
    ],
  },
]);

function singleEarner(c: Context): boolean {
  const answers = c.adults.map((a) => c.known('income_has', a.key));
  return (
    answers.filter((a) => a === 'yes').length === 1 &&
    answers.filter((a) => a === 'no').length === c.adults.length - 1
  );
}

/** Asked in section Q09 only when the expenses exceed the income. */
export const deficitQuestion: Question = localised({
  id: 'deficit_cover',
  section: 'Q09',
  type: 'multi',
  required: true,
  allow: [...all],
  appliesText: msg('questionnaire.catalog.los_gastos_y_cuotas_declarados'),
  text: msg('questionnaire.catalog.los_gastos_y_cuotas_superan_2'),
  help: msg('questionnaire.catalog.no_es_un_juicio_sirve'),
  options: [
    ...opts(
      ['savings', msg('questionnaire.catalog.con_ahorros')],
      ['credit', msg('questionnaire.catalog.con_credito')],
      ['family', msg('questionnaire.catalog.con_ayuda_de_otras_personas')],
      ['unpaid', msg('questionnaire.catalog.quedan_pagos_pendientes')],
    ),
    {
      id: 'estimate',
      label: msg('questionnaire.catalog.no_se_cubre_alguna_cifra'),
      exclusive: true,
    },
  ],
  relevance: msg('questionnaire.catalog.retiradas_de_ahorro_endeudamiento_e'),
  missing: msg('questionnaire.catalog.el_indicador_de_margen_queda'),
});

export const clarifyOptions = localised(
  opts(
    ['fix', msg('questionnaire.catalog.quiero_corregir_las_cifras')],
    ['explained', msg('questionnaire.catalog.son_correctas')],
    ['unsure', msg('questionnaire.catalog.no_lo_tengo_claro')],
  ),
);
