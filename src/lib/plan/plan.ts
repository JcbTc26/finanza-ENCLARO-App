import { euros, money } from '../detection/base';
import { adjustable, analyseSpending, total } from '../detection/spending';
import { mortgagePayments } from '../detection/triggers';
import type { Confidence } from '../detection/types';
import {
  answered,
  complete,
  createContext,
  signalFrom,
  signalsFor,
  type Ctx,
} from '../diagnosis/context';
import { current, type SupportResource } from '../diagnosis/resources';
import type { Problem, Signal, View } from '../diagnosis/types';
import { distressSignal, project, upcomingSignal } from '../diagnosis/upcoming';
import type { Range } from '../questionnaire/money';
import { AIDS } from './aids';
import { catalogue } from './catalogue';
import { liquidityReference } from './liquidity';
import {
  categories,
  kinds,
  stageLabels,
  type Baseline,
  type Coverage,
  type Deferred,
  type Plan,
  type PlanImpact,
  type PlanInput,
  type PlanView,
  type Proposal,
  type Stage,
  type StrategyId,
} from './types';

export const EDUCATIONAL_NOTICE =
  'Son opciones educativas basadas solo en lo que has contado. No es asesoramiento financiero, legal ni fiscal, y no garantiza ningún resultado.';
export const PRIVATE_DEBT_NOTICE =
  'Cada persona puede revisar sus deudas y gastos recurrentes en su propia vista.';
export const MINOR_WARNING =
  'Recortar todo lo que has marcado como no esencial no cubriría lo que falta.';

const impactOf = (monthly: Range, state: PlanImpact['state']): PlanImpact => ({
  monthly,
  annual: { min: monthly.min * 12, max: monthly.max * 12 },
  state,
});

const coverageOf = (
  impact: PlanImpact | null,
  gap: Range | null,
): Coverage | null =>
  !gap || gap.max === 0
    ? null
    : !impact
      ? 'unknown'
      : impact.monthly.min >= gap.max
        ? 'covers'
        : impact.monthly.max < gap.min
          ? 'not_enough'
          : 'depends';

const worst: Confidence[] = ['low', 'medium', 'high'];
const lowest = (all: Confidence[]): Confidence =>
  worst.find((c) => all.includes(c)) ?? 'medium';

const reasons: Record<Deferred['reason'], string> = {
  protect_first:
    'Más adelante: antes hay que proteger los gastos esenciales y los pagos urgentes.',
  deficit_first:
    'Más adelante: antes el mes tiene que dejar de cerrar en negativo.',
  liquidity_first:
    'No se propone todavía: dejaría el colchón por debajo de la referencia.',
  ruled_out: 'No se propone por lo que has contado.',
  distress: 'No se propone con un proceso por deudas en marcha.',
};

interface Extra {
  triggers?: string[];
  stage?: Stage;
  category?: Proposal['category'];
  kind?: Proposal['kind'];
  impact?: PlanImpact | null;
  impactNote?: string;
  options?: string[];
  text?: string;
  missing?: string[];
  refs?: string[];
  optional?: boolean;
  title?: string;
  objective?: string;
}

const often = ['often', 'always'];

/** Why a strategy applies when no single finding names it. */
const grounds: Partial<Record<StrategyId, string>> = {
  F1: 'Faltan datos o hay cifras sin confirmar.',
  G3: 'Has marcado gastos como no esenciales.',
  G4: 'Has detallado gastos que se podrían ajustar.',
  L1: 'Has indicado gastos anuales o pagos próximos.',
  L2: 'El dinero disponible no llega a la referencia de protección.',
  I1: 'Tus ingresos cambian a lo largo del año.',
  H1: 'Has indicado que no sigues un presupuesto, o solo en parte.',
  H3: 'Has señalado algún hábito que ocurre a menudo.',
  P1: 'El diagnóstico no ha encontrado asuntos urgentes en las áreas revisadas.',
  P2: 'Tienes margen mensual, colchón de referencia y no hay asuntos urgentes.',
};

