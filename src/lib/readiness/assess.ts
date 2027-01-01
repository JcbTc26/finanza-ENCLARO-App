/*
 * P07.2: a pure reading of the assessment, following P07.1 §4. It changes
 * nothing in P02–P06, never uses the health score and recommends nothing.
 */
import {
  complete,
  concerns,
  createContext,
  signalFrom,
  signalsFor,
  type Ctx,
} from '../diagnosis/context';
import type { Signal } from '../diagnosis/types';
import { distressSignal, project, upcomingSignal } from '../diagnosis/upcoming';
import { liquidityReference } from '../plan/liquidity';
import type { PlanInput } from '../plan/types';
import { explanations, pathways } from './content';
import { applicable, chosen, questions } from './questions';
import type {
  Capacity,
  Factor,
  OptionalAnswers,
  PersonalAssessment,
  Readiness,
  ReadinessState,
  ReadinessView,
} from './types';

export const VERSION = 'p07.2-1';

export const stateLabels: Record<ReadinessState, string> = {
  stabilise: 'Primero, estabilizar',
  insufficient: 'No se puede valorar',
  protect: 'Primero, proteger',
  foundations: 'Base para planificar',
};

export const CAPACITY_NOTE =
  'Describe límites de tus cuentas. No indica que puedas permitirte una pérdida ni que sea seguro asumirla.';
export const TOLERANCE_WARNING =
  'Puedes sentirte cómodo con las bajadas, pero hoy tus cuentas tienen menos margen para soportarlas.';
export const TOLERANCE_CONTRADICTION =
  'Tus dos respuestas no coinciden. Se toma la más prudente: no querer ver una bajada.';

/** Declared facts: they count whatever confidence the figures have. */
const declared = [
  'distress.reported',
  'debt.arrears',
  'debt.overdue_bills',
  'debt.revolving',
  'debt.cash_advance',
  'debt.credit_for_essentials',
];
/** Serious when confirmed by the figures; only possible otherwise. */
const fromFigures = [
  'budget.deficit',
  'budget.essentials_uncovered',
  'housing.compromises_essentials',
  'liquidity.cannot_cover_shortfall',
];
const protective = [
  'budget.possible_deficit',
  'budget.no_saving',
  'debt.high_burden',
  'liquidity.low_buffer',
  'income.expected_drop',
  'income.low_period',
];

const factor = (code: string, text: string, refs: string[] = []): Factor => ({
  code,
  text,
  refs,
});
const fromSignal = (s: Signal): Factor => ({
  ...factor(s.rule, s.title, s.refs),
  evidence: s.evidence,
});
const unique = (list: Factor[]) => [
  ...new Map(list.map((f) => [f.code, f])).values(),
];

const isSerious = (s: Signal) =>
  declared.includes(s.rule) ||
  (fromFigures.includes(s.rule) &&
    s.status === 'problem' &&
    s.confidence !== 'low') ||
  (s.rule === 'obligations.upcoming_shortfall' &&
    s.severity === 'high' &&
    s.confidence !== 'low');

/** P07.1 §4.1: what keeps the state from being assessed. */
function gaps(ctx: Ctx): Factor[] {
  const { base, scope, figures, questionnaire } = ctx;
  const { facts } = questionnaire;
  const perspective = ctx.perspective;
  const list: Factor[] = [];
  const need = (missing: boolean, code: string, text: string) => {
    if (missing) list.push(factor(code, text, [`calc:${perspective}.${code}`]));
  };
  need(!scope.income, 'income', 'Faltan los ingresos.');
  need(!complete(figures.expenses), 'expenses', 'Faltan gastos.');
  need(!scope.essential, 'essentialExpenses', 'Faltan los gastos esenciales.');
  need(!scope.debt, 'debtService', 'Faltan las cuotas de las deudas.');
  need(!scope.cash, 'availableCash', 'Falta el dinero disponible.');
  const arrears =
    !Array.isArray(base.known('debt_types')) ||
    facts.debts.some(
      (d) =>
        !['yes', 'no'].includes(base.known('debt_arrears', d.key) as string),
    ) ||
    (facts.asked('other_overdue') &&
      !['yes', 'no'].includes(base.known('other_overdue') as string));
  if (arrears) {
    list.push(factor('arrears', 'Falta saber si hay pagos atrasados.'));
  }
  if (ctx.main && !base.amount('upcoming')) {
    list.push(factor('upcoming', 'Faltan los pagos de los próximos meses.'));
  }
  if (ctx.contradictions.length) {
    list.push(factor('contradiction', 'Hay datos que no coinciden.'));
  }
  return list;
}

