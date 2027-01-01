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
  list.map(([id, label]) => ({ id, label }));
const none = (label: string): Option => ({
  id: 'none',
  label,
  exclusive: true,
});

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
  c.instance.self ? self : other.replace('{x}', c.instance.label);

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
    reason;
/** Signs that money is not reaching. */
const tension: Reason = (s) =>
  s.deficit
    ? 'los gastos y cuotas superan a los ingresos'
    : s.creditUse
      ? 'se usa crédito para pagar gastos básicos'
      : s.arrears
        ? 'hay pagos atrasados'
        : s.noSaving
          ? 'no queda ahorro a final de mes'
          : null;
/** Signs that income is less dependable. */
const shaky: Reason = (s) =>
  s.irregular
    ? 'los ingresos cambian de un mes a otro'
    : s.incomeDown
      ? 'se espera que bajen los ingresos'
      : s.singleEarner
        ? 'solo una persona del hogar tiene ingresos'
        : null;
const exposed: Reason = (s) => tension(s) ?? shaky(s);
const voluntary: Reason = () => null;

const ownership = because(
  'hace falta saber qué parte corresponde a cada persona',
);
const wealth = because('todavía no sabemos qué bienes hay');
const resilience = because(
  'las cifras no dicen cómo se resistiría una caída de ingresos',
);
const credit = because('se usa crédito para pagar gastos básicos');
const changes = because('se esperan cambios en los ingresos');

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
      ? 'ayuda a ver dónde hay margen sin tocar lo necesario'
      : null) as Reason,
};
const spentOn = (parent: string) => (c: Context) =>
  positive(c.known(`exp_${parent}`));

export const spendParts = [
  ['out_amount', 'Bares, restaurantes y salidas'],
  ['delivery_amount', 'Comida a domicilio'],
  ['shopping_amount', 'Ropa, accesorios y lujo'],
  ['tech_amount', 'Electrónica'],
  ['holiday_amount', 'Vacaciones'],
] as const;
const answeredParts = (ids: readonly string[]) => (c: Context) =>
  spendParts.filter(([id]) => ids.includes(id) && positive(c.known(id)));
const committable = ['shopping_amount', 'tech_amount', 'holiday_amount'];
const everyPart = spendParts.map(([id]) => id);

const spendQuestions: Question[] = [
  {
    ...spendDetail,
    id: 'out_amount',
    type: 'money',
    periods: ['monthly', 'weekly'],
    allow: [...all],
    appliesText: 'Hay gasto en ocio',
    applies: spentOn('leisure'),
    text: 'Del ocio, ¿cuánto es en bares, restaurantes y salidas?',
    short: 'Del ocio: bares, restaurantes y salidas',
    help: 'Es parte de lo ya indicado: no se suma otra vez.',
    relevance: 'Detalle del ocio.',
    missing: 'El ocio se lee en conjunto.',
  },
  {
    ...spendDetail,
    id: 'out_times',
    type: 'count',
    min: 0,
    max: 100,
    allow: [...all],
    appliesText: 'Hay gasto en salidas',
    applies: (c) => positive(c.known('out_amount')),
    text: '¿Cuántas salidas son al mes, aproximadamente?',
    short: 'Salidas al mes',
    relevance: 'Permite calcular lo que supone una salida menos.',
    missing: 'No se calculará el efecto de salir menos veces.',
  },
  {
    ...spendDetail,
    id: 'delivery_amount',
    type: 'money',
    periods: ['monthly', 'weekly'],
    allow: [...all],
    appliesText: 'Hay gasto en alimentación',
    applies: spentOn('food'),
    text: 'De la alimentación, ¿cuánto es comida a domicilio?',
    short: 'De la alimentación: comida a domicilio',
    help: 'Es parte de lo ya indicado: no se suma otra vez.',
    relevance: 'Separa la comida básica de la comida a domicilio.',
    missing: 'La alimentación se lee en conjunto.',
  },
  {
    ...spendDetail,
    id: 'delivery_times',
    type: 'count',
    min: 0,
    max: 100,
    allow: [...all],
    appliesText: 'Hay comida a domicilio',
    applies: (c) => positive(c.known('delivery_amount')),
    text: '¿Cuántos pedidos son al mes, aproximadamente?',
    short: 'Pedidos al mes',
    relevance: 'Permite calcular lo que supone un pedido menos.',
    missing: 'No se calculará el efecto de pedir menos veces.',
  },
  {
    ...spendDetail,
    id: 'shopping_amount',
    type: 'money',
    periods: ['monthly', 'annual'],
    allow: [...all],
    appliesText: 'Hay otros gastos',
    applies: spentOn('other'),
    text: 'De «otros gastos», ¿cuánto es ropa, accesorios o artículos de lujo?',
    short: 'De «otros gastos»: ropa, accesorios y lujo',
    relevance: 'Detalle de otros gastos.',
    missing: 'Los otros gastos se leen en conjunto.',
  },
  {
    ...spendDetail,
    id: 'tech_amount',
    type: 'money',
    periods: ['monthly', 'annual'],
    allow: [...all],
    appliesText: 'Hay otros gastos',
    applies: spentOn('other'),
    text: 'De «otros gastos», ¿cuánto es electrónica?',
    short: 'De «otros gastos»: electrónica',
    relevance: 'Detalle de otros gastos.',
    missing: 'Los otros gastos se leen en conjunto.',
  },
  {
    ...spendDetail,
    id: 'holiday_amount',
    type: 'money',
    periods: ['annual', 'monthly'],
    allow: [...all],
    appliesText: 'Hay gastos anuales',
    applies: spentOn('annual'),
    text: 'De los gastos anuales, ¿cuánto son vacaciones?',
    short: 'De los gastos anuales: vacaciones',
    relevance: 'Separa las vacaciones de seguros e impuestos.',
    missing: 'Los gastos anuales se leen en conjunto.',
  },
  {
    ...spendDetail,
    id: 'spend_committed',
    type: 'multi',
    allow: [...all],
    appliesText: 'Hay compras o vacaciones detalladas',
    applies: (c) => answeredParts(committable)(c).length > 0,
    options: (c) => [
      ...opts(
        ...answeredParts(committable)(c).map(
          ([id, label]): [string, string] => [id, label],
        ),
      ),
      none('Ninguno'),
    ],
    text: '¿Alguno está ya comprometido?',
    short: 'Ya comprometido',
    help: 'Una reserva pagada, una compra a plazos o una permanencia.',
    relevance: 'Lo comprometido no se puede recortar ahora.',
    missing: 'Se tratará como no comprometido.',
  },
  {
    ...spendDetail,
    id: 'spend_valued',
    type: 'multi',
    allow: [...all],
    appliesText: 'Hay algún gasto detallado',
    applies: (c) => answeredParts(everyPart)(c).length > 0,
    options: (c) => [
      ...opts(
        ...answeredParts(everyPart)(c).map(([id, label]): [string, string] => [
          id,
          label,
        ]),
      ),
      none('Ninguno'),
    ],
    text: '¿Cuáles quieres mantener como están?',
    short: 'Quiero mantener',
    relevance: 'No se propone recortar lo asumible que se valora.',
    missing: 'No se conocerán tus preferencias.',
  },
];

export const groupTitles: Partial<Record<GroupId, (c: Context) => string>> = {
  basics: (c) =>
    household(c)
      ? 'En casa, ¿cuánto gastáis en vivienda, suministros y alimentación?'
      : '¿Cuánto gastas en vivienda, suministros y alimentación?',
  daily: (c) =>
    household(c)
      ? 'En casa, ¿cuánto gastáis en transporte, salud, educación y cuidados?'
      : '¿Cuánto gastas en transporte, salud, educación y cuidados?',
  other: (c) =>
    household(c)
      ? 'En casa, ¿cuánto gastáis en otros conceptos?'
      : '¿Cuánto gastas en otros conceptos?',
  months: who(
    '¿Cuánto cobraste en los tres últimos meses?',
    '¿Cuánto cobró {x} en los tres últimos meses?',
  ),
  debt: (c) => `Saldo y cuota de: ${c.instance.label.toLowerCase()}`,
  counts: () => '¿Cuántas deudas de cada tipo hay?',
};

