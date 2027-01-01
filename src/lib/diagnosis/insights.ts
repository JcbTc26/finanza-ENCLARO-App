import { intlTag } from '../i18n/locale';
import { t } from '../i18n';
import { CARD_EXCLUDED } from '../detection/base';
import { euros, money, percent } from '../detection/base';
import { screening } from '../detection/sources';
import { mortgagePayments } from '../detection/triggers';
import { formatEuros, type Range } from '../questionnaire/money';
import { lumpyExpenses } from '../questionnaire/totals';
import {
  answered,
  calc,
  complete,
  find,
  isDeclared,
  late,
  statement,
  type Ctx,
} from './context';
import type { Projection } from './upcoming';
import {
  dimensionLabels,
  type DebtLine,
  type Dimension,
  type Distribution,
  type Figure,
  type Lens,
  type Problem,
  type Scenario,
  type Slice,
  type Statement,
  type Strength,
} from './types';

const annual = (r: Range): Range => ({ min: r.min * 12, max: r.max * 12 });
/** Hundredths of a month that `cash` covers of a monthly `need`. */
const monthsOf = (cash: Range, need: Range): Range | null =>
  need.min > 0
    ? {
        min: Math.round((cash.min * 100) / need.max),
        max: Math.round((cash.max * 100) / need.min),
      }
    : null;
const share = (part: Range, whole: Range): Range | null =>
  whole.min > 0
    ? {
        min: Math.round((part.min * 10_000) / whole.max),
        max: Math.round((part.max * 10_000) / whole.min),
      }
    : null;
export const monthsText = ({ min, max }: Range) => {
  const show = (n: number) =>
    (n / 100).toLocaleString(intlTag(), { maximumFractionDigits: 1 });
  return show(min) === show(max)
    ? t('common.meses', show(min))
    : t('diagnosis.insights.entre_y_meses', show(min), show(max));
};