function readiness(ctx: Ctx): ReadinessView['readiness'] {
  const found = concerns(ctx.signals);
  const serious = found.filter(isSerious).map(fromSignal);
  const cover = ctx.base.known('deficit_cover');
  // In a shared view of a combined household, personal answers stay out.
  if (!ctx.limited && Array.isArray(cover) && cover.includes('unpaid')) {
    serious.push(
      factor('unpaid', 'Quedan pagos pendientes.', ['answer:deficit_cover']),
    );
  }
  const missing = gaps(ctx);
  const result = (state: ReadinessState, reasons: Factor[]) => ({
    state,
    label: stateLabels[state],
    reasons: unique(reasons),
    missing,
  });
  // A confirmed serious situation wins over missing information.
  if (serious.length) return result('stabilise', serious);
  if (missing.length) return result('insufficient', []);

  const reasons = found
    .filter(
      (s) =>
        protective.includes(s.rule) ||
        fromFigures.includes(s.rule) ||
        s.rule === 'obligations.upcoming_shortfall',
    )
    .map(fromSignal);
  const upcoming = ctx.main ? ctx.base.amount('upcoming') : null;
  const reference = liquidityReference(ctx, upcoming);
  if (
    reference.coverage &&
    reference.coverage.min < reference.months * 100 &&
    !reasons.some((r) => r.code === 'liquidity.low_buffer')
  ) {
    reasons.push(
      factor(
        'cushion',
        `El dinero disponible no llega a ${reference.months} meses de gastos esenciales y cuotas.`,
        [`calc:${ctx.perspective}.availableCash`],
      ),
    );
  }
  return result(reasons.length ? 'protect' : 'foundations', reasons);
}

/** P07.1 §4.2, from the figures and facts alone. */
function economicCapacity(
  ctx: Ctx,
  state: ReadinessView['readiness'],
): Capacity {
  const { base, people, scope, questionnaire } = ctx;
  const { facts } = questionnaire;
  const limiting: Factor[] = [];
  const conditions: Factor[] = [];
  const missing: Factor[] = [...state.missing];

  if (state.state === 'stabilise') {
    limiting.push(
      factor(
        'readiness_stabilise',
        'Hay situaciones que conviene resolver antes.',
      ),
      ...state.reasons,
    );
  }
  if (state.state === 'protect') {
    limiting.push(
      factor('readiness_protect', 'La protección todavía es limitada.'),
      ...state.reasons,
    );
  }

  const earners = people.filter(
    (a) => base.known('income_has', a.key) !== 'no',
  );
  const unstable = earners.some(
    (a) =>
      base.known('income_regularity', a.key) === 'irregular' ||
      base.known('season_low', a.key) === 'yes' ||
      base.known('income_change', a.key) === 'down' ||
      ['unsure', 'unstable'].includes(
        base.known('income_stability', a.key) as string,
      ) ||
      ['temporary', 'self', 'unemployed'].includes(
        base.known('employment', a.key) as string,
      ),
  );
  if (unstable) {
    conditions.push(
      factor('income_unstable', 'Los ingresos no son del todo estables.'),
    );
  } else if (
    earners.some((a) => base.known('income_stability', a.key) === undefined)
  ) {
    missing.push(
      factor('income_stability', 'Falta saber si los ingresos son estables.'),
    );
  }
  if (base.known('one_payer') === 'yes') {
    conditions.push(
      factor('single_payer', 'Los ingresos vienen de un solo pagador.', [
        'answer:one_payer',
      ]),
    );
  }
  const single = concerns(ctx.signals).find(
    (s) => s.rule === 'household.single_income_dependency',
  );
  if (single) conditions.push(fromSignal(single));
  if (facts.dependants.length) {
    conditions.push(
      factor('dependants', 'Hay personas que dependen de este dinero.', [
        'answer:dependants',
      ]),
    );
  } else if (
    facts.asked('dependants') &&
    facts.known('dependants') === undefined
  ) {
    missing.push(
      factor('dependants', 'Falta saber si hay personas dependientes.'),
    );
  }
  if (scope.debt && scope.debt.max > 0) {
    conditions.push(
      factor('instalments', 'Hay cuotas que pagar cada mes.', [
        `calc:${ctx.perspective}.debtService`,
      ]),
    );
  }
  const upcoming = ctx.main ? base.amount('upcoming') : null;
  if (upcoming && upcoming.max > 0) {
    conditions.push(
      factor('upcoming', 'Hay pagos grandes en los próximos meses.', [
        'answer:upcoming',
      ]),
    );
  }

  return {
    value: limiting.length
      ? 'limited'
      : conditions.length
        ? 'conditioned'
        : 'not_assessable',
    limitations: unique([...limiting, ...conditions]),
    missing: unique(missing),
    note: CAPACITY_NOTE,
  };
}