export const groupHelp: Partial<Record<GroupId, (c: Context) => string>> = {
  basics: (c) => expenseHelp(c),
  daily: (c) => expenseHelp(c),
  other: (c) => expenseHelp(c),
  months: () => 'Importe neto, después de impuestos. Un mes sin cobrar es 0.',
};

const frequency = opts(
  ['never', 'Nunca'],
  ['sometimes', 'A veces'],
  ['often', 'A menudo'],
  ['always', 'Casi siempre'],
);
const months = opts(
  ['under1', 'Menos de un mes'],
  ['1to3', 'Entre uno y tres meses'],
  ['3to6', 'Entre tres y seis meses'],
  ['over6', 'Más de seis meses'],
);

export const debtTypes = opts(
  ['mortgage', 'Hipoteca'],
  ['personal_loan', 'Préstamo personal'],
  ['credit_card', 'Tarjeta de crédito'],
  ['deferred', 'Compra a plazos'],
  ['private', 'Préstamo de familiares o conocidos'],
  ['other_debt', 'Otra deuda'],
);
export const assetTypes = opts(
  ['home', 'Vivienda habitual'],
  ['property', 'Otros inmuebles'],
  ['vehicle', 'Vehículos'],
  ['term_deposit', 'Depósitos a plazo'],
  ['funds', 'Acciones y fondos'],
  ['crypto', 'Criptomonedas'],
  ['other_asset', 'Otros bienes de valor'],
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

export const expenseCategories = [
  ['housing', 'vivienda (alquiler o comunidad, sin la hipoteca)'],
  ['utilities', 'suministros (luz, agua, gas, internet y móvil)'],
  ['food', 'alimentación'],
  ['transport', 'transporte'],
  ['health', 'salud'],
  ['education', 'educación'],
  ['care', 'cuidado de personas dependientes'],
  ['subscriptions', 'suscripciones'],
  ['leisure', 'ocio'],
  ['other', 'otros gastos que no hayan salido'],
] as const;

const noDebts = 'No incluyas cuotas de deudas ni compras a plazos.';

function expenseHelp(c: Context): string {
  if (!household(c)) {
    return `De lo compartido, pon solo tu parte. ${noDebts}`;
  }
  return many(c)
    ? `Solo lo que pagáis en común. ${noDebts}`
    : `Si no hay un gasto, pon 0. ${noDebts}`;
}

const expenseShort: Record<string, string> = {
  housing: 'Vivienda (alquiler o comunidad, sin la hipoteca)',
  utilities: 'Suministros (luz, agua, gas, internet y móvil)',
  food: 'Alimentación',
  transport: 'Transporte',
  health: 'Salud',
  education: 'Educación',
  care: 'Cuidado de personas dependientes',
  subscriptions: 'Suscripciones',
  leisure: 'Ocio',
  other: 'Otros gastos que no hayan salido',
};

const expense = ([id, name]: (typeof expenseCategories)[number]): Question => ({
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
      ? `¿Cuánto gasta el hogar en común en ${name}?`
      : `¿Cuánto pagas tú en ${name}?`,
  help: expenseHelp,
  ...(id === 'care' && {
    appliesText: 'Hay al menos una persona dependiente',
    applies: hasDependants,
  }),
  relevance: 'Parte del gasto mensual y del margen disponible.',
  missing: 'El gasto total queda incompleto y el margen puede parecer mayor.',
});

const debtName = (c: Context) => c.instance.label.toLowerCase();
/** True when someone else could own, owe or pay. */
const others = (c: Context) => many(c) || notAlone(c);
/** Homes and loans are often co-owned even by people who live alone. */
const coOwnable = ['home', 'property', 'mortgage', 'personal_loan'];
const ownerApplies = (c: Context) =>
  others(c) || coOwnable.includes(c.instance.type ?? '');
const ownerText =
  'Hay otras personas en casa o en el hogar, o es vivienda, hipoteca o préstamo personal';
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
            label: a.self ? own : `De ${a.label}`,
          })),
          ...(c.adults.length > 1
            ? [{ id: 'shared', label: `${shared} en el hogar` }]
            : []),
          { id: 'shared_outside', label: `${shared} con alguien de fuera` },
        ]
      : opts(
          ['a1', `Solo ${own.toLowerCase()}`],
          ['shared', `${shared} con otra persona`],
        );

const payerOptions = (c: Context): Option[] => [
  ...c.adults.map((a) => ({
    id: a.key,
    label: a.self ? 'La pago yo' : `La paga ${a.label}`,
  })),
  ...(c.adults.length > 1
    ? [{ id: 'shared_home', label: 'Entre varias personas del hogar' }]
    : []),
  {
    id: 'shared_outside',
    label: household(c)
      ? 'A medias con alguien de fuera'
      : 'La pagamos entre varias personas',
  },
  { id: 'outside', label: 'La paga otra persona' },
];

/** The three questions that say which part of a shared item is whose. */
const part = (kind: 'debt' | 'asset'): Question[] => {
  const section = kind === 'debt' ? 'Q04' : 'Q06';
  const what = (c: Context) => c.instance.label.split(' · ')[0]!.toLowerCase();
  const whose = (c: Context) =>
    c.instance.self
      ? 'te corresponde'
      : `corresponde a ${c.instance.label.split(' · ')[1]}`;
  const applies = (c: Context) => sharedItem(c, kind);
  const appliesText = 'Compartido; por cada persona adulta';
  const missing = 'Esa parte queda sin atribuir; no se reparte.';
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
      text: (c) => `¿Cómo quieres decir qué parte ${whose(c)} de: ${what(c)}?`,
      help: 'No se hace ningún reparto automático.',
      options: opts(['percent', 'En porcentaje'], ['amount', 'En euros']),
      relevance: 'Parte económica de cada persona.',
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
      appliesText: 'Se conoce en porcentaje',
      applies: (c) => applies(c) && c.known(`${kind}_part_basis`) === 'percent',
      text: (c) => `¿Qué porcentaje ${whose(c)} de: ${what(c)}?`,
      relevance: 'Parte económica de cada persona.',
      missing,
    },
    {
      id: `${kind}_part_amount`,
      detail: ownership,
      section,
      type: 'money',
      required: true,
      allow: [...all],
      appliesText: 'Se conoce en euros',
      applies: (c) => applies(c) && c.known(`${kind}_part_basis`) === 'amount',
      text: (c) => `¿Cuántos euros ${whose(c)} de: ${what(c)}?`,
      relevance: 'Parte económica de cada persona.',
      missing,
    },
  ];
};