/** Headline figures of a view, taken from P02 rather than recalculated. */
export function figures(ctx: Ctx, projection: Projection): Figure[] {
  const out: Figure[] = [];
  const view = ctx.figures;
  const { base, main, scope } = ctx;
  const push = (f: Figure) => out.push(f);
  const monthly = (
    id: string,
    label: string,
    amount: Range,
    refs: string[],
    extra: Partial<Figure> = {},
  ) =>
    push({
      id,
      label,
      kind: 'calculation',
      amount,
      period: 'month',
      annual: annual(amount),
      refs,
      ...extra,
    });

  const flow = complete(view.cashFlow);
  const income = complete(view.income);
  if (flow) {
    // A negative margin weighs most against the lowest income.
    const of = (part: number, whole: number) =>
      Math.round((part * 10_000) / whole);
    monthly(
      'monthly_margin',
      t('diagnosis.insights.margen_mensual'),
      flow,
      calc(ctx, 'cashFlow'),
      {
        ...(income &&
          income.min > 0 && {
            ratio: {
              min: of(flow.min, flow.min < 0 ? income.min : income.max),
              max: of(flow.max, flow.max < 0 ? income.max : income.min),
            },
          }),
      },
    );
  }
  const cash = ctx.main ? complete(view.availableCash) : null;
  if (cash) {
    push({
      id: 'available_cash',
      label: t('diagnosis.insights.dinero_disponible'),
      kind: 'calculation',
      amount: cash,
      period: 'once',
      refs: calc(ctx, 'availableCash'),
    });
  }
  const restricted = ctx.main ? complete(view.restrictedCash) : null;
  if (restricted && restricted.max > 0) {
    push({
      id: 'restricted_cash',
      label: t('diagnosis.insights.dinero_que_no_esta_disponible'),
      kind: 'calculation',
      amount: restricted,
      period: 'once',
      refs: answered(ctx, 'restricted', 'restricted_amount'),
    });
  }
  const worth = complete(view.netWorth);
  if (worth) {
    push({
      id: 'net_worth',
      label: t('diagnosis.insights.patrimonio_neto'),
      kind: 'calculation',
      amount: worth,
      period: 'once',
      refs: calc(ctx, 'assets', 'liabilities', 'netWorth'),
    });
  }
  if (main) {
    const rent = base.amount('exp_housing');
    const loan = mortgagePayments(ctx.questionnaire.facts, ctx.perspective);
    if (rent && !loan.missing.length && rent.max + loan.max > 0) {
      const amount = { min: rent.min + loan.min, max: rent.max + loan.max };
      const ratio = income && share(amount, income);
      monthly(
        'housing_burden',
        t('diagnosis.insights.vivienda_alquiler_o_comunidad_e'),
        amount,
        answered(ctx, 'exp_housing', 'debt_payment'),
        {
          ...(ratio && { ratio }),
          note: t('diagnosis.insights.no_incluye_suministros_ni_gastos'),
        },
      );
    }
    const car = ctx.signals.find(
      (s) => s.rule.startsWith('vehicle.') && s.impact,
    );
    if (car) {
      const ratio = income && share(car.impact!.monthly, income);
      monthly(
        'vehicle_burden',
        t('diagnosis.insights.vehiculo'),
        car.impact!.monthly,
        car.refs,
        {
          ...(ratio && { ratio }),
          note: t('diagnosis.insights.forma_parte_de_gastos_y'),
        },
      );
    }
  }
  const debt = complete(view.debtService);
  if (debt && debt.max > 0) {
    const ratio = complete(view.debtServiceRatio);
    monthly(
      'debt_commitments',
      t('diagnosis.insights.cuotas_de_deudas'),
      debt,
      calc(ctx, 'debtService', 'debtServiceRatio'),
      { ...(ratio && { ratio }) },
    );
  }
  const owed = base.amount('other_liabilities');
  if (main && owed && owed.max > 0) {
    const overdue = base.known('other_overdue');
    push({
      id: 'other_owed',
      label: t('diagnosis.insights.impuestos_recibos_y_otros_importes'),
      kind: 'calculation',
      amount: owed,
      period: 'once',
      note:
        overdue === 'no'
          ? t('diagnosis.insights.indicas_que_no_hay_nada')
          : overdue === 'yes'
            ? t('diagnosis.insights.incluye_lo_vencido_no_se')
            : t('diagnosis.insights.no_sabemos_si_esta_vencido'),
      refs: answered(ctx, 'other_liabilities', 'other_overdue'),
    });
  }
  const covered = complete(view.essentialAndDebtCoverage);
  if (main && covered) {
    push({
      id: 'emergency_coverage',
      label: t('diagnosis.insights.meses_de_gastos_esenciales_y'),
      kind: 'calculation',
      months: covered,
      refs: calc(ctx, 'availableCash', 'essentialAndDebtCoverage'),
    });
  }
  const concentration =
    ctx.perspective === 'household' &&
    ctx.calculation.household &&
    ctx.questionnaire.facts.adults.length > 1
      ? complete(ctx.calculation.household.incomeConcentration)
      : null;
  if (concentration) {
    push({
      id: 'income_concentration',
      label: t('diagnosis.insights.parte_del_ingreso_del_hogar'),
      kind: 'calculation',
      ratio: concentration,
      refs: calc(ctx, 'income'),
    });
  }
  // Listed one by one: they may overlap, so they are never added up.
  for (const signal of ctx.signals) {
    if (signal.impact?.kind !== 'possible_saving') continue;
    push({
      id: `possible_saving:${signal.rule}`,
      label: signal.title,
      kind: 'estimate',
      amount: signal.impact.monthly,
      period: 'month',
      annual: signal.impact.annual,
      note: t('diagnosis.insights.es_parte_del_gasto_ya'),
      refs: signal.refs,
    });
  }
  if (main && projection.upcoming && projection.upcoming.max > 0) {
    push({
      id: 'upcoming_payments',
      label: t('diagnosis.insights.pagos_grandes_en_los_proximos'),
      kind: 'estimate',
      amount: projection.upcoming,
      period: 'quarter',
      refs: answered(ctx, 'upcoming'),
    });
  }
  if (scope.cardExcluded && flow) {
    const margin = out.find((f) => f.id === 'monthly_margin')!;
    margin.note = CARD_EXCLUDED();
  }
  return out;
}