const exact = (r: Range | null) => (r && r.min === r.max ? r.min : null);

function buildView(input: PlanInput, ctx: Ctx, view: View): PlanView {
  const { base, scope, figures, signals, own, limited, main } = ctx;
  const { facts } = input.questionnaire;
  const many = facts.adults.length > 1;
  const household = ctx.perspective === 'household';

  const flow = complete(figures.cashFlow);
  const gap = flow && {
    min: Math.max(0, -flow.max),
    max: Math.max(0, -flow.min),
  };
  const short = !!gap && gap.max > 0;
  const nonEssential = complete(figures.nonEssentialExpenses);
  const minorCannotCover =
    !!gap && !!nonEssential && gap.min > nonEssential.max;

  const rule = (...ids: string[]) =>
    signals.filter((s) => ids.includes(s.rule));
  const spending = analyseSpending(base, scope, input.findings);
  // A shared view never reads one person's own purchases.
  const loose = adjustable(spending.items);
  const has = (...ids: string[]) =>
    signals.some(
      (s) =>
        ids.includes(s.rule) &&
        (s.status === 'problem' || s.status === 'warning'),
    );
  const uncovered = has(
    'budget.essentials_uncovered',
    'housing.compromises_essentials',
  );
  const distress = has('distress.reported');
  const cover = base.known('deficit_cover');
  const covers = (id: string) =>
    Array.isArray(cover) && (cover as string[]).includes(id);
  const late = has('debt.arrears', 'debt.overdue_bills') || covers('unpaid');
  // Known payments that are not covered come before anything long term.
  const unmet = rule('obligations.upcoming_shortfall').some(
    (s) => s.severity === 'high',
  );
  const protecting =
    view.problems.some((p) => p.override !== null) || distress || unmet;

  const upcoming = main ? base.amount('upcoming') : null;
  const liquidity = liquidityReference(ctx, upcoming);
  const belowReference =
    !liquidity.coverage || liquidity.coverage.min < liquidity.months * 100;

  /* ---- Figures the simulations start from ---- */
  const small = rule('spending.small_recurring').find((s) => s.impact);
  const subs = rule('subscriptions.unused_or_duplicate').find((s) => s.impact);
  const car = rule('vehicle.compromises_budget', 'vehicle.necessary_cost').find(
    (s) => s.impact,
  );
  const rent = main ? base.amount('exp_housing') : null;
  const mortgage = mortgagePayments(facts, ctx.perspective);
  const housing =
    main && !mortgage.missing.length && (rent || mortgage.max)
      ? {
          min: (rent?.min ?? 0) + mortgage.min,
          max: (rent?.max ?? 0) + mortgage.max,
        }
      : null;
  const baseline: Baseline = {
    margin: flow,
    committed: scope.committed,
    cash: scope.cash,
    upcoming,
    referenceMonths: liquidity.months,
    costs: {
      discretionary: nonEssential,
      subscriptions: limited ? null : (subs?.impact?.monthly ?? null),
      small_spending: limited ? null : (small?.impact?.monthly ?? null),
      housing,
      vehicle: car?.impact?.monthly ?? null,
      vehicleLoan: main ? base.amount('vehicle_loan') : null,
    },
  };

  const proposals: Proposal[] = [];
  const deferred: Deferred[] = [];
  const defer = (strategy: StrategyId, reason: Deferred['reason']) =>
    deferred.push({
      strategy,
      title: catalogue[strategy].title,
      reason,
      text: reasons[reason],
    });

  function add(id: StrategyId, extra: Extra = {}) {
    const strategy = catalogue[id];
    const stage = extra.stage ?? strategy.stage;
    // Nothing long term while something urgent is open.
    if (protecting && (stage === 'recovery' || stage === 'consolidation')) {
      defer(id, 'protect_first');
      return;
    }
    const used = rule(...(extra.triggers ?? []));
    const ids = new Set(used.map((s) => s.id));
    const linked: Problem[] = view.problems.filter(
      (p) => ids.has(p.anchor) || p.related.some((r) => ids.has(r.signal)),
    );
    const first = linked[0];
    const members = [...new Set(used.flatMap((s) => s.member ?? []))];
    const member = members.length === 1 ? members[0] : undefined;
    const impact = extra.impact ?? null;
    const person = facts.adults.find((a) => a.key === member);
    proposals.push({
      id: [id, ctx.perspective, member].filter(Boolean).join(':'),
      strategy: id,
      scope: {
        perspective: ctx.perspective,
        ...(member && { member }),
        label: person ? person.label : household ? 'El hogar' : 'Tú',
      },
      stage,
      category: extra.category ?? strategy.category,
      kind: extra.kind ?? strategy.kind,
      priority: { rank: 0, level: first?.effectiveLevel ?? null },
      urgency: first?.urgency ?? 'ongoing',
      findings: linked.length ? linked.map((p) => p.id) : [...ids],
      basis: linked.length
        ? linked.map((p) => p.title)
        : used.length
          ? [...new Set(used.map((s) => s.title))]
          : [grounds[id] ?? 'Se basa en las cifras que has indicado.'],
      title: extra.title ?? strategy.title,
      objective: extra.objective ?? strategy.objective,
      text: extra.text ?? strategy.text,
      options: [...strategy.options, ...(extra.options ?? [])],
      conditions: strategy.conditions,
      impact,
      impactNote: extra.impactNote ?? null,
      coversGap: ['protect', 'check', 'keep'].includes(
        extra.kind ?? strategy.kind,
      )
        ? null
        : coverageOf(impact, gap),
      risks: strategy.risks,
      alternatives: strategy.alternatives,
      confidence: lowest([
        ...used.map((s) => s.confidence),
        ...linked.map((p) => p.confidence),
      ]),
      missing: [
        ...new Set([
          ...used.flatMap((s) => s.missing),
          ...(extra.missing ?? []),
        ]),
      ],
      completion: strategy.completion,
      optional: extra.optional ?? strategy.optional ?? false,
      simulations: strategy.simulations ?? [],
      refs: [
        ...new Set([...used.flatMap((s) => s.refs), ...(extra.refs ?? [])]),
      ],
    });
  }

  /* ---- Essentials and arrears ---- */
  const basics = [
    'budget.essentials_uncovered',
    'housing.compromises_essentials',
    'liquidity.cannot_cover_shortfall',
  ];
  if (has(...basics)) add('N1', { triggers: basics });
  if (late) {
    add('N2', {
      triggers: ['debt.arrears', 'debt.overdue_bills'],
      refs: answered(ctx, 'deficit_cover'),
    });
  }
  if (distress) add('N3', { triggers: ['distress.reported'] });
  if (has('obligations.upcoming_shortfall')) {
    add('N4', {
      triggers: ['obligations.upcoming_shortfall'],
      ...(unmet && { stage: 'protection' as const }),
    });
  }
  if (uncovered) {
    const aids = current(AIDS, ctx.asOf);
    add('F3', {
      triggers: basics,
      options: aids.map((a) => `Mirar si procede: ${a.summary}`),
    });
  }

  /* ---- The month ---- */
  const doubtful = view.problems.some((p) => p.confirmFirst);
  // One's own essentials are never calculated with a shared pot: not a gap to fill.
  const uncalculable =
    !household && facts.mode === 'combined' && facts.adults.length > 1;
  const noEssentials = !scope.committed && !uncalculable;
  if (
    !flow ||
    noEssentials ||
    doubtful ||
    ctx.contradictions.length ||
    has('budget.possible_deficit')
  ) {
    add('F1', {
      triggers: [
        'budget.possible_deficit',
        'budget.insufficient',
        'income.season_unknown',
      ],
      missing: view.missing.map((m) => m.text),
    });
  }
  if (flow && flow.max < 0) {
    const big = view.problems
      .flatMap((p) => p.explanations)
      .filter(
        (e) =>
          (e.component === 'housing' ||
            e.component === 'vehicle' ||
            e.component === 'instalments') &&
          e.amount,
      )
      .map(
        (e) =>
          `${e.label}: ${euros(e.amount!)} al mes${e.necessary ? ' (lo marcas como necesario)' : ''}.`,
      );
    add('F2', {
      triggers: [
        'budget.deficit',
        'budget.essentials_uncovered',
        'household.individual_vulnerability',
      ],
      text: `Faltan ${euros(gap!)} al mes. ${catalogue.F2.text}${minorCannotCover ? ` ${MINOR_WARNING}` : ''}`,
      options: big,
      impactNote:
        'El efecto depende de qué se cambie: pruébalo en una simulación.',
    });
  }

  /* ---- Housing and vehicle: only where shared costs are declared ---- */
  const housingRules = [
    'housing.compromises_essentials',
    'housing.high_effort',
  ];
  const housingMatters = main && (has(...housingRules) || (short && !!housing));
  if (housingMatters) {
    const category = short ? 'deficit' : 'spending';
    add('V1', { triggers: housingRules, category });
    const other = base.known('home_alternative');
    if (other === 'yes') {
      add('V2', {
        triggers: housingRules,
        category,
        stage: short ? 'stabilisation' : 'recovery',
        refs: answered(ctx, 'home_alternative'),
      });
    } else if (other === 'no') defer('V2', 'ruled_out');
  }

  const vehicleRules = [
    'vehicle.compromises_budget',
    'vehicle.necessary_cost',
    'vehicle.insufficient',
  ];
  const assets = base.known('asset_types');
  const hasCar = main && Array.isArray(assets) && assets.includes('vehicle');
  if (hasCar) {
    const need = base.known('vehicle_need');
    const missing = [
      ...(need ? [] : ['Para qué hace falta el vehículo.']),
      ...(['vehicle_loan', 'vehicle_running', 'vehicle_fixed'].some(
        (q) => !base.amount(q),
      )
        ? ['Cuota, uso y gastos fijos del vehículo.']
        : []),
    ];
    if (
      missing.length &&
      (short || has(...vehicleRules) || rule('vehicle.insufficient').length)
    ) {
      add('C1', { triggers: vehicleRules, missing });
    }
    const monthly = car?.impact?.monthly;
    if (has('vehicle.compromises_budget') && need === 'optional') {
      add('C2', {
        triggers: vehicleRules,
        impactNote: monthly
          ? `El vehículo cuesta ${euros(monthly)} al mes. Lo que se ahorraría depende de la alternativa, la venta y lo que quede por pagar.`
          : 'Falta el coste completo.',
        missing: [
          'Coste de la alternativa, precio de venta y deuda pendiente.',
        ],
      });
    } else if (
      rule('vehicle.necessary_cost').length &&
      (short || has('budget.no_saving'))
    ) {
      add('C3', { triggers: vehicleRules });
      defer('C2', 'ruled_out');
    }
  }

  /* ---- Debt: never built from another person's answers ---- */
  const growing = [
    'debt.revolving',
    'debt.cash_advance',
    'debt.credit_for_essentials',
  ];
  if (!limited && facts.debts.length) {
    const incomplete = facts.debts.filter(
      (d) =>
        !base.amount('debt_balance', d.key) ||
        !base.amount('debt_payment', d.key),
    );
    const creditIssue = has(...growing, 'debt.high_burden');
    if (incomplete.length || creditIssue)
      add('D1', { triggers: [...growing, 'debt.high_burden'] });
    if (has(...growing)) add('D2', { triggers: growing });
    if (late || (short && !!scope.debt?.max) || has('debt.high_burden')) {
      add('D6', {
        triggers: [
          'debt.arrears',
          'debt.high_burden',
          'budget.deficit',
          'budget.essentials_uncovered',
        ],
        ...((late || uncovered) && { stage: 'protection' as const }),
      });
    }
    if (has('debt.high_burden') || (short && !!scope.debt?.max)) {
      if (distress) defer('D5', 'distress');
      else add('D5', { triggers: ['debt.high_burden'] });
    }
    const early = facts.debts.filter(
      (d) =>
        d.type !== 'mortgage' && base.known('card_payment', d.key) !== 'full',
    );
    if (early.length) {
      const block: Deferred['reason'] | null = distress
        ? 'distress'
        : late || protecting
          ? 'protect_first'
          : !flow || flow.min <= 0
            ? 'deficit_first'
            : belowReference
              ? 'liquidity_first'
              : null;
      const methods: StrategyId[] = early.length > 1 ? ['D3', 'D4'] : ['D3'];
      for (const id of methods) {
        if (block) defer(id, block);
        else
          add(id, {
            triggers: ['debt.revolving', 'debt.high_burden'],
            missing: [
              'Tipo de interés nominal, plazo restante y comisiones de cada deuda.',
            ],
          });
      }
    }
  }

  /* ---- Spending ---- */
  if (!limited && has('subscriptions.unused_or_duplicate')) {
    const when = base.known('subs_cancel');
    if (when === 'no') defer('G1', 'ruled_out');
    else {
      add('G1', {
        triggers: ['subscriptions.unused_or_duplicate'],
        ...(subs?.impact && {
          impact: impactOf(
            subs.impact.monthly,
            when === 'now' ? 'declared' : 'hypothetical',
          ),
        }),
        ...(when === 'later' && { stage: 'recovery' as const }),
      });
    }
  }
  if (
    !limited &&
    has('spending.small_recurring') &&
    base.known('small_value') !== 'yes' &&
    small?.impact
  ) {
    add('G2', {
      triggers: ['spending.small_recurring'],
      impact: impactOf(
        { min: 0, max: small.impact.monthly.max },
        base.known('small_value') === 'no' ? 'declared' : 'hypothetical',
      ),
      impactNote: 'Si ya están dentro del gasto no esencial, no se suman a él.',
    });
  }
  const tight =
    short ||
    has('budget.no_saving') ||
    spending.pressure === 'incompatible' ||
    has('obligations.upcoming_shortfall');
  if (tight && loose.length) {
    const sum = total(loose);
    const impact = impactOf({ min: 0, max: sum.max }, 'hypothetical');
    add('G3', {
      triggers: [
        'spending.affordability',
        'budget.no_saving',
        'budget.deficit',
      ],
      impact,
      kind: coverageOf(impact, gap) === 'not_enough' ? 'minor' : 'relieve',
      options: loose.flatMap((i) =>
        i.alternatives.map((a) => `${i.label}: ${a}`),
      ),
      impactNote: `Como mucho ${money(sum.max)} al mes: ${loose.map((i) => `${i.label.toLowerCase()} ${euros(i.amount!)}`).join(', ')}. No hace falta quitarlo todo.`,
    });
  }

  const open = spending.items.filter(
    (i) => i.within && i.alternatives.length && i.reducibility === 'potential',
  );
  const detailed = open.filter((i) => i.id.endsWith('_amount'));
  if (!tight && detailed.length) {
    const sum = total(detailed.map((i) => ({ ...i, amount: i.amount! })));
    add('G4', {
      triggers: ['spending.optimisation'],
      impact: impactOf({ min: 0, max: sum.max }, 'hypothetical'),
      options: detailed.flatMap((i) =>
        i.alternatives.map((a) => `${i.label}: ${a}`),
      ),
      impactNote: `Como mucho ${money(sum.max)} al mes. No hace falta cambiar nada.`,
    });
  }

  /* ---- Liquidity ---- */
  if (short && covers('savings') && scope.cash) {
    const months = {
      min: Math.floor((scope.cash.min / gap!.max) * 10) / 10,
      max:
        gap!.min > 0 ? Math.floor((scope.cash.max / gap!.min) * 10) / 10 : null,
    };
    add('L3', {
      ...(protecting && { stage: 'protection' as const }),
      triggers: ['budget.deficit', 'liquidity.cannot_cover_shortfall'],
      impactNote: `Sin otros cambios, el dinero disponible duraría ${months.min.toLocaleString('es-ES')}${months.max !== null && months.max !== months.min ? ` a ${months.max.toLocaleString('es-ES')}` : ''} meses.`,
      refs: answered(ctx, 'deficit_cover', 'cash'),
    });
  }
  const irregular = complete(figures.irregularExpenses);
  const saving = !!flow && flow.min >= 0;
  if (main && ((irregular?.max ?? 0) > 0 || (upcoming?.max ?? 0) > 0)) {
    if (saving) add('L1', { refs: answered(ctx, 'exp_annual', 'upcoming') });
    else defer('L1', 'deficit_first');
  }
  if (liquidity.coverage && belowReference) {
    if (!flow || flow.min <= 0) {
      if (has('liquidity.low_buffer')) defer('L2', 'deficit_first');
    } else {
      const warned = has('liquidity.low_buffer');
      add('L2', {
        triggers: ['liquidity.low_buffer'],
        ...(!warned && { stage: 'consolidation' as const, optional: true }),
        impactNote: `Referencia: ${liquidity.months} meses de gastos esenciales y cuotas${liquidity.reasons.length ? `, porque ${liquidity.reasons.join(' y ')}` : ''}. Es orientativa.`,
      });
    }
  }

  /* ---- Income and home ---- */
  const incomeRules = [
    'income.low_period',
    'income.expected_drop',
    'income.insecure',
  ];
  const varies = ctx.people.some(
    (a) =>
      base.known('income_regularity', a.key) === 'irregular' ||
      base.known('season_low', a.key) === 'yes',
  );
  if (rule(...incomeRules).length || varies) {
    const imminent = view.problems.some((p) => p.override === 'imminent');
    add('I1', {
      triggers: incomeRules,
      refs: answered(ctx, 'income_regularity', 'season_low'),
      ...(imminent && { stage: 'protection' as const }),
    });
  }
  const dependency = [
    'household.single_income_dependency',
    'income.single_payer',
  ];
  if (rule(...dependency).length) add('I2', { triggers: dependency });
  const memberIssue = view.problems.some((p) => p.id.startsWith('member:'));
  if (
    many &&
    (memberIssue ||
      (household &&
        view.problems.some((p) => /^(shortfall|income):/.test(p.id))))
  ) {
    add('H2', {
      triggers: [
        'household.individual_vulnerability',
        'household.member_shortfall',
        'budget.deficit',
        'budget.essentials_uncovered',
        'household.single_income_dependency',
      ],
    });
  }

  /* ---- Habits: only in one's own view, only from explicit answers ---- */
  if (own) {
    const budget = base.known('budget');
    if ((budget === 'no' || budget === 'partly') && !uncovered) {
      add('H1', { refs: answered(ctx, 'budget') });
    }
    if (!uncovered) {
      const is = (id: string) => often.includes(base.known(id) as string);
      const tips = [
        ...(is('impulse') || is('unneeded') || is('overspend')
          ? ['Dejar pasar un tiempo antes de una compra no prevista.']
          : []),
        ...(is('avoidance')
          ? ['Elegir un momento fijo para mirar cuentas y cartas.']
          : []),
        ...(is('hidden')
          ? [
              'Pensar si quieres y puedes contar en casa esas compras o deudas, sin obligación.',
            ]
          : []),
      ];
      if (tips.length) {
        add('H3', {
          options: tips,
          refs: answered(
            ctx,
            'impulse',
            'unneeded',
            'overspend',
            'avoidance',
            'hidden',
          ),
        });
      }
    }
  }

  /* ---- Stability ---- */
  const needed = [
    'income',
    'expenses',
    'liquidity',
    'sustainability',
    ...(limited ? [] : ['debt']),
  ];
  const known = needed.every(
    (id) =>
      view.dimensions.find((d) => d.id === id)?.state !== 'not_assessable',
  );
  const calm =
    !view.problems.some((p) => p.effectiveLevel < 6) &&
    !short &&
    known &&
    !!flow;
  if (calm) {
    add(
      'P1',
      limited
        ? {
            text: 'En las cifras compartidas no vemos nada urgente que cambiar.',
          }
        : {},
    );
    if (
      !limited &&
      !belowReference &&
      !has('liquidity.low_buffer', 'budget.no_saving')
    )
      add('P2');
  }

  // Never an empty plan: what cannot be assessed is the next step.
  if (!proposals.length && !deferred.length) {
    add('F1', {
      title: 'Completar los datos que faltan',
      objective: 'Poder valorar las áreas que siguen abiertas.',
      text: 'Faltan datos para valorar algunas áreas. No significa que haya un problema: completarlos es el siguiente paso.',
      missing: view.missing.map((m) => m.text),
    });
  }

  /* ---- Order ---- */
  const stages = Object.keys(stageLabels) as Stage[];
  const position = (p: Proposal) => {
    const at = view.problems.findIndex((x) => p.findings.includes(x.id));
    return at < 0 ? view.problems.length : at;
  };
  proposals.sort(
    (a, b) =>
      stages.indexOf(a.stage) - stages.indexOf(b.stage) ||
      Number(a.optional) - Number(b.optional) ||
      categories.indexOf(a.category) - categories.indexOf(b.category) ||
      kinds.indexOf(a.kind) - kinds.indexOf(b.kind) ||
      position(a) - position(b) ||
      a.id.localeCompare(b.id),
  );
  proposals.forEach((p, i) => (p.priority.rank = i + 1));

  const stage = proposals[0]?.stage ?? 'stabilisation';
  const summary = [
    proposals.length
      ? `Primera etapa: ${stageLabels[stage].toLowerCase()}.`
      : 'Con estos datos no se puede proponer nada todavía.',
    ...(short && flow!.max < 0 ? [`Faltan ${euros(gap!)} al mes.`] : []),
    ...(minorCannotCover && short ? [MINOR_WARNING] : []),
  ];

  const resources: SupportResource[] = [
    ...view.resources,
    ...(proposals.some((p) => p.strategy === 'F3')
      ? current(AIDS, ctx.asOf)
      : []),
  ];

  return {
    audience: ctx.audience,
    perspective: ctx.perspective,
    summary,
    stage,
    gap,
    minorCannotCover,
    liquidity,
    proposals,
    deferred,
    baseline,
    spending,
    debts: limited
      ? []
      : view.debts
          .filter((d) => base.known('card_payment', d.id) !== 'full')
          .map((d) => ({
            id: d.id,
            label: d.label,
            balance: exact(d.balance),
            payment: exact(d.payment),
            mortgage:
              facts.debts.find((x) => x.key === d.id)?.type === 'mortgage',
            arrears: base.known('debt_arrears', d.id) === 'yes',
          })),
    simulations: [...new Set(proposals.flatMap((p) => p.simulations))],
    notices: [EDUCATIONAL_NOTICE, ...(limited ? [PRIVATE_DEBT_NOTICE] : [])],
    resources,
  };
}

/**
 * P05.2: turns a P04.2 diagnosis into an ordered plan of educational options.
 * Pure and deterministic: no clock, network or storage.
 */
export function planImprovement(input: PlanInput): Plan {
  const { questionnaire, calculation, findings, diagnosis } = input;
  const context = createContext(questionnaire, calculation, diagnosis.asOf);
  const distress = distressSignal(questionnaire);
  const all: Signal[] = [
    ...findings.map(signalFrom),
    ...(distress ? [distress] : []),
  ];
  return {
    asOf: diagnosis.asOf,
    views: diagnosis.views.map((view) => {
      const signals = signalsFor(questionnaire, all, view.perspective);
      const ctx = context(view.audience, view.perspective, signals);
      const upcoming = upcomingSignal(ctx, project(ctx));
      if (upcoming) ctx.signals = [...signals, upcoming];
      return buildView(input, ctx, view);
    }),
  };
}