export const blocks: Block[] = [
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
        appliesText: 'Modos hogar y combinado',
        applies: household,
        text: (c) =>
          c.mode === 'combined'
            ? 'Contando contigo, ¿cuántas personas adultas sois en casa?'
            : '¿Cuántas personas adultas hay en casa?',
        help: 'No hacen falta nombres.',
        relevance: 'Define los miembros del hogar.',
        missing:
          'Solo se preguntará por una persona y el hogar quedará incompleto.',
        critical: true,
      },
      {
        id: 'living',
        section: 'Q01',
        type: 'single',
        required: true,
        allow: ['declined'],
        appliesText: 'Modo personal, o una sola persona adulta',
        applies: (c) => c.mode === 'personal' || c.adults.length < 2,
        text: '¿Con quién vives?',
        options: opts(
          ['alone', 'Sin nadie más'],
          ['partner', 'Con mi pareja'],
          ['family', 'Con mi familia'],
          ['flatmates', 'En un piso compartido'],
        ),
        relevance: 'Determina si puede haber gastos o deudas compartidos.',
        missing: 'No se preguntará por lo compartido en el modo personal.',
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
            ? '¿Cuántas personas dependen del dinero de casa?'
            : '¿Cuántas personas dependen de tu dinero?',
        help: 'Por ejemplo, hijas, hijos o familiares mayores. Si no hay, pon 0.',
        relevance: 'Obligaciones que no se pueden reducir fácilmente.',
        missing: 'No se preguntará por los costes de cuidado.',
        critical: true,
      },
      {
        id: 'dependant_duties',
        detail: because('hay personas que dependen económicamente'),
        section: 'Q01',
        type: 'multi',
        required: true,
        allow: ['declined'],
        appliesText: 'Hay al menos una persona dependiente',
        applies: hasDependants,
        text: '¿Qué gastos hay por esas personas?',
        options: [
          ...opts(
            ['childcare', 'Cuidado infantil'],
            ['education', 'Estudios'],
            ['care', 'Atención a mayores o personas con discapacidad'],
            ['support', 'Pensión o manutención que se paga'],
          ),
          none('Ninguna de estas'),
        ],
        relevance: 'Identifica obligaciones fijas.',
        missing: 'Las obligaciones familiares quedan sin identificar.',
      },
      {
        id: 'organisation',
        detail: (s) =>
          s.combinedAdults
            ? 'vamos a comparar tus cifras con las del hogar'
            : null,
        section: 'Q01',
        type: 'single',
        required: true,
        allow: ['declined', 'not_applicable'],
        appliesText:
          'No vive sin nadie más, o el hogar tiene dos o más personas adultas',
        applies: (c) => notAlone(c) || many(c),
        text: '¿Cómo organizáis el dinero en casa?',
        options: opts(
          ['joint', 'Todo en común'],
          ['mixed', 'Una parte en común y otra separada'],
          ['separate', 'Cada cual lo suyo'],
        ),
        relevance: 'Distingue finanzas individuales y compartidas.',
        missing: 'No se sabrá cuánto depende cada persona de las demás.',
      },
      {
        id: 'shared_duties',
        detail: voluntary,
        section: 'Q01',
        type: 'yesno',
        required: true,
        allow: [...all],
        appliesText:
          'No vive sin nadie más, o el hogar tiene dos o más personas adultas',
        applies: (c) => notAlone(c) || many(c),
        text: '¿Hay gastos o deudas a nombre de varias personas?',
        help: 'Por ejemplo, el alquiler o un préstamo firmado entre varias.',
        relevance: 'Responsabilidad compartida ante terceros.',
        missing: 'No se podrá valorar la responsabilidad compartida.',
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
          '¿Cuál es tu situación laboral?',
          '¿Cuál es la situación laboral de {x}?',
        ),
        options: opts(
          ['permanent', 'Contrato indefinido'],
          ['temporary', 'Contrato temporal'],
          ['self', 'Trabajo por cuenta propia'],
          ['unemployed', 'En desempleo'],
          ['retired', 'Jubilación'],
          ['student', 'Estudios'],
          ['other', 'Otra'],
        ),
        relevance: 'Estabilidad de los ingresos.',
        missing: 'No se podrá valorar la estabilidad laboral.',
      },
      {
        id: 'income_has',
        section: 'Q02',
        type: 'yesno',
        required: true,
        critical: true,
        allow: [...all],
        text: who('¿Tienes ingresos?', '¿Tiene ingresos {x}?'),
        help: 'No incluyas transferencias entre miembros del hogar.',
        relevance: 'Base de cualquier comparación.',
        missing: 'No se pueden comparar ingresos y gastos.',
      },
      {
        id: 'income_sources',
        detail: shaky,
        section: 'Q02',
        type: 'multi',
        required: true,
        allow: [...all],
        appliesText: 'La persona tiene ingresos',
        applies: (c) => c.known('income_has', c.instance.key) === 'yes',
        text: who(
          '¿De dónde vienen tus ingresos?',
          '¿De dónde vienen los ingresos de {x}?',
        ),
        options: opts(
          ['salary', 'Nómina'],
          ['business', 'Negocio o actividad propia'],
          ['pension', 'Pensión'],
          ['benefit', 'Prestaciones o ayudas'],
          ['rental', 'Alquileres'],
          ['other', 'Otra fuente'],
        ),
        relevance: 'Concentración de ingresos.',
        missing: 'No se podrá valorar la dependencia de una sola fuente.',
      },
      {
        id: 'income_regularity',
        section: 'Q02',
        type: 'single',
        required: true,
        critical: true,
        allow: [...all],
        appliesText: 'La persona tiene ingresos',
        applies: (c) => c.known('income_has', c.instance.key) === 'yes',
        text: who(
          '¿Cobras una cantidad parecida cada mes?',
          '¿Cobra {x} una cantidad parecida cada mes?',
        ),
        options: opts(
          ['regular', 'Sí, es parecida'],
          ['irregular', 'No, cambia bastante'],
        ),
        relevance: 'Decide si basta un importe o hace falta el historial.',
        missing: 'No se preguntan importes y los ingresos quedan sin conocer.',
      },
      {
        id: 'income_net',
        section: 'Q02',
        type: 'money',
        periods: salary,
        required: true,
        critical: true,
        allow: [...all],
        appliesText: 'Ingresos regulares',
        applies: (c) =>
          c.known('income_regularity', c.instance.key) === 'regular',
        text: who(
          '¿Cuáles son tus ingresos netos?',
          '¿Cuáles son los ingresos netos de {x}?',
        ),
        help: 'El ingreso principal, tal como llega a la cuenta.',
        relevance: 'Ingreso mensual neto.',
        missing: 'No se pueden comparar ingresos y gastos.',
      },
      ...[1, 2, 3].map((n): Question => ({
        id: `income_month${n}`,
        group: 'months',
        short: ['El mes pasado', 'Hace dos meses', 'Hace tres meses'][n - 1]!,
        section: 'Q02',
        type: 'money',
        required: true,
        critical: true,
        allow: [...all],
        appliesText: 'Ingresos irregulares',
        applies: (c) =>
          c.known('income_regularity', c.instance.key) === 'irregular',
        text: (c) =>
          `¿Cuánto ${c.instance.self ? 'cobraste' : `cobró ${c.instance.label}`} ${['el mes pasado', 'hace dos meses', 'hace tres meses'][n - 1]}?`,
        help: 'Importe neto, después de impuestos. Un mes sin cobrar es 0.',
        relevance: 'Variabilidad de los ingresos.',
        missing: 'El ingreso irregular queda incompleto.',
      })),
      {
        id: 'income_year',
        detail: because('los ingresos cambian de un mes a otro'),
        section: 'Q02',
        type: 'money',
        allow: [...all],
        appliesText: 'Ingresos irregulares',
        applies: (c) =>
          c.known('income_regularity', c.instance.key) === 'irregular',
        text: who(
          '¿Cuánto ingresaste en los últimos doce meses?',
          '¿Cuánto ingresó {x} en los últimos doce meses?',
        ),
        help: 'Sirve para ver si los tres últimos meses son representativos.',
        relevance: 'Contexto histórico de los ingresos irregulares.',
        missing: 'Solo se conocerán los tres últimos meses.',
      },
      {
        id: 'income_extra',
        section: 'Q02',
        type: 'money',
        periods: recurring,
        allow: [...withNA],
        appliesText: 'La persona tiene ingresos',
        applies: (c) => c.known('income_has', c.instance.key) === 'yes',
        text: who(
          '¿Tienes algún otro ingreso?',
          '¿Tiene {x} algún otro ingreso?',
        ),
        help: 'Solo lo que falte por contar: pagas extra, alquileres o ayudas.',
        relevance: 'Ingresos adicionales.',
        missing: 'Se considera solo el ingreso principal.',
      },
      {
        id: 'income_stability',
        section: 'Q02',
        type: 'single',
        required: true,
        allow: [...all],
        appliesText: 'La persona tiene ingresos',
        applies: (c) => c.known('income_has', c.instance.key) === 'yes',
        text: who(
          '¿Cómo valoras la estabilidad de tus ingresos?',
          '¿Cómo valoras la estabilidad de los ingresos de {x}?',
        ),
        options: opts(
          ['stable', 'Estables'],
          ['unsure', 'Con cierta incertidumbre'],
          ['unstable', 'Poco estables'],
        ),
        relevance: 'Riesgo percibido de perder ingresos.',
        missing: 'No se conocerá la estabilidad percibida.',
      },
      {
        id: 'income_change',
        section: 'Q02',
        type: 'single',
        required: true,
        allow: [...all],
        text: who(
          '¿Esperas que cambien tus ingresos?',
          '¿Se esperan cambios en los ingresos de {x}?',
        ),
        options: opts(
          ['up', 'Van a subir'],
          ['down', 'Van a bajar'],
          ['same', 'Sin cambios'],
        ),
        relevance: 'Cambios previstos.',
        missing: 'No se tendrán en cuenta cambios futuros.',
      },
      {
        id: 'income_change_when',
        detail: changes,
        section: 'Q02',
        type: 'month',
        allow: [...all],
        appliesText: 'Se espera que los ingresos suban o bajen',
        applies: (c) =>
          ['up', 'down'].includes(
            c.known('income_change', c.instance.key) as string,
          ),
        text: '¿Desde qué mes?',
        relevance: 'Momento del cambio.',
        missing: 'No se sabrá cuándo ocurre.',
      },
      {
        id: 'income_expected',
        detail: changes,
        section: 'Q02',
        type: 'money',
        periods: salary,
        allow: [...all],
        appliesText: 'Se espera que los ingresos suban o bajen',
        applies: (c) =>
          ['up', 'down'].includes(
            c.known('income_change', c.instance.key) as string,
          ),
        text: who(
          '¿Cuánto esperas cobrar después del cambio?',
          '¿Cuánto se espera que cobre {x} después del cambio?',
        ),
        help: 'Importe neto, después de impuestos.',
        relevance: 'Ingreso esperado, distinto del actual.',
        missing: 'No habrá una cifra de ingreso esperado.',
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
        appliesText: 'Modos hogar y combinado, por cada dependiente',
        applies: household,
        text: (c) => `¿Aporta ${c.instance.label} algún dinero en casa?`,
        help: 'Por ejemplo, una pensión.',
        relevance: 'Ingresos del hogar.',
        missing: 'No se suma ningún ingreso de esta persona.',
      },
    ],
  },
  {
    questions: [
      ...expenseCategories.map(expense),
      {
        id: 'exp_annual',
        group: 'other',
        short: 'Anuales o imprevistos (seguros, impuestos, vacaciones…)',
        section: 'Q03',
        type: 'money',
        periods: ['annual', 'quarterly', 'monthly'],
        required: true,
        allow: [...withNA],
        breakdown: [
          { id: 'insurance', label: 'Seguros' },
          { id: 'taxes', label: 'Impuestos' },
          { id: 'repairs', label: 'Reparaciones' },
          { id: 'holidays', label: 'Vacaciones' },
          { id: 'rest', label: 'Otros gastos no mensuales' },
        ],
        text: (c) =>
          household(c)
            ? '¿Cuánto paga el hogar en gastos anuales o imprevistos?'
            : '¿Cuánto pagas en gastos anuales o imprevistos?',
        help: `Seguros, impuestos, reparaciones o vacaciones. ${noDebts}`,
        relevance: 'Gastos que suelen olvidarse en el presupuesto mensual.',
        missing: 'El gasto real puede ser mayor que el declarado.',
      },
      {
        id: 'exp_essential',
        section: 'Q03',
        type: 'multi',
        text: '¿Cuáles de estos gastos son esenciales?',
        help: 'Lo decides tú.',
        options: (c) => [
          ...expenseCategories
            .filter(([id]) => id !== 'care' || hasDependants(c))
            .map(([id, name]) => ({
              id,
              label:
                name.charAt(0).toUpperCase() + name.slice(1).split(' (')[0]!,
            })),
          none('Ninguno'),
        ],
        relevance: 'Separa gasto esencial del resto.',
        missing: 'No se calcula la cobertura de gastos esenciales.',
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
        appliesText: 'Hogar o combinado con dos o más personas adultas',
        applies: many,
        text: who(
          '¿Cuánto gastas al mes en cosas solo tuyas?',
          '¿Cuánto gasta {x} en cosas solo suyas?',
        ),
        help: `Lo que no sea gasto de todos. ${noDebts}`,
        relevance: 'Separa lo personal de lo compartido.',
        missing: 'El gasto del hogar queda incompleto.',
      },
      {
        id: 'exp_personal_essential',
        section: 'Q03',
        type: 'money',
        periods: recurring,
        allow: [...all],
        appliesText: 'Hogar o combinado con dos o más personas adultas',
        applies: many,
        text: who(
          'De tus gastos personales, ¿cuánto es esencial?',
          'De los gastos de {x}, ¿cuánto es esencial?',
        ),
        relevance: 'Separa gasto esencial del resto.',
        missing: 'No se calcula la cobertura de gastos esenciales.',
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
        appliesText: 'Combinado con dos o más personas adultas',
        applies: (c) => c.mode === 'combined' && many(c),
        text: '¿Cuánto aportas tú a los gastos comunes?',
        help: 'El importe que aportas realmente, sin cuotas de deudas: van aparte.',
        relevance: 'Gasto individual sin suponer un reparto.',
        missing: 'No se puede calcular tu gasto individual.',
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
            ? '¿Qué deudas pendientes hay en el hogar?'
            : '¿Qué deudas pendientes tienes?',
        help: 'Cuenta también lo que debas a familiares y las compras a plazos.',
        options: [...debtTypes, none('Ninguna')],
        relevance: 'Obligaciones de pago.',
        missing: 'Las deudas quedan sin conocer; no se supone que no haya.',
      },
      ...debtTypes.map((type): Question => ({
        id: `debt_count_${type.id}`,
        group: 'counts',
        short: type.label,
        section: 'Q04',
        type: 'count',
        required: true,
        min: 1,
        max: 6,
        allow: ['declined'],
        appliesText: `Se ha marcado «${type.label}»`,
        applies: (c) => has(c.known('debt_types'), type.id),
        text: `¿Cuántas deudas de este tipo hay: ${type.label.toLowerCase()}?`,
        relevance: 'Distingue deudas individuales y compartidas.',
        missing: 'Se preguntará por una sola.',
      })),
    ],
  },
  {
    repeat: 'debt',
    questions: [
      {
        id: 'debt_balance',
        group: 'debt',
        short: 'Importe pendiente',
        section: 'Q04',
        type: 'money',
        required: true,
        critical: true,
        allow: [...all],
        text: (c) => `¿Cuál es el importe pendiente de: ${debtName(c)}?`,
        relevance: 'Pasivo pendiente.',
        missing: 'El endeudamiento total queda incompleto.',
      },
      {
        id: 'debt_payment',
        group: 'debt',
        short: 'Cuota completa (0 si ahora no se paga)',
        section: 'Q04',
        type: 'money',
        periods: ['monthly', 'quarterly', 'annual'],
        required: true,
        critical: true,
        allow: [...all],
        text: (c) => `¿Cuál es la cuota de: ${debtName(c)}?`,
        help: 'La cuota entera. Si ahora no se paga, pon 0.',
        relevance: 'Carga mensual de la deuda.',
        missing: 'No se conocerá la carga mensual de deuda.',
      },
      {
        id: 'debt_rate',
        short: 'TAE, el coste anual',
        detail: because('hay deudas y el interés cambia lo que cuestan'),
        section: 'Q04',
        type: 'percent',
        allow: [...all],
        text: (c) => `¿Qué interés (TAE) tiene: ${debtName(c)}?`,
        help: 'La TAE indica el coste anual. Figura en el contrato o el extracto.',
        relevance: 'Coste del crédito.',
        missing: 'No se podrá valorar lo cara que es la deuda.',
      },
      {
        id: 'debt_owner',
        short: 'A nombre de quién está la deuda',
        detail: ownership,
        section: 'Q04',
        type: 'single',
        required: true,
        critical: true,
        allow: [...all],
        appliesText: ownerText,
        applies: ownerApplies,
        text: (c) => `¿A nombre de quién está esta deuda: ${debtName(c)}?`,
        help: 'Quien tiene que responder si no se paga.',
        options: ownerOptions('Tuya', 'Compartida'),
        relevance: 'Responsabilidad legal.',
        missing: 'No se asigna a nadie ni se reparte.',
      },
      {
        id: 'debt_liable',
        short: 'Quién responde en casa',
        detail: ownership,
        section: 'Q04',
        type: 'multi',
        required: true,
        allow: [...all],
        appliesText:
          'Hogar con varias personas adultas y deuda compartida con alguien de fuera, o entre tres o más',
        applies: (c) =>
          many(c) &&
          (ownerOf(c, 'debt') === 'shared_outside' ||
            (ownerOf(c, 'debt') === 'shared' && c.adults.length > 2)),
        text: (c) => `¿Qué personas del hogar responden de: ${debtName(c)}?`,
        options: (c) =>
          c.adults.map((a) => ({ id: a.key, label: a.self ? 'Tú' : a.label })),
        relevance: 'Responsabilidad legal de cada persona.',
        missing: 'No se sabrá a quién se puede exigir.',
      },
      {
        id: 'debt_payer',
        short: 'Quién paga la cuota',
        section: 'Q04',
        type: 'single',
        required: true,
        critical: true,
        allow: [...all],
        appliesText: ownerText,
        applies: ownerApplies,
        text: (c) => `¿Quién paga habitualmente la cuota de: ${debtName(c)}?`,
        help: 'Puede ser otra persona distinta.',
        options: payerOptions,
        relevance: 'Carga mensual de cada persona.',
        missing: 'No se sabrá quién soporta la cuota.',
      },
      {
        id: 'debt_share',
        section: 'Q04',
        type: 'money',
        periods: monthly,
        required: true,
        critical: true,
        allow: [...all],
        appliesText:
          'La cuota se paga entre varias personas (personal o combinado)',
        applies: (c) => c.mode !== 'household' && splitPayment(c),
        text: '¿Cuánto pagas tú de esa cuota al mes?',
        help: 'No se presupone un reparto a partes iguales.',
        relevance: 'Tu carga individual.',
        missing: 'Tu carga de deuda queda incompleta.',
      },
      {
        id: 'card_payment',
        short: 'Cómo pagas la tarjeta',
        section: 'Q04',
        type: 'single',
        required: true,
        allow: [...all],
        appliesText: 'La deuda es una tarjeta de crédito',
        applies: (c) => c.instance.type === 'credit_card',
        text: '¿Cómo pagas normalmente esta tarjeta?',
        options: opts(
          ['full', 'Todo el saldo cada mes'],
          ['partial', 'Una parte'],
          ['minimum', 'Solo el mínimo'],
        ),
        relevance: 'Deuda revolvente.',
        missing: 'No se sabrá si la tarjeta genera intereses.',
      },
      {
        id: 'debt_arrears',
        short: '¿Hay algún pago atrasado?',
        section: 'Q04',
        type: 'yesno',
        required: true,
        critical: true,
        allow: [...all],
        text: (c) => `¿Hay algún pago atrasado en: ${debtName(c)}?`,
        relevance: 'Impagos.',
        missing: 'No se podrá saber si hay impagos.',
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
        appliesText:
          'La cuota se paga entre varias personas; en hogar y combinado, por cada otra persona adulta',
        applies: (c) => household(c) && !c.instance.self && splitPayment(c),
        text: (c) =>
          `¿Cuánto paga ${c.instance.label.split(' · ')[1]} al mes de: ${c.instance.label.split(' · ')[0]!.toLowerCase()}?`,
        relevance: 'Carga de cada persona.',
        missing: 'La cuota que asume el hogar queda incompleta.',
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
        text: '¿Tienes otros importes pendientes, como impuestos o recibos?',
        help: 'Lo que falte por contar, haya vencido o no. Si no hay nada más, pon 0.',
        relevance: 'Pasivo no financiero.',
        missing: 'Puede haber obligaciones sin contar.',
      },
      {
        id: 'other_liabilities_own',
        section: 'Q04',
        type: 'money',
        required: true,
        allow: [...all],
        appliesText: 'Combinado con varias personas adultas y hay otras deudas',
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
        text: 'De eso, ¿cuánto debes tú?',
        relevance: 'Pasivo individual.',
        missing: 'Tu patrimonio neto queda incompleto.',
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
            ? '¿Hay en casa algún impuesto o recibo vencido y sin pagar?'
            : '¿Tienes algún impuesto o recibo vencido y sin pagar?',
        help: 'Uno cuyo plazo ya ha pasado. Las deudas ya indicadas van aparte.',
        relevance: 'Distingue lo atrasado de lo pendiente.',
        missing: 'No se sabrá si hay pagos vencidos.',
      },
      {
        id: 'other_overdue_amount',
        section: 'Q04',
        type: 'money',
        required: true,
        allow: [...all],
        appliesText: 'Hay algún impuesto o recibo vencido',
        applies: (c) => c.known('other_overdue') === 'yes',
        text: '¿Cuánto suma lo vencido?',
        help: 'Es parte de lo que debes además: no se suma otra vez.',
        relevance: 'Importe atrasado.',
        missing: 'No se conocerá cuánto está vencido.',
      },
      {
        id: 'credit_essentials',
        section: 'Q04',
        type: 'single',
        required: true,
        allow: [...all],
        text: '¿Recurres al crédito para pagar gastos básicos, como alimentación o recibos?',
        options: opts(
          ['never', 'Nunca'],
          ['sometimes', 'Alguna vez'],
          ['often', 'Varias veces al año'],
          ['monthly', 'Casi todos los meses'],
        ),
        relevance: 'Señal de que el presupuesto no alcanza.',
        missing: 'No se detectará el uso de crédito para lo básico.',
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
        appliesText: 'Usa crédito para gastos básicos',
        applies: (c) =>
          ['sometimes', 'often', 'monthly'].includes(
            c.known('credit_essentials') as string,
          ),
        text: 'El mes que pasa, ¿cuánto pagas así?',
        relevance: 'Tamaño del descuadre.',
        missing: 'No se conocerá cuánto falta.',
      },
      {
        id: 'credit_cause',
        detail: credit,
        section: 'Q04',
        type: 'multi',
        required: true,
        allow: [...all],
        appliesText: 'Usa crédito para gastos básicos',
        applies: (c) =>
          ['sometimes', 'often', 'monthly'].includes(
            c.known('credit_essentials') as string,
          ),
        text: '¿Cuál suele ser el motivo de la falta de dinero?',
        options: opts(
          ['income', 'Los ingresos no alcanzan'],
          ['irregular', 'Los ingresos cambian'],
          ['unexpected', 'Gastos imprevistos'],
          ['timing', 'Las fechas de cobro y pago no coinciden'],
          ['spending', 'Gasto más de lo previsto'],
        ),
        relevance: 'Origen del descuadre.',
        missing: 'No se conocerá la causa.',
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
            ? 'Entre todos, ¿cuánto dinero hay en cuentas y efectivo?'
            : '¿Cuánto dinero tienes en cuentas y efectivo?',
        help: 'Sin contar depósitos a plazo ni inversiones.',
        relevance: 'Liquidez inmediata.',
        missing: 'No se podrá valorar la liquidez.',
      },
      {
        id: 'cash_own',
        section: 'Q05',
        type: 'money',
        required: true,
        allow: [...all],
        appliesText: 'Combinado con dos o más personas adultas',
        applies: (c) => c.mode === 'combined' && many(c),
        text: 'De esa cantidad, ¿cuánto es solo tuyo?',
        relevance: 'Liquidez individual.',
        missing: 'No se conocerá tu liquidez propia.',
      },
      {
        id: 'cash_joint',
        section: 'Q05',
        type: 'money',
        allow: [...all],
        appliesText:
          'Combinado con varias personas adultas, o personal sin vivir solo',
        applies: (c) =>
          c.mode === 'combined'
            ? many(c)
            : c.mode === 'personal' && notAlone(c),
        text: (c) =>
          c.mode === 'combined'
            ? 'De esa cantidad, ¿cuánto está en cuentas conjuntas?'
            : 'Aparte, ¿cuánto hay en cuentas conjuntas que puedas usar?',
        help: 'No se asigna a nadie.',
        relevance: 'Dinero accesible pero compartido.',
        missing: 'No se distinguirá el dinero conjunto.',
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
            ? '¿Cuánto ahorra el hogar en un mes normal?'
            : '¿Cuánto ahorras en un mes normal?',
        help: 'Un mes habitual, sin seguros, vacaciones ni otros pagos puntuales. Si no queda nada, pon 0.',
        relevance: 'Capacidad de ahorro declarada.',
        missing: 'No se podrá contrastar el ahorro con el margen.',
      },
      {
        id: 'saving_own',
        section: 'Q05',
        type: 'money',
        periods: monthly,
        required: true,
        allow: [...all],
        appliesText: 'Combinado con dos o más personas adultas',
        applies: (c) => c.mode === 'combined' && many(c),
        text: 'De ese ahorro mensual, ¿cuánto es tuyo?',
        relevance: 'Ahorro individual.',
        missing: 'No se conocerá tu ahorro propio.',
      },
      {
        id: 'reserve',
        detail: exposed,
        section: 'Q05',
        type: 'money',
        required: true,
        allow: [...all],
        text: 'De ese dinero, ¿cuánto está guardado para emergencias?',
        relevance: 'Colchón separado del gasto corriente.',
        missing: 'No se distinguirá el colchón del resto.',
      },
      {
        id: 'unexpected_cover',
        detail: exposed,
        section: 'Q05',
        type: 'money',
        required: true,
        allow: [...all],
        text: 'Ante un imprevisto hoy, ¿hasta cuánto podrías pagar sin pedir prestado?',
        help: 'Si no podrías pagar nada, pon 0.',
        relevance: 'Respuesta ante imprevistos.',
        missing: 'No se podrá valorar la respuesta a un imprevisto.',
      },
      {
        id: 'restricted',
        section: 'Q05',
        type: 'yesno',
        required: true,
        allow: [...all],
        text: '¿Hay parte de ese dinero que no esté disponible de inmediato?',
        help: 'Por ejemplo, dinero bloqueado o con penalización.',
        relevance: 'Disponibilidad real del ahorro.',
        missing: 'Se desconoce si todo el ahorro está disponible.',
      },
      {
        id: 'restricted_amount',
        section: 'Q05',
        type: 'money',
        required: true,
        allow: [...all],
        appliesText: 'Hay ahorro no disponible',
        applies: (c) => c.known('restricted') === 'yes',
        text: '¿Cuánto dinero no está disponible?',
        relevance: 'Liquidez efectiva.',
        missing: 'La liquidez disponible queda sin precisar.',
      },
      {
        id: 'restricted_own',
        section: 'Q05',
        type: 'money',
        required: true,
        allow: [...all],
        appliesText:
          'Combinado con varias personas adultas y dinero no disponible',
        applies: (c) =>
          c.mode === 'combined' && many(c) && c.known('restricted') === 'yes',
        text: '¿Cuánto de lo no disponible es tuyo?',
        relevance: 'Liquidez individual.',
        missing: 'No se conocerá tu dinero disponible.',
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
            ? '¿Qué bienes o inversiones hay en el hogar?'
            : '¿Qué bienes o inversiones tienes?',
        help: 'El dinero en cuentas ya está contado.',
        options: [...assetTypes, none('Ninguno')],
        relevance: 'Patrimonio, separando lo líquido de lo que no lo es.',
        missing: 'El patrimonio queda sin conocer.',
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
          appliesText: `Se ha marcado «${type.label}» y hay otras personas implicadas`,
          applies: (c) => others(c) && has(c.known('asset_types'), type.id),
          text: `¿Cuántos hay de este tipo: ${type.label.toLowerCase()}?`,
          help: 'Útil si son de personas distintas.',
          relevance: 'Permite titulares distintos.',
          missing: 'Se preguntará por uno solo, con su valor total.',
        })),
    ],
  },
  {
    repeat: 'asset',
    questions: [
      {
        id: 'asset_value',
        short: 'Valor aproximado',
        detail: wealth,
        section: 'Q06',
        type: 'money',
        required: true,
        allow: [...all],
        text: (c) => `¿Cuál es el valor aproximado de: ${debtName(c)}?`,
        help: 'El valor completo, aunque sea compartido. No restes deudas.',
        relevance: 'Activo del patrimonio.',
        missing: 'El patrimonio queda incompleto.',
      },
      {
        id: 'asset_owner',
        short: 'A nombre de quién está',
        detail: ownership,
        section: 'Q06',
        type: 'single',
        required: true,
        allow: [...all],
        appliesText: ownerText,
        applies: ownerApplies,
        text: (c) => `¿A nombre de quién está: ${debtName(c)}?`,
        options: ownerOptions('Tuyo', 'Compartido'),
        relevance: 'Titularidad legal.',
        missing: 'No se asigna a nadie ni se reparte.',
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
            '¿Con qué frecuencia haces compras no planificadas?',
            'Gasto no planificado.',
          ],
          [
            'unneeded',
            '¿Con qué frecuencia compras algo que después apenas utilizas?',
            'Gasto prescindible.',
          ],
          [
            'overspend',
            '¿Con qué frecuencia tus gastos superan tus ingresos?',
            'Gasto por encima del ingreso.',
          ],
          [
            'avoidance',
            '¿Con qué frecuencia pospones revisar tus cuentas o las cartas del banco?',
            'Evitación financiera.',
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
                'faltan datos para comparar ingresos y gastos con cifras',
              ),
            }
          : { detail: tension }),
        type: 'single',
        required: true,
        allow: [...all],
        options: frequency,
        text,
        relevance,
        missing: 'No se valorará este hábito.',
      })),
      {
        id: 'hidden',
        detail: tension,
        section: 'Q07',
        type: 'single',
        required: true,
        allow: [...all],
        options: frequency,
        appliesText:
          'No vive sin nadie más, o el hogar tiene dos o más personas adultas',
        applies: (c) => notAlone(c) || many(c),
        text: '¿Hay compras o deudas tuyas que en casa no se conocen?',
        help: 'Solo sobre ti. Quien mire esta pantalla podrá verlo.',
        relevance: 'Obligaciones ocultas que afectan al hogar.',
        missing: 'No se valorará este hábito.',
      },
      {
        id: 'budget',
        detail: tension,
        section: 'Q07',
        type: 'single',
        required: true,
        allow: [...all],
        text: '¿Sigues un presupuesto?',
        options: opts(
          ['yes', 'Sí, y lo cumplo'],
          ['partly', 'A medias'],
          ['no', 'No tengo'],
        ),
        relevance: 'Planificación del gasto.',
        missing: 'No se valorará la planificación.',
      },
      {
        id: 'credit_compare',
        detail: tension,
        section: 'Q07',
        type: 'single',
        required: true,
        allow: [...withNA],
        appliesText: 'Hay alguna deuda',
        applies: (c) => debtTypes.some((t) => has(c.known('debt_types'), t.id)),
        text: 'Antes de pedir crédito, ¿comparas lo que cuesta en total?',
        options: opts(
          ['always', 'Siempre'],
          ['sometimes', 'A veces'],
          ['never', 'No'],
        ),
        relevance: 'Forma de decidir sobre el crédito.',
        missing: 'No se valorará este hábito.',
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
            ? 'Sin ingresos, ¿cuánto tiempo podría el hogar cubrir sus gastos?'
            : 'Sin ingresos, ¿cuánto tiempo podrías cubrir tus gastos?',
        options: months,
        relevance: 'Resistencia ante la pérdida de ingresos.',
        missing: 'No se conocerá la resistencia percibida.',
      },
      {
        id: 'drop30',
        detail: resilience,
        section: 'Q08',
        type: 'single',
        required: true,
        critical: true,
        allow: [...all],
        text: 'Si los ingresos bajaran un 30 %, ¿qué pasaría?',
        options: opts(
          ['fine', 'Se podría pagar todo'],
          ['cut', 'Habría que recortar gastos no básicos'],
          ['essentials', 'Costaría pagar gastos básicos'],
          ['debts', 'No se podrían pagar las deudas'],
        ),
        relevance: 'Escenario adverso.',
        missing: 'No se valorará el escenario de caída de ingresos.',
      },
      {
        id: 'drop30_first',
        detail: because('con un 30 % menos costaría pagarlo todo'),
        section: 'Q08',
        type: 'multi',
        required: true,
        allow: [...all],
        appliesText: 'Con un 30 % menos costaría pagar lo básico o las deudas',
        applies: (c) =>
          ['essentials', 'debts'].includes(c.known('drop30') as string),
        text: '¿Qué pagos costaría más mantener?',
        options: opts(
          ['housing', 'Vivienda'],
          ['utilities', 'Suministros'],
          ['food', 'Alimentación'],
          ['debts', 'Deudas'],
          ['dependants', 'Cuidado de dependientes'],
          ['other', 'Otros'],
        ),
        relevance: 'Obligaciones en riesgo.',
        missing: 'No se sabrá qué pagos peligran.',
      },
      {
        id: 'support',
        detail: exposed,
        section: 'Q08',
        type: 'yesno',
        required: true,
        allow: [...all],
        text: 'En una emergencia, ¿alguien podría ayudarte con dinero?',
        relevance: 'Apoyo externo.',
        missing: 'No se tendrá en cuenta ningún apoyo.',
      },
      {
        id: 'surprises',
        detail: exposed,
        section: 'Q08',
        type: 'single',
        required: true,
        allow: [...all],
        text: 'En el último año, ¿cuántos gastos imprevistos importantes hubo?',
        options: opts(
          ['none', 'Ninguno'],
          ['one', 'Uno'],
          ['several', 'Varios'],
        ),
        relevance: 'Frecuencia de imprevistos.',
        missing: 'No se conocerá la frecuencia de imprevistos.',
      },
      {
        id: 'distress',
        detail: tension,
        section: 'Q08',
        type: 'multi',
        allow: [...all],
        text: '¿Hay en marcha alguna de estas situaciones?',
        help: (c) =>
          household(c)
            ? 'Es opcional. Lo que marques puede verse en los resultados del hogar.'
            : 'Es opcional.',
        options: [
          ...opts(
            ['embargo', 'Un embargo'],
            [
              'eviction',
              'Un desahucio, una ejecución o una demanda por impago',
            ],
            ['insolvency', 'Un concurso o una exoneración de deudas'],
          ),
          none('Ninguna'),
        ],
        relevance: 'Situaciones graves que requieren ayuda especializada.',
        missing: 'No se tendrán en cuenta.',
      },
      {
        id: 'one_payer',
        detail: shaky,
        section: 'Q08',
        type: 'yesno',
        required: true,
        allow: [...all],
        appliesText: 'Modo personal con ingresos de una sola fuente',
        applies: (c) =>
          c.mode === 'personal' &&
          (c.known('income_sources', 'a1') as string[] | undefined)?.length ===
            1,
        text: '¿Todos esos ingresos proceden de una sola empresa, cliente o pagador?',
        relevance: 'Concentración de ingresos.',
        missing: 'No se valorará la concentración.',
      },
      {
        id: 'earner_backup',
        detail: because('solo una persona del hogar tiene ingresos'),
        section: 'Q08',
        type: 'yesno',
        required: true,
        allow: [...all],
        appliesText:
          'Hogar con dos o más personas adultas y una sola con ingresos (las demás sin ellos, confirmado)',
        applies: (c) => many(c) && singleEarner(c),
        text: '¿Podría otra persona del hogar empezar a ingresar pronto?',
        relevance: 'Capacidad de reacción.',
        missing: 'No se tendrá en cuenta otra fuente.',
      },
    ],
  },
  // Follow-ups for the detection engine. Amounts here break down figures
  // already declared: they are never added to any total.
  {
    questions: [
      {
        ...follow('housing', 'queremos entender cuánto pesa la vivienda'),
        id: 'home_tenure',
        type: 'single',
        allow: [...all],
        text: '¿En qué situación está la vivienda habitual?',
        options: opts(
          ['rent', 'De alquiler'],
          ['mortgage', 'En propiedad, con hipoteca'],
          ['owned', 'En propiedad, sin hipoteca'],
          ['free', 'Cedida o sin coste'],
        ),
        relevance: 'Distingue alquiler y propiedad.',
        missing: 'No se sabrá si el pago de vivienda es alquiler o propiedad.',
      },
      {
        ...follow('housing', 'queremos entender cuánto pesa la vivienda'),
        id: 'home_annual',
        type: 'money',
        periods: ['annual', 'quarterly', 'monthly'],
        allow: [...withNA],
        appliesText: 'La vivienda no es cedida',
        applies: (c) => c.known('home_tenure') !== 'free',
        text: 'De los gastos anuales que has indicado, ¿cuánto es de la vivienda?',
        help: 'IBI, seguro de casa y arreglos. No se suma otra vez.',
        relevance: 'Coste completo de la vivienda.',
        missing: 'El coste completo de la vivienda queda incompleto.',
      },
      {
        ...follow('housing', 'queremos entender cuánto pesa la vivienda'),
        id: 'home_alternative',
        type: 'yesno',
        allow: [...all],
        text: '¿Hay una opción de vivienda más barata que sea realista?',
        help: 'Cuenta dónde necesitas vivir y con quién.',
        relevance: 'Contexto: no todo coste alto se puede cambiar.',
        missing: 'No se sabrá si hay margen para cambiar.',
      },
    ],
  },
  {
    repeat: 'debt',
    questions: [
      {
        ...follow('card', 'el dinero no está alcanzando y hay una tarjeta'),
        id: 'card_advance',
        type: 'yesno',
        allow: [...all],
        appliesText: 'La deuda es una tarjeta de crédito',
        applies: (c) => c.instance.type === 'credit_card',
        text: '¿Sacas dinero en efectivo a crédito con esta tarjeta?',
        relevance: 'Disposiciones de efectivo a crédito.',
        missing: 'No se sabrá si se saca efectivo a crédito.',
      },
    ],
  },
  {
    questions: [
      {
        ...follow('vehicle', 'el dinero no está alcanzando y hay vehículo'),
        id: 'vehicle_need',
        type: 'single',
        allow: [...all],
        appliesText: 'Hay algún vehículo',
        applies: hasVehicle,
        text: '¿Para qué hace falta el vehículo?',
        options: opts(
          ['work', 'Para trabajar, sin otra alternativa'],
          ['care', 'Para cuidar o llevar a otras personas, sin alternativa'],
          ['access', 'Por movilidad o discapacidad'],
          ['optional', 'Hay alternativas razonables'],
        ),
        relevance: 'Contexto antes de valorar su coste.',
        missing: 'No se sabrá si el vehículo es esencial.',
      },
      {
        ...follow('vehicle', 'el dinero no está alcanzando y hay vehículo'),
        id: 'vehicle_loan',
        type: 'money',
        periods: monthly,
        allow: [...all],
        appliesText: 'Hay algún vehículo',
        applies: hasVehicle,
        text: 'De las cuotas, ¿cuánto al mes es por vehículos?',
        help: 'Si no hay financiación, pon 0. No se suma otra vez.',
        relevance: 'Separa la financiación del coste de uso.',
        missing: 'El coste del vehículo queda incompleto.',
      },
      {
        ...follow('vehicle', 'el dinero no está alcanzando y hay vehículo'),
        id: 'vehicle_running',
        type: 'money',
        periods: ['monthly', 'weekly'],
        allow: [...all],
        appliesText: 'Hay algún vehículo',
        applies: hasVehicle,
        text: '¿Cuánto cuesta usar el vehículo?',
        help: 'Combustible o luz, aparcamiento y peajes. No se suma otra vez.',
        relevance: 'Coste de uso del vehículo.',
        missing: 'El coste del vehículo queda incompleto.',
      },
      {
        ...follow('vehicle', 'el dinero no está alcanzando y hay vehículo'),
        id: 'vehicle_fixed',
        type: 'money',
        periods: ['annual', 'monthly'],
        allow: [...all],
        appliesText: 'Hay algún vehículo',
        applies: hasVehicle,
        breakdown: [
          { id: 'insurance', label: 'Seguro' },
          { id: 'taxes', label: 'Impuestos' },
          { id: 'garage', label: 'Taller y reparaciones' },
        ],
        text: '¿Cuánto pagas de seguro, impuestos y taller?',
        help: 'Incluye reparaciones. No se suma otra vez.',
        relevance: 'Coste fijo del vehículo.',
        missing: 'El coste del vehículo queda incompleto.',
      },
      {
        ...follow('small', 'el dinero no está alcanzando'),
        id: 'small_count',
        type: 'count',
        min: 0,
        max: 100,
        allow: [...all],
        text: 'En una semana normal, ¿cuántas compras pequeñas haces?',
        help: 'Cafés, comida a domicilio, compras rápidas o dentro de aplicaciones. Pon 0 si ninguna.',
        relevance: 'Gasto pequeño que se repite.',
        missing: 'No se revisarán las compras pequeñas.',
      },
      {
        ...follow('small', 'el dinero no está alcanzando'),
        id: 'small_each',
        type: 'money',
        allow: [...all],
        appliesText: 'Hay compras pequeñas',
        applies: (c) => num(c.known('small_count')) > 0,
        text: '¿Cuánto suele costar cada una?',
        relevance: 'Importe del gasto pequeño.',
        missing: 'No se puede calcular cuánto suman.',
      },
      {
        ...follow('small', 'el dinero no está alcanzando'),
        id: 'small_value',
        type: 'single',
        allow: [...all],
        appliesText: 'Hay compras pequeñas',
        applies: (c) => num(c.known('small_count')) > 0,
        text: '¿Te merecen la pena esas compras?',
        options: opts(['yes', 'Sí'], ['partly', 'Solo en parte'], ['no', 'No']),
        relevance: 'No todo gasto pequeño sobra.',
        missing: 'No se sabrá si hay margen ahí.',
      },
      {
        ...follow('subscriptions', 'pagas suscripciones'),
        id: 'subs_issues',
        type: 'multi',
        allow: [...all],
        text: '¿Se da alguna de estas situaciones con las suscripciones?',
        options: [
          ...opts(
            ['duplicate', 'Hay servicios repetidos'],
            ['unused', 'Alguna casi no se usa'],
            ['premium', 'Se paga un plan superior al necesario'],
          ),
          none('Nada de esto'),
        ],
        relevance: 'Suscripciones que sobran.',
        missing: 'No se revisarán las suscripciones.',
      },
      {
        ...follow('subscriptions', 'alguna suscripción puede sobrar'),
        id: 'subs_waste',
        type: 'money',
        periods: recurring,
        allow: [...all],
        appliesText: 'Hay suscripciones repetidas, sin uso o por encima',
        applies: hasSubscriptionIssue,
        text: '¿Cuánto suman al mes las que sobran o lo que se paga de más?',
        help: 'Es parte de lo que ya has indicado: no se suma otra vez.',
        relevance: 'Importe que podría sobrar.',
        missing: 'No se puede calcular cuánto es.',
      },
      {
        ...follow('subscriptions', 'alguna suscripción puede sobrar'),
        id: 'subs_cancel',
        type: 'single',
        allow: [...all],
        appliesText: 'Hay suscripciones repetidas, sin uso o por encima',
        applies: hasSubscriptionIssue,
        text: '¿Se pueden dar de baja o cambiar?',
        options: opts(
          ['now', 'Sí, sin coste'],
          ['later', 'Más adelante: hay permanencia'],
          ['no', 'No'],
        ),
        relevance: 'Solo cuenta como ahorro lo que se puede cambiar.',
        missing: 'No se estimará ningún ahorro.',
      },
      ...spendQuestions,
      {
        id: 'upcoming',
        section: 'Q11',
        detail: because('un pago grande cercano puede cambiar la situación'),
        required: true,
        type: 'money',
        allow: [...all],
        text: '¿Cuánto suman los pagos grandes de los próximos tres meses?',
        help: 'Los que no son de cada mes: seguro, impuestos o una avería. Si no hay, pon 0.',
        relevance: 'Obligaciones próximas.',
        missing: 'No se sabrá si hay pagos grandes a la vista.',
      },
    ],
  },
  {
    repeat: 'adult',
    questions: [
      {
        ...follow('season', 'los ingresos pueden variar durante el año'),
        id: 'season_low',
        type: 'yesno',
        allow: [...all],
        appliesText: 'Con ingresos irregulares, temporales o por cuenta propia',
        applies: unsteady,
        text: who(
          '¿Hay épocas del año en las que ingresas bastante menos?',
          '¿Hay épocas del año en las que {x} ingresa bastante menos?',
        ),
        relevance: 'Estacionalidad que tres meses no recogen.',
        missing: 'No se tendrá en cuenta la temporada baja.',
      },
      {
        ...follow('season', 'los ingresos pueden variar durante el año'),
        id: 'season_income',
        type: 'money',
        periods: monthly,
        allow: [...all],
        appliesText: 'Hay temporada baja',
        applies: (c) => unsteady(c) && c.known('season_low') === 'yes',
        text: who(
          'En esos meses, ¿cuánto ingresas al mes?',
          'En esos meses, ¿cuánto ingresa {x} al mes?',
        ),
        help: 'Importe neto, después de impuestos.',
        relevance: 'Ingreso en temporada baja.',
        missing: 'No se podrá comparar la temporada baja con los gastos.',
      },
    ],
  },
];