/** Cents of rounding between a total and the sum of its monthly parts. */
const near = (a: Range, b: Range) =>
  Math.abs(a.min - b.min) <= 2 && Math.abs(a.max - b.max) <= 2;

export function distribution(ctx: Ctx): Distribution {
  const view = ctx.figures;
  const income = complete(view.income);
  const spending = complete(view.expenses);
  const debt = complete(view.debtService);
  const essential = complete(view.essentialExpenses);
  const other = complete(view.nonEssentialExpenses);
  const irregular = complete(view.irregularExpenses);
  const flow = (amount: Range) => ({ amount, annual: annual(amount) });
  const out =
    spending && debt
      ? { min: spending.min + debt.min, max: spending.max + debt.max }
      : null;
  const slices: Slice[] = [];
  const add = (id: Slice['id'], label: string, amount: Range) => {
    if (amount.max <= 0) return;
    slices.push({
      id,
      label,
      ...flow(amount),
      share: income ? share(amount, income) : null,
    });
  };
  if (spending && debt) {
    const split =
      essential &&
      other &&
      irregular &&
      near(spending, {
        min: essential.min + other.min + irregular.min,
        max: essential.max + other.max + irregular.max,
      });
    if (split) {
      add('essential', t('diagnosis.insights.gastos_esenciales'), essential);
      add('non_essential', t('diagnosis.insights.gastos_prescindibles'), other);
      add(
        'irregular',
        t('diagnosis.insights.gastos_anuales_repartidos_por_mes'),
        irregular,
      );
    } else add('spending', t('diagnosis.insights.gastos'), spending);
    add('debt', t('diagnosis.insights.cuotas_de_deudas'), debt);
  }
  return {
    income: income ? flow(income) : null,
    out: out ? flow(out) : null,
    slices,
  };
}