/** Adds the respondent's horizon and effect of a loss. */
function personalCapacity(
  view: ReadinessView,
  answers: OptionalAnswers,
): Capacity {
  const { capacity, readiness } = view;
  const limitations = [...capacity.limitations];
  const missing = [...capacity.missing];
  let limited = capacity.value === 'limited';
  let conditioned = capacity.value === 'conditioned';
  const add = (code: string, text: string, question: string) =>
    limitations.push(factor(code, text, [`optional:${question}`]));

  const horizon = answers.rk_horizon;
  if (horizon === 'lt2') {
    limited = true;
    add(
      'horizon_short',
      'El dinero podría hacer falta en menos de 2 años.',
      'rk_horizon',
    );
  } else if (horizon === '2to5') {
    conditioned = true;
    add(
      'horizon_medium',
      'El dinero podría hacer falta en 2 a 5 años.',
      'rk_horizon',
    );
  } else if (horizon !== 'gt5') {
    missing.push(factor('horizon', 'Falta saber para cuándo es el dinero.'));
  }

  const effect = answers.rk_loss_effect;
  if (effect === 'needs') {
    limited = true;
    add(
      'loss_needs',
      'Una bajada dejaría sin pagar algo necesario.',
      'rk_loss_effect',
    );
  } else if (effect === 'delay') {
    conditioned = true;
    add(
      'loss_delay',
      'Una bajada obligaría a aplazar un plan.',
      'rk_loss_effect',
    );
  } else if (effect !== 'none' && horizon !== 'lt2') {
    missing.push(
      factor('loss_effect', 'Falta saber qué supondría una bajada.'),
    );
  }

  const open = readiness.state === 'insufficient' || missing.length > 0;
  return {
    value: limited
      ? 'limited'
      : conditioned
        ? 'conditioned'
        : open
          ? 'not_assessable'
          : 'none_observed',
    limitations,
    missing,
    note: CAPACITY_NOTE,
  };
}

function tolerance(
  answers: OptionalAnswers,
  capacity: Capacity,
): PersonalAssessment['tolerance'] {
  const given = questions
    .filter((q) => q.group === 'tolerance')
    .flatMap((q) => {
      const option = chosen(q, answers);
      return option
        ? [{ question: q.id, text: q.text, answer: option.label }]
        : [];
    });
  if (!given.length) return null;
  const leaves = answers.rk_drop_reaction === 'all';
  const large = ['200', 'more'].includes(answers.rk_drop_bearable ?? '');
  // Contradicting answers: the more prudent one stands.
  const contradiction = leaves && large;
  const comfortable =
    !contradiction && (large || answers.rk_drop_reaction === 'wait');
  return {
    answers: given,
    notes: [
      ...(contradiction ? [TOLERANCE_CONTRADICTION] : []),
      ...(comfortable && capacity.value === 'limited'
        ? [TOLERANCE_WARNING]
        : []),
    ],
  };
}

export function assessReadiness(
  input: PlanInput,
  answers: OptionalAnswers = {},
): Readiness {
  const { questionnaire, calculation, findings, diagnosis } = input;
  const context = createContext(questionnaire, calculation, diagnosis.asOf);
  const distress = distressSignal(questionnaire);
  const all = [...findings.map(signalFrom), ...(distress ? [distress] : [])];

  const views = diagnosis.views.map(({ audience, perspective }) => {
    const signals = signalsFor(questionnaire, all, perspective);
    const ctx = context(audience, perspective, signals);
    const upcoming = upcomingSignal(ctx, project(ctx));
    if (upcoming) ctx.signals = [...signals, upcoming];
    const state = readiness(ctx);
    return {
      audience,
      perspective,
      readiness: state,
      capacity: economicCapacity(ctx, state),
    };
  });

  // The respondent's own view: the individual one, or the only one there is.
  const own = views.find((v) => v.perspective === 'individual') ?? views[0]!;
  const offered = applicable(own.capacity.value, answers);
  // An answer to a question that does not apply is ignored.
  const active: OptionalAnswers = {};
  for (const q of offered) {
    const option = chosen(q, answers);
    if (option) active[q.id] = option.id;
  }
  const capacity = personalCapacity(own, active);

  return {
    version: VERSION,
    views,
    personal: {
      perspective: own.perspective,
      capacity,
      tolerance: tolerance(active, capacity),
      clarify: offered.flatMap((q) => {
        const answer = active[q.id];
        if (!q.concept || !answer || answer === q.correct) return [];
        return [
          {
            concept: q.concept,
            question: q.id,
            reason: answer === 'unknown' ? 'unsure' : 'other_answer',
          } as const,
        ];
      }),
    },
    questions: offered,
    pathways,
    explanations,
  };
}