function singleEarner(c: Context): boolean {
  const answers = c.adults.map((a) => c.known('income_has', a.key));
  return (
    answers.filter((a) => a === 'yes').length === 1 &&
    answers.filter((a) => a === 'no').length === c.adults.length - 1
  );
}

/** Asked in section Q09 only when the expenses exceed the income. */
export const deficitQuestion: Question = {
  id: 'deficit_cover',
  section: 'Q09',
  type: 'multi',
  required: true,
  allow: [...all],
  appliesText:
    'Los gastos y cuotas declarados superan con seguridad a los ingresos',
  text: 'Los gastos y cuotas superan a los ingresos. ¿Cómo se cubre la diferencia?',
  help: 'No es un juicio: sirve para entender la situación.',
  options: [
    ...opts(
      ['savings', 'Con ahorros'],
      ['credit', 'Con crédito'],
      ['family', 'Con ayuda de otras personas'],
      ['unpaid', 'Quedan pagos pendientes'],
    ),
    {
      id: 'estimate',
      label: 'No se cubre: alguna cifra está mal',
      exclusive: true,
    },
  ],
  relevance: 'Retiradas de ahorro, endeudamiento e impagos.',
  missing: 'El indicador de margen queda como no fiable.',
};

export const clarifyOptions = opts(
  ['fix', 'Quiero corregir las cifras'],
  ['explained', 'Son correctas'],
  ['unsure', 'No lo tengo claro'],
);