/** Arithmetic "what ifs" over declared figures. None is a forecast. */
export function scenarios(ctx: Ctx): Scenario[] {
  const out: Scenario[] = [];
  const view = ctx.figures;
  const income = complete(view.income);
  const spending = complete(view.expenses);
  const debt = complete(view.debtService);
  const cash = ctx.main ? complete(view.availableCash) : null;
  const need = ctx.main ? ctx.scope.committed : null;
  const spent =
    spending && debt
      ? { min: spending.min + debt.min, max: spending.max + debt.max }
      : null;
  const margin = (earned: Range): Range | null =>
    spent && { min: earned.min - spent.max, max: earned.max - spent.min };
  const lasts = (flow: Range | null) =>
    cash && flow && flow.max < 0
      ? monthsOf(cash, { min: -flow.max, max: -flow.min })
      : null;
  const add = (
    id: string,
    title: string,
    assumption: string,
    flow: Range | null,
    months: Range | null,
    refs: string[],
  ) => {
    if (!flow && !months) return;
    const parts = [
      flow &&
        (flow.min >= 0
          ? t('diagnosis.insights.quedarian_al_mes', euros(flow))
          : flow.max < 0
            ? t(
                'diagnosis.insights.faltarian_al_mes',
                euros({ min: -flow.max, max: -flow.min }),
              )
            : t(
                'diagnosis.insights.el_margen_iria_de_a',
                money(flow.min),
                money(flow.max),
              )),
      months &&
        t(
          'diagnosis.insights.el_dinero_disponible_daria_para',
          monthsText(months),
        ),
    ].filter(Boolean);
    out.push({
      id,
      title,
      kind: 'simulation',
      assumption,
      monthlyMargin: flow,
      monthsCovered: months,
      text: t('diagnosis.insights.simulacion', parts.join(' ')),
      refs,
    });
  };

  if (income && income.max > 0) {
    const flow = margin({
      min: Math.round(income.min * 0.7),
      max: Math.round(income.max * 0.7),
    });
    add(
      'income_drop_30',
      t('diagnosis.insights.si_los_ingresos_bajaran_un'),
      t('diagnosis.insights.ingresos_un_30_menores_con'),
      flow,
      lasts(flow),
      calc(ctx, 'income', 'expenses', 'debtService'),
    );
  }
  if (cash && need) {
    add(
      'no_income',
      t('diagnosis.insights.si_dejara_de_entrar_dinero'),
      t('diagnosis.insights.sin_ningun_ingreso_ni_prestacion'),
      null,
      monthsOf(cash, need),
      calc(ctx, 'availableCash', 'essentialExpenses', 'debtService'),
    );
  }
  const { adults } = ctx.questionnaire.facts;
  if (ctx.perspective === 'household' && adults.length > 1 && income) {
    const each = adults.map((a) => ctx.base.monthlyIncome(a));
    if (each.every((e) => e !== null)) {
      const top = each.reduce((a, b) => (b!.min > a!.min ? b : a))!;
      const flow = margin({
        min: income.min - top.min,
        max: income.max - top.max,
      });
      if (top.min > 0) {
        add(
          'without_main_income',
          t('diagnosis.insights.sin_el_ingreso_mas_alto'),
          t('diagnosis.insights.desaparece_el_ingreso_mayor_sin'),
          flow,
          lasts(flow),
          calc(ctx, 'income', 'expenses', 'debtService'),
        );
      }
    }
  }
  for (const adult of ctx.people) {
    if (ctx.base.known('income_change', adult.key) !== 'down') continue;
    const next = ctx.base.amount('income_expected', adult.key);
    const usual = ctx.base.monthlyIncome(adult);
    if (!next || !usual || !income) continue;
    const flow = margin({
      min: income.min - usual.min + next.min,
      max: income.max - usual.max + next.max,
    });
    add(
      `expected_drop:${adult.key}`,
      t('diagnosis.insights.cuando_llegue_la_bajada_prevista'),
      t('diagnosis.insights.el_ingreso_esperado_que_has'),
      flow,
      lasts(flow),
      answered(ctx, 'income_change', 'income_expected'),
    );
  }
  return out;
}

