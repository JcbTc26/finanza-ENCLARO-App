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
    (n / 100).toLocaleString('es-ES', { maximumFractionDigits: 1 });
  return show(min) === show(max)
    ? `${show(min)} meses`
    : `entre ${show(min)} y ${show(max)} meses`;
};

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
    monthly('monthly_margin', 'Margen mensual', flow, calc(ctx, 'cashFlow'), {
      ...(income &&
        income.min > 0 && {
          ratio: {
            min: of(flow.min, flow.min < 0 ? income.min : income.max),
            max: of(flow.max, flow.max < 0 ? income.max : income.min),
          },
        }),
    });
  }
  const cash = ctx.main ? complete(view.availableCash) : null;
  if (cash) {
    push({
      id: 'available_cash',
      label: 'Dinero disponible',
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
      label: 'Dinero que no está disponible y no se cuenta',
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
      label: 'Patrimonio neto',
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
        'Vivienda (alquiler o comunidad e hipoteca)',
        amount,
        answered(ctx, 'exp_housing', 'debt_payment'),
        {
          ...(ratio && { ratio }),
          note: 'No incluye suministros ni gastos anuales de la vivienda.',
        },
      );
    }
    const car = ctx.signals.find(
      (s) => s.rule.startsWith('vehicle.') && s.impact,
    );
    if (car) {
      const ratio = income && share(car.impact!.monthly, income);
      monthly('vehicle_burden', 'Vehículo', car.impact!.monthly, car.refs, {
        ...(ratio && { ratio }),
        note: 'Forma parte de gastos y cuotas ya contados.',
      });
    }
  }
  const debt = complete(view.debtService);
  if (debt && debt.max > 0) {
    const ratio = complete(view.debtServiceRatio);
    monthly(
      'debt_commitments',
      'Cuotas de deudas',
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
      label: 'Impuestos, recibos y otros importes que debes además',
      kind: 'calculation',
      amount: owed,
      period: 'once',
      note:
        overdue === 'no'
          ? 'Indicas que no hay nada vencido.'
          : overdue === 'yes'
            ? 'Incluye lo vencido: no se suma aparte.'
            : 'No sabemos si está vencido.',
      refs: answered(ctx, 'other_liabilities', 'other_overdue'),
    });
  }
  const covered = complete(view.essentialAndDebtCoverage);
  if (main && covered) {
    push({
      id: 'emergency_coverage',
      label:
        'Meses de gastos esenciales y cuotas que cubre el dinero disponible',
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
      label: 'Parte del ingreso del hogar que aporta una sola persona',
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
      note: 'Es parte del gasto ya contado. No se suma con otros.',
      refs: signal.refs,
    });
  }
  if (main && projection.upcoming && projection.upcoming.max > 0) {
    push({
      id: 'upcoming_payments',
      label: 'Pagos grandes en los próximos tres meses',
      kind: 'estimate',
      amount: projection.upcoming,
      period: 'quarter',
      refs: answered(ctx, 'upcoming'),
    });
  }
  if (scope.cardExcluded && flow) {
    const margin = out.find((f) => f.id === 'monthly_margin')!;
    margin.note = CARD_EXCLUDED;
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
      add('essential', 'Gastos esenciales', essential);
      add('non_essential', 'Gastos prescindibles', other);
      add('irregular', 'Gastos anuales, repartidos por mes', irregular);
    } else add('spending', 'Gastos', spending);
    add('debt', 'Cuotas de deudas', debt);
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
          ? `Quedarían ${euros(flow)} al mes.`
          : flow.max < 0
            ? `Faltarían ${euros({ min: -flow.max, max: -flow.min })} al mes.`
            : `El margen iría de ${money(flow.min)} a ${money(flow.max)}.`),
      months && `El dinero disponible daría para ${monthsText(months)}.`,
    ].filter(Boolean);
    out.push({
      id,
      title,
      kind: 'simulation',
      assumption,
      monthlyMargin: flow,
      monthsCovered: months,
      text: `Simulación: ${parts.join(' ')}`,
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
      'Si los ingresos bajaran un 30 %',
      'Ingresos un 30 % menores, con los mismos gastos y cuotas. El 30 % es la hipótesis de la propia pregunta del cuestionario.',
      flow,
      lasts(flow),
      calc(ctx, 'income', 'expenses', 'debtService'),
    );
  }
  if (cash && need) {
    add(
      'no_income',
      'Si dejara de entrar dinero',
      'Sin ningún ingreso ni prestación, pagando solo los gastos esenciales y las cuotas.',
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
          'Sin el ingreso más alto del hogar',
          'Desaparece el ingreso mayor, sin prestaciones ni seguros, con los mismos gastos y cuotas.',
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
      'Cuando llegue la bajada prevista',
      'El ingreso esperado que has indicado, con los mismos gastos y cuotas.',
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
      `Cada mes quedan ${euros(flow)} después de gastos y cuotas.`,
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
      `Indicas un ahorro de ${euros(saving)} en un mes normal.${apart ? ` Los pagos que no son de cada mes salen aparte: repartiéndolos, de media quedan ${euros(flow)} al mes.` : ''}`,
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
      `El dinero disponible cubre ${monthsText(covered)} de gastos esenciales y cuotas.`,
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
      'Indicas que no hay pagos atrasados.',
      answered(ctx, 'debt_types', 'debt_arrears', 'other_overdue'),
    );
  }
  if (Array.isArray(types) && !facts.debts.length) {
    add('no_debt', 'Indicas que no hay deudas.', answered(ctx, 'debt_types'));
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
    under1: ['menos de un mes', 0, 99],
    '1to3': ['entre uno y tres meses', 100, 300],
    '3to6': ['entre tres y seis meses', 300, 600],
    over6: ['más de seis meses', 600, Infinity],
  };
  const band = months ? bands[months] : undefined;
  if (band) {
    const [label, low, high] = band;
    const apart = covered && (covered.max < low || covered.min > high);
    compared = Boolean(apart);
    say(
      'loss_months',
      `Indicas que sin ingresos aguantarías ${label}.${apart ? ` No coincide con las cifras: el dinero disponible daría para ${monthsText(covered)}. Puede que cuentes con recortes o recursos que no has indicado.` : ''}`,
      apart ? calc(ctx, 'essentialAndDebtCoverage') : [],
    );
  }
  for (const [id, prefix, words] of [
    ['unexpected_cover', 'cushion', 'podrías pagar un imprevisto de'],
    ['reserve', 'reserve', 'hay guardado para emergencias'],
  ] as const) {
    const amount = base.amount(id);
    if (!amount || unsettled(prefix)) continue;
    const apart = cash && amount.min > cash.max;
    say(
      id,
      `Indicas que ${words} ${euros(amount)}.${apart ? ' Supera el dinero disponible que has indicado.' : ''}`,
      apart ? calc(ctx, 'availableCash') : [],
    );
  }
  const drop = base.known('drop30') as string | undefined;
  const answers: Record<string, string> = {
    fine: 'se podría pagar todo',
    cut: 'habría que recortar gastos no básicos',
    essentials: 'costaría pagar gastos básicos',
    debts: 'no se podrían pagar las deudas',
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
      `Indicas que con un 30 % menos ${answers[drop]}.${apart ? ` Según las cifras, con un 30 % menos los ingresos no bastarían para los gastos esenciales y las cuotas.${cash && cash.min > 0 ? ' La diferencia podría salir un tiempo del dinero disponible.' : ''}` : ''}`,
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
        'Indicas que alguien podría ayudarte. No se cuenta como dinero disponible.',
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
        rate: typeof rate === 'string' ? `TAE ${rate} %` : 'TAE sin indicar',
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
        `${label}: ${range ? euros(range) : 'sin conocer'}.`,
        refs,
        true,
      ),
    );
  say('Ingreso propio al mes', complete(view.income), calc(ctx, 'income'));
  if (facts.asked('cash_own')) {
    say(
      'Dinero solo tuyo',
      ctx.base.amount('cash_own'),
      answered(ctx, 'cash_own'),
    );
  } else {
    out.push(
      statement('unknown', 'note', 'Dinero propio: no preguntado.', [], true),
    );
  }
  say(
    'Deudas de las que respondes',
    complete(view.debtExposure),
    calc(ctx, 'debtExposure'),
  );
  say(
    'Cuotas que pagas al mes',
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
    if (often('impulse')) say('impulse', 'Compras no planificadas a menudo.');
    if (often('unneeded'))
      say('unneeded', 'A menudo compras cosas que apenas utilizas.');
    if (base.known('budget') === 'no') say('budget', 'No tienes presupuesto.');
    if (often('avoidance')) say('avoidance', 'Dejas para luego mirar cuentas.');
    if (often('hidden')) {
      say('hidden', 'Hay compras o deudas que en casa no conocen.');
    }
    out.push({
      id: 'behaviour',
      label: 'Comportamiento financiero',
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
    label: 'Patrimonio neto',
    state: !worth ? 'not_assessable' : worth.min >= 0 ? 'no_signals' : 'watch',
    statements: worth
      ? [
          statement(
            'calculation',
            'note',
            `Bienes y dinero menos deudas: ${worth.min === worth.max ? formatEuros(worth.min) : `entre ${formatEuros(worth.min)} y ${formatEuros(worth.max)}`}. No es dinero disponible para pagar.`,
            refs,
          ),
        ]
      : [
          statement(
            'unknown',
            'missing',
            'Faltan datos de bienes o deudas.',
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

  const headline = uncovered
    ? 'Los ingresos no cubren los gastos esenciales y las cuotas.'
    : find(ctx, 'household.individual_vulnerability')
      ? 'El hogar llega, pero en lo tuyo salen más gastos que ingresos.'
      : noCash
        ? flow && flow.max < 0
          ? 'Los gastos superan a los ingresos y algún pago de este mes está en riesgo.'
          : 'Algún pago de este mes está en riesgo.'
        : flow && flow.max < 0
          ? behind
            ? 'Los gastos superan a los ingresos y hay pagos atrasados.'
            : unmet
              ? 'Los gastos superan a los ingresos y no se cubren los pagos próximos.'
              : 'Los gastos superan a los ingresos: la situación no es sostenible.'
          : behind
            ? 'Hay pagos atrasados o un proceso por deudas: es lo primero que conviene mirar.'
            : unmet
              ? 'Los pagos de los próximos tres meses no quedan cubiertos.'
              : !flow
                ? 'Con lo que has contado no se puede saber si el dinero alcanza.'
                : flow.min < 0
                  ? 'Algunos meses podría faltar dinero.'
                  : ahead
                    ? 'Los ingresos cubren el mes, pero los pagos de los próximos tres meses podrían no quedar cubiertos.'
                    : short
                      ? 'Los ingresos cubren el mes, pero el colchón de seguridad es reducido.'
                      : found.length
                        ? `Los ingresos cubren el mes. Lo primero a revisar: ${found[0]!.title.replace(/\.$/, '').toLowerCase()}.`
                        : ctx.limited
                          ? 'Los ingresos cubren el mes. Esta vista no permite descartar otros problemas.'
                          : list.find((d) => d.id === 'sustainability')!
                                .state === 'no_signals'
                            ? 'No vemos señales de presión en lo que has contado.'
                            : 'Los ingresos cubren el mes, pero faltan datos para valorar el resto.';

  const statements: Statement[] = [];
  if (flow) {
    statements.push(
      statement(
        'calculation',
        'note',
        flow.min >= 0
          ? `Quedan ${euros(flow)} al mes.`
          : flow.max < 0
            ? `Faltan ${euros({ min: -flow.max, max: -flow.min })} al mes.`
            : `El margen va de ${money(flow.min)} a ${money(flow.max)}.`,
        calc(ctx, 'cashFlow'),
      ),
    );
  }
  if (covered) {
    statements.push(
      statement(
        'calculation',
        'note',
        `El dinero disponible cubre ${monthsText(covered)} de gastos esenciales y cuotas.`,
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
        `Las cuotas suponen el ${percent(ratio.min / 10_000)} o más de los ingresos.`,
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
        `Sin valorar: ${unknown.map((d) => dimensionLabels[d.id].toLowerCase()).join(', ')}.`,
        unknown.flatMap((d) => d.blockers.flatMap((b) => b.refs)),
      ),
    );
  }
  return { headline, statements };
}
