import { intlTag } from '../i18n/locale';
import { localised, msg, t } from '../i18n';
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

export const EDUCATIONAL_NOTICE = () =>
  t('plan.plan.son_opciones_educativas_basadas_solo');
export const PRIVATE_DEBT_NOTICE = () =>
  t('plan.plan.cada_persona_puede_revisar_sus');
export const MINOR_WARNING = () => t('plan.plan.recortar_todo_lo_que_has');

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

const reasons: Record<Deferred['reason'], string> = localised({
  protect_first: msg('plan.plan.mas_adelante_antes_hay_que'),
  deficit_first: msg('plan.plan.mas_adelante_antes_el_mes'),
  liquidity_first: msg('plan.plan.no_se_propone_todavia_dejaria'),
  ruled_out: msg('plan.plan.no_se_propone_por_lo'),
  distress: msg('plan.plan.no_se_propone_con_un'),
});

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
const grounds: Partial<Record<StrategyId, string>> = localised({
  F1: msg('plan.plan.faltan_datos_o_hay_cifras'),
  G3: msg('plan.plan.has_marcado_gastos_como_no'),
  G4: msg('plan.plan.has_detallado_gastos_que_se'),
  L1: msg('plan.plan.has_indicado_gastos_anuales_o'),
  L2: msg('plan.plan.el_dinero_disponible_no_llega'),
  I1: msg('plan.plan.tus_ingresos_cambian_a_lo'),
  H1: msg('plan.plan.has_indicado_que_no_sigues'),
  H3: msg('plan.plan.has_senalado_algun_habito_que'),
  P1: msg('plan.plan.el_diagnostico_no_ha_encontrado'),
  P2: msg('plan.plan.tienes_margen_mensual_colchon_de'),
});

const exact = (r: Range | null) => (r && r.min === r.max ? r.min : null);

/**
 * Strategy selection (docs/P05.1-IMPROVEMENT-METHODOLOGY.md): strategies are
 * added from what was detected, then ordered by stage, optional last, category,
 * kind and the order of the problem they answer. Protection comes before
 * deficit, and deficit before building savings. No product is ever named.
 */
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
        label: person
          ? person.label
          : household
            ? t('plan.plan.el_hogar')
            : t('plan.plan.tu'),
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
          : [grounds[id] ?? t('plan.plan.se_basa_en_las_cifras')],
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
      options: aids.map((a) => t('plan.plan.mirar_si_procede', a.summary)),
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
      .map((e) =>
        t(
          'plan.plan.al_mes',
          e.label,
          euros(e.amount!),
          e.necessary ? t('plan.plan.lo_marcas_como_necesario') : '',
        ),
      );
    add('F2', {
      triggers: [
        'budget.deficit',
        'budget.essentials_uncovered',
        'household.individual_vulnerability',
      ],
      text: t(
        'plan.plan.faltan_al_mes',
        euros(gap!),
        catalogue.F2.text,
        minorCannotCover ? t('plan.plan.x', MINOR_WARNING()) : '',
      ),
      options: big,
      impactNote: t('plan.plan.el_efecto_depende_de_que'),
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
      ...(need ? [] : [t('plan.plan.para_que_hace_falta_el')]),
      ...(['vehicle_loan', 'vehicle_running', 'vehicle_fixed'].some(
        (q) => !base.amount(q),
      )
        ? [t('plan.plan.cuota_uso_y_gastos_fijos')]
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
          ? t('plan.plan.el_vehiculo_cuesta_al_mes', euros(monthly))
          : t('plan.plan.falta_el_coste_completo'),
        missing: [t('plan.plan.coste_de_la_alternativa_precio')],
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
            missing: [t('plan.plan.tipo_de_interes_nominal_plazo')],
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
      impactNote: t('plan.plan.si_ya_estan_dentro_del'),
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
      impactNote: t(
        'plan.plan.como_mucho_al_mes_no',
        money(sum.max),
        loose
          .map((i) => `${i.label.toLowerCase()} ${euros(i.amount!)}`)
          .join(', '),
      ),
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
      impactNote: t('plan.plan.como_mucho_al_mes_no_2', money(sum.max)),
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
      impactNote: t(
        'plan.plan.sin_otros_cambios_el_dinero',
        months.min.toLocaleString(intlTag()),
        months.max !== null && months.max !== months.min
          ? t('plan.plan.a', months.max.toLocaleString(intlTag()))
          : '',
      ),
      refs: answered(ctx, 'deficit_cover', 'cash'),
    });
  }
  const irregular = complete(figures.irregularExpenses);
  const saving = !!flow && flow.min >= 0;
  if (main && ((irregular?.max ?? 0) > 0 || (upcoming?.max ?? 0) > 0)) {
    if (saving) add('L1', { refs: answered(ctx, 'exp_annual', 'upcoming') });
    else defer('L1', 'deficit_first');
  }
  /** Target, gap and upcoming payment as three amounts, never one. */
  function reserveNote(): string[] {
    const { cash, committed } = scope;
    if (!upcoming?.max || !cash || !committed) return [];
    const target = {
      min: liquidity.months * committed.min,
      max: liquidity.months * committed.max,
    };
    const lacking = {
      min: Math.max(0, target.min - cash.max),
      max: Math.max(0, target.max - cash.min),
    };
    return [t('reserve.note', euros(target), euros(lacking), euros(upcoming))];
  }
  if (liquidity.coverage && belowReference) {
    if (!flow || flow.min <= 0) {
      if (has('liquidity.low_buffer')) defer('L2', 'deficit_first');
    } else {
      const warned = has('liquidity.low_buffer');
      add('L2', {
        triggers: ['liquidity.low_buffer'],
        ...(!warned && { stage: 'consolidation' as const, optional: true }),
        impactNote: [
          t(
            'plan.plan.referencia_meses_de_gastos_esenciales',
            liquidity.months,
            liquidity.reasons.length
              ? t('plan.plan.porque', liquidity.reasons.join(t('plan.plan.y')))
              : '',
          ),
          ...reserveNote(),
        ].join(' '),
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
    // A known low-period gap is planned before low-impact actions.
    const low = rule('income.low_period')[0];
    add('I1', {
      triggers: incomeRules,
      refs: answered(ctx, 'income_regularity', 'season_low'),
      ...(low && {
        stage: 'stabilisation' as const,
        category: 'deficit' as const,
        impactNote: low.what,
      }),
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
          ? [t('plan.plan.dejar_pasar_un_tiempo_antes')]
          : []),
        ...(is('avoidance')
          ? [t('plan.plan.elegir_un_momento_fijo_para')]
          : []),
        ...(is('hidden') ? [t('plan.plan.pensar_si_quieres_y_puedes')] : []),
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
            text: t('plan.plan.en_las_cifras_compartidas_no'),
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
      title: t('plan.plan.completar_los_datos_que_faltan'),
      objective: t('plan.plan.poder_valorar_las_areas_que'),
      text: t('plan.plan.faltan_datos_para_valorar_algunas'),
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
      ? t('plan.plan.primera_etapa', stageLabels[stage].toLowerCase())
      : t('plan.plan.con_estos_datos_no_se'),
    ...(short && flow!.max < 0
      ? [t('plan.plan.faltan_al_mes_2', euros(gap!))]
      : []),
    ...(minorCannotCover && short ? [MINOR_WARNING()] : []),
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
    notices: [
      EDUCATIONAL_NOTICE(),
      ...(limited ? [PRIVATE_DEBT_NOTICE()] : []),
    ],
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