/** Only what the data supports, and never as a way to offset a problem. */
export function strengths(ctx: Ctx, list: Dimension[]): Strength[] {
  const out: Strength[] = [];
  const view = ctx.figures;
  const { base } = ctx;
  const { facts } = ctx.questionnaire;
  const clean = (id: Dimension['id']) =>
    !list
      .find((d) => d.id === id)!
      .blockers.some((b) => b.reason === 'contradiction');
  const add = (id: string, text: string, refs: string[]) =>
    out.push({ id, text, refs });

  const flow = complete(view.cashFlow);
  if (flow && flow.min > 0 && clean('sustainability')) {
    add(
      'positive_margin',
      t('diagnosis.insights.cada_mes_quedan_despues_de', euros(flow)),
      calc(ctx, 'cashFlow'),
    );
  }
  const savingId =
    ctx.perspective === 'individual' && facts.adults.length > 1
      ? 'saving_own'
      : 'saving_monthly';
  const saving = base.amount(savingId);
  if (saving && saving.min > 0 && clean('sustainability')) {
    // A normal month does not carry the yearly payments: say why they differ.
    const apart =
      flow &&
      flow.min >= 0 &&
      saving.min > flow.max &&
      lumpyExpenses(facts, ctx.perspective).max > 0;
    add(
      'saves',
      t(
        'diagnosis.insights.indicas_un_ahorro_de_en',
        euros(saving),
        apart ? t('diagnosis.insights.los_pagos_que_no_son', euros(flow)) : '',
      ),
      answered(ctx, savingId),
    );
  }
  const covered = complete(view.essentialAndDebtCoverage);
  if (
    ctx.main &&
    covered &&
    covered.min >= screening.bufferMonths * 100 &&
    clean('liquidity')
  ) {
    add(
      'buffer',
      t(
        'diagnosis.insights.el_dinero_disponible_cubre_de',
        monthsText(covered),
      ),
      calc(ctx, 'availableCash', 'essentialAndDebtCoverage'),
    );
  }
  const types = base.known('debt_types');
  const overdue = base.known('other_overdue');
  const onTime =
    Array.isArray(types) &&
    overdue === 'no' &&
    facts.debts.every((d) => base.known('debt_arrears', d.key) === 'no');
  if (onTime && !late(ctx) && !find(ctx, 'distress.reported')) {
    add(
      'no_arrears',
      t('diagnosis.insights.indicas_que_no_hay_pagos'),
      answered(ctx, 'debt_types', 'debt_arrears', 'other_overdue'),
    );
  }
  if (Array.isArray(types) && !facts.debts.length) {
    add(
      'no_debt',
      t('diagnosis.insights.indicas_que_no_hay_deudas'),
      answered(ctx, 'debt_types'),
    );
  }
  return out;
}

/** D3: declared resilience stays context, set against the figures. */
export function declared(ctx: Ctx): Statement[] {
  const out: Statement[] = [];
  const { base } = ctx;
  if (!ctx.main) return out;
  const view = ctx.figures;
  const cash = complete(view.availableCash);
  const covered = complete(view.essentialAndDebtCoverage);
  const unsettled = (prefix: string) =>
    ctx.questionnaire.unresolved.find((c) => c.id.startsWith(prefix));
  let compared = false;
  const say = (id: string, text: string, extra: string[] = []) =>
    out.push(
      statement('fact', 'resilience', text, [...answered(ctx, id), ...extra]),
    );

  const months = base.known('loss_months') as string | undefined;
  const bands: Record<string, [string, number, number]> = {
    under1: [t('diagnosis.insights.menos_de_un_mes'), 0, 99],
    '1to3': [t('diagnosis.insights.entre_uno_y_tres_meses'), 100, 300],
    '3to6': [t('diagnosis.insights.entre_tres_y_seis_meses'), 300, 600],
    over6: [t('diagnosis.insights.mas_de_seis_meses'), 600, Infinity],
  };
  const band = months ? bands[months] : undefined;
  if (band) {
    const [label, low, high] = band;
    const apart = covered && (covered.max < low || covered.min > high);
    compared = Boolean(apart);
    say(
      'loss_months',
      t(
        'diagnosis.insights.indicas_que_sin_ingresos_aguantarias',
        label,
        apart
          ? t(
              'diagnosis.insights.no_coincide_con_las_cifras',
              monthsText(covered),
            )
          : '',
      ),
      apart ? calc(ctx, 'essentialAndDebtCoverage') : [],
    );
  }
  for (const [id, prefix, words] of [
    [
      'unexpected_cover',
      'cushion',
      t('diagnosis.insights.podrias_pagar_un_imprevisto_de'),
    ],
    [
      'reserve',
      'reserve',
      t('diagnosis.insights.hay_guardado_para_emergencias'),
    ],
  ] as const) {
    const amount = base.amount(id);
    if (!amount || unsettled(prefix)) continue;
    const apart = cash && amount.min > cash.max;
    say(
      id,
      t(
        'diagnosis.insights.indicas_que',
        words,
        euros(amount),
        apart ? t('diagnosis.insights.supera_el_dinero_disponible_que') : '',
      ),
      apart ? calc(ctx, 'availableCash') : [],
    );
  }
  const drop = base.known('drop30') as string | undefined;
  const answers: Record<string, string> = {
    fine: t('diagnosis.insights.se_podria_pagar_todo'),
    cut: t('diagnosis.insights.habria_que_recortar_gastos_no'),
    essentials: t('diagnosis.insights.costaria_pagar_gastos_basicos'),
    debts: t('diagnosis.insights.no_se_podrian_pagar_las'),
  };
  if (drop && answers[drop]) {
    const income = complete(view.income);
    const need = ctx.scope.committed;
    const apart =
      (drop === 'fine' || drop === 'cut') &&
      income &&
      need &&
      income.max * 0.7 < need.min;
    say(
      'drop30',
      t(
        'diagnosis.insights.indicas_que_con_un_30',
        answers[drop],
        apart
          ? t(
              'diagnosis.insights.segun_las_cifras_con_un',
              cash && cash.min > 0
                ? t('diagnosis.insights.la_diferencia_podria_salir_un')
                : '',
            )
          : '',
      ),
      apart ? calc(ctx, 'income', 'essentialExpenses') : [],
    );
  }
  // An open doubt is shown as it is, instead of a second comparison.
  for (const c of ctx.questionnaire.unresolved.filter(
    (c) => isDeclared(c.id) && !(compared && c.id.startsWith('months')),
  )) {
    out.push(statement('fact', 'resilience', c.message, [`answer:${c.fix}`]));
  }
  // Possible help is shown privately and never counted as a resource.
  if (ctx.audience === 'private' && base.known('support') === 'yes') {
    out.push(
      statement(
        'fact',
        'resilience',
        t('diagnosis.insights.indicas_que_alguien_podria_ayudarte'),
        answered(ctx, 'support'),
        true,
      ),
    );
  }
  return out;
}

export function debts(ctx: Ctx): DebtLine[] {
  return ctx.calculation.items
    .filter((i) => i.kind === 'debt')
    .filter(
      (i) =>
        ctx.perspective === 'household' ||
        i.owner === null ||
        i.owner === 'a1' ||
        i.owner.startsWith('shared'),
    )
    .map((i) => {
      const rate = ctx.base.known('debt_rate', i.id);
      return {
        id: i.id,
        label: i.label,
        balance: i.total,
        payment: ctx.base.amount('debt_payment', i.id),
        rate:
          typeof rate === 'string'
            ? t('diagnosis.insights.tae', rate)
            : t('diagnosis.insights.tae_sin_indicar'),
        refs: [
          `answer:debt_balance:${i.id}`,
          `answer:debt_payment:${i.id}`,
          ...answered(ctx, 'debt_rate').filter((r) => r.endsWith(`:${i.id}`)),
        ],
      };
    });
}

/** D9: observable facts, with no state and no judgement of the arrangement. */
export function independence(ctx: Ctx): Statement[] {
  const { facts } = ctx.questionnaire;
  if (!ctx.own || facts.adults.length < 2) return [];
  const view = ctx.figures;
  const out: Statement[] = [];
  const say = (label: string, range: Range | null, refs: string[]) =>
    out.push(
      statement(
        range ? 'fact' : 'unknown',
        'note',
        `${label}: ${range ? euros(range) : t('diagnosis.insights.sin_conocer')}.`,
        refs,
        true,
      ),
    );
  say(
    t('diagnosis.insights.ingreso_propio_al_mes'),
    complete(view.income),
    calc(ctx, 'income'),
  );
  if (facts.asked('cash_own')) {
    say(
      t('diagnosis.insights.dinero_solo_tuyo'),
      ctx.base.amount('cash_own'),
      answered(ctx, 'cash_own'),
    );
  } else {
    out.push(
      statement(
        'unknown',
        'note',
        t('diagnosis.insights.dinero_propio_no_preguntado'),
        [],
        true,
      ),
    );
  }
  say(
    t('diagnosis.insights.deudas_de_las_que_respondes'),
    complete(view.debtExposure),
    calc(ctx, 'debtExposure'),
  );
  say(
    t('diagnosis.insights.cuotas_que_pagas_al_mes'),
    complete(view.debtService),
    calc(ctx, 'debtService'),
  );
  return out;
}

export function lenses(ctx: Ctx): Lens[] {
  const out: Lens[] = [];
  const view = ctx.figures;
  if (ctx.own) {
    const { base } = ctx;
    const ids = ['impulse', 'unneeded', 'budget'];
    const notes: Statement[] = [];
    const say = (id: string, text: string) =>
      notes.push(statement('fact', 'habit', text, answered(ctx, id), true));
    const often = (id: string) =>
      ['often', 'always'].includes(base.known(id) as string);
    if (often('impulse'))
      say('impulse', t('diagnosis.insights.compras_no_planificadas_a_menudo'));
    if (often('unneeded'))
      say('unneeded', t('diagnosis.insights.a_menudo_compras_cosas_que'));
    if (base.known('budget') === 'no')
      say('budget', t('diagnosis.insights.no_tienes_presupuesto'));
    if (often('avoidance'))
      say('avoidance', t('diagnosis.insights.dejas_para_luego_mirar_cuentas'));
    if (often('hidden')) {
      say('hidden', t('diagnosis.insights.hay_compras_o_deudas_que'));
    }
    out.push({
      id: 'behaviour',
      label: t('diagnosis.insights.comportamiento_financiero'),
      state: notes.length
        ? 'watch'
        : ids.every((id) => base.known(id) !== undefined)
          ? 'no_signals'
          : 'not_assessable',
      statements: notes,
      refs: answered(ctx, ...ids, 'avoidance', 'hidden'),
    });
  }
  const worth = complete(view.netWorth);
  const refs = calc(ctx, 'assets', 'liabilities', 'netWorth');
  out.push({
    id: 'net_worth',
    label: t('diagnosis.insights.patrimonio_neto'),
    state: !worth ? 'not_assessable' : worth.min >= 0 ? 'no_signals' : 'watch',
    statements: worth
      ? [
          statement(
            'calculation',
            'note',
            t(
              'diagnosis.insights.bienes_y_dinero_menos_deudas',
              worth.min === worth.max
                ? formatEuros(worth.min)
                : t(
                    'diagnosis.insights.entre_y',
                    formatEuros(worth.min),
                    formatEuros(worth.max),
                  ),
            ),
            refs,
          ),
        ]
      : [
          statement(
            'unknown',
            'missing',
            t('diagnosis.insights.faltan_datos_de_bienes_o'),
            refs,
          ),
        ],
    refs,
  });
  return out;
}

/** P04.1 §2.11: one sentence that never averages anything. */
export function situation(
  ctx: Ctx,
  list: Dimension[],
  found: Problem[],
  notes: Figure[],
): { headline: string; statements: Statement[] } {
  const view = ctx.figures;
  const flow = complete(view.cashFlow);
  const behind = late(ctx) || Boolean(find(ctx, 'distress.reported'));
  const uncovered = find(
    ctx,
    'budget.essentials_uncovered',
    'housing.compromises_essentials',
  );
  const noCash = find(ctx, 'liquidity.cannot_cover_shortfall');
  const short = find(ctx, 'liquidity.low_buffer');
  const covered = ctx.main ? complete(view.essentialAndDebtCoverage) : null;
  const ahead = find(ctx, 'obligations.upcoming_shortfall');
  // Confirmed only when no figures within the answers would cover them.
  const unmet = ahead?.severity === 'high';
  // A known weak spot is never summed up as "no signals".
  const season = find(ctx, 'income.low_period');

  const headline = uncovered
    ? t('diagnosis.insights.los_ingresos_no_cubren_los')
    : find(ctx, 'household.individual_vulnerability')
      ? t('diagnosis.insights.el_hogar_llega_pero_en')
      : noCash
        ? flow && flow.max < 0
          ? t('diagnosis.insights.los_gastos_superan_a_los')
          : t('diagnosis.insights.algun_pago_de_este_mes')
        : flow && flow.max < 0
          ? behind
            ? t('diagnosis.insights.los_gastos_superan_a_los_2')
            : unmet
              ? t('diagnosis.insights.los_gastos_superan_a_los_3')
              : t('diagnosis.insights.los_gastos_superan_a_los_4')
          : behind
            ? t('diagnosis.insights.hay_pagos_atrasados_o_un')
            : unmet
              ? t('diagnosis.insights.los_pagos_de_los_proximos')
              : !flow
                ? t('diagnosis.insights.con_lo_que_has_contado')
                : flow.min < 0
                  ? t('diagnosis.insights.algunos_meses_podria_faltar_dinero')
                  : season
                    ? t('season.headline')
                    : find(ctx, 'income.season_unknown')
                      ? t('season.unknown_headline')
                      : ahead
                        ? t('diagnosis.insights.los_ingresos_cubren_el_mes')
                        : short
                          ? t('diagnosis.insights.los_ingresos_cubren_el_mes_2')
                          : found.length
                            ? t(
                                'diagnosis.insights.los_ingresos_cubren_el_mes_3',
                                found[0]!.title
                                  .replace(/\.$/, '')
                                  .toLowerCase(),
                              )
                            : ctx.limited
                              ? t(
                                  'diagnosis.insights.los_ingresos_cubren_el_mes_4',
                                )
                              : list.find((d) => d.id === 'sustainability')!
                                    .state === 'no_signals'
                                ? t(
                                    'diagnosis.insights.no_vemos_senales_de_presion',
                                  )
                                : t(
                                    'diagnosis.insights.los_ingresos_cubren_el_mes_5',
                                  );

  const statements: Statement[] = [];
  if (flow) {
    statements.push(
      statement(
        'calculation',
        'note',
        flow.min >= 0
          ? t('diagnosis.insights.quedan_al_mes', euros(flow))
          : flow.max < 0
            ? t(
                'diagnosis.insights.faltan_al_mes',
                euros({ min: -flow.max, max: -flow.min }),
              )
            : t(
                'diagnosis.insights.el_margen_va_de_a',
                money(flow.min),
                money(flow.max),
              ),
        calc(ctx, 'cashFlow'),
      ),
    );
  }
  if (covered) {
    statements.push(
      statement(
        'calculation',
        'note',
        t(
          'diagnosis.insights.el_dinero_disponible_cubre_de',
          monthsText(covered),
        ),
        calc(ctx, 'essentialAndDebtCoverage'),
      ),
    );
  }
  const ratio = notes.find((f) => f.id === 'debt_commitments')?.ratio;
  if (ratio) {
    statements.push(
      statement(
        'calculation',
        'note',
        t(
          'diagnosis.insights.las_cuotas_suponen_el_o',
          percent(ratio.min / 10_000),
        ),
        calc(ctx, 'debtServiceRatio'),
      ),
    );
  }
  const note = list.find((d) => d.id === 'income')?.note;
  if (note) {
    statements.push(
      statement('fact', 'note', note, answered(ctx, 'one_payer')),
    );
  }
  const unknown = list.filter((d) => d.state === 'not_assessable');
  if (unknown.length) {
    statements.push(
      statement(
        'unknown',
        'missing',
        t(
          'diagnosis.insights.sin_valorar',
          unknown.map((d) => dimensionLabels[d.id].toLowerCase()).join(', '),
        ),
        unknown.flatMap((d) => d.blockers.flatMap((b) => b.refs)),
      ),
    );
  }
  return { headline, statements };
}
