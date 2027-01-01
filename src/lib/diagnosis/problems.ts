import { localised, msg, t } from '../i18n';
import { euros, impactLabel, money } from '../detection/base';
import { order as detectionOrder } from '../detection/detect';
import { mortgagePayments } from '../detection/triggers';
import type { Confidence, Severity } from '../detection/types';
import type { Range } from '../questionnaire/money';
import {
  answered,
  calc,
  complete,
  concerns,
  statement,
  type Ctx,
} from './context';
import { DATE_WARNING, type Projection } from './upcoming';
import type {
  Component,
  Explanation,
  Level,
  Problem,
  Signal,
  Statement,
  Urgency,
} from './types';

type Role = Problem['related'][number]['role'];
type Group =
  | 'arrears'
  | 'shortfall'
  | 'upcoming'
  | 'liquidity'
  | 'credit'
  | 'income'
  | 'member'
  | 'costs'
  | 'margin';

/** P04.2 §6, in order: a signal goes into the first problem that admits it. */
const groups: {
  id: Group;
  level: Level;
  anchors: string[];
  related: Record<string, Role>;
  /** Which signals may open it, when not all of its rules do. */
  opens?: (signal: Signal) => boolean;
}[] = [
  {
    id: 'arrears',
    level: 1,
    anchors: ['debt.overdue_bills', 'debt.arrears', 'distress.reported'],
    related: {
      'debt.arrears': 'consequence',
      'debt.overdue_bills': 'consequence',
      'distress.reported': 'consequence',
    },
  },
  {
    id: 'shortfall',
    level: 2,
    anchors: [
      'budget.essentials_uncovered',
      'housing.compromises_essentials',
      'budget.deficit',
      'budget.possible_deficit',
    ],
    related: {
      'housing.compromises_essentials': 'cause',
      'housing.high_effort': 'cause',
      'vehicle.compromises_budget': 'cause',
      'debt.high_burden': 'cause',
      'liquidity.cannot_cover_shortfall': 'consequence',
      'debt.credit_for_essentials': 'coping',
      'debt.cash_advance': 'coping',
      'spending.affordability': 'opportunity',
    },
  },
  {
    // Known payments that are not covered in any case the figures allow.
    id: 'upcoming',
    level: 2,
    anchors: ['obligations.upcoming_shortfall'],
    related: { 'liquidity.low_buffer': 'consequence' },
    opens: (s) => s.severity === 'high',
  },
  {
    id: 'liquidity',
    level: 3,
    anchors: [
      'liquidity.cannot_cover_shortfall',
      'liquidity.low_buffer',
      'obligations.upcoming_shortfall',
    ],
    related: {
      'liquidity.low_buffer': 'consequence',
      'obligations.upcoming_shortfall': 'consequence',
    },
  },
  {
    id: 'credit',
    level: 4,
    anchors: [
      'debt.revolving',
      'debt.credit_for_essentials',
      'debt.cash_advance',
      'debt.high_burden',
    ],
    related: {
      'debt.credit_for_essentials': 'coping',
      'debt.cash_advance': 'coping',
      'debt.high_burden': 'cause',
    },
  },
  {
    id: 'income',
    level: 5,
    anchors: [
      'income.low_period',
      'income.expected_drop',
      'household.single_income_dependency',
    ],
    related: {
      'income.expected_drop': 'cause',
      'household.single_income_dependency': 'consequence',
      'income.insecure': 'cause',
      'income.single_payer': 'cause',
    },
  },
  {
    id: 'member',
    level: 5,
    anchors: [
      'household.individual_vulnerability',
      'household.member_shortfall',
    ],
    related: { 'household.unequal_contribution': 'cause' },
  },
  {
    id: 'costs',
    level: 6,
    anchors: ['vehicle.compromises_budget', 'housing.high_effort'],
    related: { 'housing.high_effort': 'cause' },
  },
  {
    id: 'margin',
    level: 6,
    anchors: [
      'budget.no_saving',
      'subscriptions.unused_or_duplicate',
      'spending.small_recurring',
      'spending.affordability',
    ],
    related: {
      'spending.affordability': 'opportunity',
      'subscriptions.unused_or_duplicate': 'opportunity',
      'spending.small_recurring': 'opportunity',
    },
  },
];

interface Grouped {
  group: (typeof groups)[number];
  anchor: Signal;
  related: { signal: Signal; role: Role }[];
}

/**
 * One underlying problem per group: related findings become causes or symptoms
 * of an anchor, and each finding is used once. Context findings may explain a
 * problem but never open one.
 */
function consolidate(signals: Signal[]): Grouped[] {
  const taken = new Set<string>();
  const found: Grouped[] = [];
  const raised = concerns(signals);
  for (const group of groups) {
    const free = () => raised.filter((s) => !taken.has(s.id));
    const anchors = group.anchors.flatMap((rule) =>
      free().filter((s) => s.rule === rule && (group.opens?.(s) ?? true)),
    );
    const first = anchors[0];
    if (!first) continue;
    // Two people each falling short are two problems, not one.
    const heads =
      group.id === 'member'
        ? anchors
        : group.id === 'income'
          ? anchors.filter(
              (s, i) =>
                s.rule === first.rule &&
                anchors.findIndex((x) => x.member === s.member) === i,
            )
          : [first];
    for (const anchor of heads) taken.add(anchor.id);
    for (const anchor of heads) {
      const related = [
        ...raised,
        // Context findings may explain a problem, never open one.
        ...signals.filter((s) => s.status === 'context'),
      ].flatMap((s) => {
        const role = group.related[s.rule];
        if (!role || taken.has(s.id)) return [];
        if (s.member && anchor.member && s.member !== anchor.member) return [];
        taken.add(s.id);
        return [{ signal: s, role }];
      });
      found.push({ group, anchor, related });
    }
  }
  return found;
}

/* ---- Attribution (§7) ---- */

const labels: Record<Component, string> = localised({
  income: msg('diagnosis.problems.ingresos_frente_a_los_gastos'),
  housing: msg('diagnosis.problems.vivienda'),
  vehicle: msg('diagnosis.problems.vehiculo'),
  instalments: msg('diagnosis.problems.cuotas_de_deudas'),
  discretionary: msg('diagnosis.problems.gastos_prescindibles'),
  subscriptions: msg('diagnosis.problems.suscripciones_que_sobran'),
  small_spending: msg('diagnosis.problems.compras_pequenas'),
});
const overlaps: Record<Component, Component[]> = {
  income: [],
  housing: ['instalments'],
  vehicle: ['instalments', 'discretionary'],
  instalments: ['housing', 'vehicle'],
  discretionary: ['subscriptions', 'small_spending', 'vehicle'],
  subscriptions: ['discretionary'],
  small_spending: ['discretionary'],
};
const verdicts: Record<Explanation['verdict'], string> = localised({
  could_explain_alone: msg('diagnosis.problems.este_pago_es_igual_o'),
  contributes: msg('diagnosis.problems.este_pago_es_parte_pero'),
  depends: msg('diagnosis.problems.segun_las_cifras_podria_explicarlo'),
  unknown: msg('diagnosis.problems.no_sabemos_cuanto_supone'),
});

export const NOT_WASTE = () => t('diagnosis.problems.que_un_pago_sea_grande');

function explanations(ctx: Ctx, uncovered: boolean, gap: Range): Explanation[] {
  const { base, figures, signals } = ctx;
  const impactOf = (...rules: string[]) =>
    signals.find((s) => rules.includes(s.rule) && s.impact);
  const rows: {
    component: Component;
    amount: Range | null;
    refs: string[];
    necessary?: boolean;
  }[] = [];

  if (ctx.main) {
    const rent = base.amount('exp_housing');
    const loan = mortgagePayments(ctx.questionnaire.facts, ctx.perspective);
    const paid = loan.missing.length ? null : loan;
    if (rent || paid?.max) {
      rows.push({
        component: 'housing',
        amount:
          rent && paid
            ? { min: rent.min + paid.min, max: rent.max + paid.max }
            : null,
        refs: answered(ctx, 'exp_housing', 'debt_payment'),
      });
    }
    const car = impactOf(
      'vehicle.compromises_budget',
      'vehicle.necessary_cost',
    );
    const assets = base.known('asset_types');
    if (car || (Array.isArray(assets) && assets.includes('vehicle'))) {
      rows.push({
        component: 'vehicle',
        amount: car?.impact?.monthly ?? null,
        refs: car?.refs ?? answered(ctx, 'asset_types'),
        necessary: signals.some((s) => s.rule === 'vehicle.necessary_cost'),
      });
    }
  }
  rows.push({
    component: 'instalments',
    amount: complete(figures.debtService),
    refs: calc(ctx, 'debtService'),
  });
  rows.push({
    component: 'discretionary',
    amount: complete(figures.nonEssentialExpenses),
    refs: calc(ctx, 'nonEssentialExpenses'),
  });
  for (const [component, rule] of [
    ['subscriptions', 'subscriptions.unused_or_duplicate'],
    ['small_spending', 'spending.small_recurring'],
  ] as const) {
    const signal = impactOf(rule);
    if (signal) {
      rows.push({
        component,
        amount: signal.impact!.monthly,
        refs: signal.refs,
      });
    }
  }

  const shown = rows.filter((r) => !r.amount || r.amount.max > 0);
  const present = new Set(shown.map((r) => r.component));
  const minor = ['discretionary', 'subscriptions', 'small_spending'];
  return shown.map(({ component, amount, refs, necessary = false }) => {
    let verdict: Explanation['verdict'] = !amount
      ? 'unknown'
      : amount.min >= gap.max
        ? 'could_explain_alone'
        : amount.max < gap.min
          ? 'contributes'
          : 'depends';
    // With essentials uncovered, small items are never the explanation.
    if (uncovered && amount && minor.includes(component)) {
      verdict = 'contributes';
    }
    return {
      component,
      label: labels[component],
      amount,
      verdict,
      text:
        uncovered && minor.includes(component) && amount
          ? verdicts.contributes
          : verdicts[verdict],
      overlaps: overlaps[component].filter((o) => present.has(o)),
      necessary,
      refs,
    };
  });
}

/* ---- Statements ---- */

const causes: Record<string, string> = localised({
  income: msg('diagnosis.problems.los_ingresos_no_alcanzan'),
  irregular: msg('diagnosis.problems.los_ingresos_cambian'),
  unexpected: msg('diagnosis.problems.hay_gastos_imprevistos'),
  timing: msg('diagnosis.problems.las_fechas_de_cobro_y'),
  spending: msg('diagnosis.problems.se_gasta_mas_de_lo'),
});
const covers: Record<string, string> = localised({
  savings: msg('diagnosis.problems.con_ahorros'),
  credit: msg('diagnosis.problems.con_credito'),
  family: msg('diagnosis.problems.con_ayuda_de_otras_personas'),
  unpaid: msg('diagnosis.problems.dejando_pagos_pendientes'),
});
const needs: Record<string, string> = localised({
  work: msg('diagnosis.problems.para_trabajar'),
  care: msg('diagnosis.problems.para_cuidar_o_llevar_a'),
  access: msg('diagnosis.problems.por_movilidad_o_discapacidad'),
});

/** Things outside immediate choice, each from an explicit answer. */
function circumstances(ctx: Ctx, group: Group): Statement[] {
  const { base, people } = ctx;
  const { facts } = ctx.questionnaire;
  const out: Statement[] = [];
  const say = (text: string, ...ids: string[]) =>
    out.push(statement('fact', 'circumstance', text, answered(ctx, ...ids)));
  if (
    !['shortfall', 'upcoming', 'liquidity', 'arrears', 'income'].includes(group)
  )
    return out;
  if (facts.dependants.length) {
    const count = facts.dependants.length;
    say(
      count === 1
        ? t('diagnosis.problems.hay_una_persona_que_depende')
        : t('diagnosis.problems.hay_personas_que_dependen_de', count),
      'dependants',
    );
  }
  if (
    people.some((a) => base.known('income_regularity', a.key) === 'irregular')
  ) {
    say(
      t('diagnosis.problems.los_ingresos_cambian_de_un'),
      'income_regularity',
    );
  }
  if (people.some((a) => base.known('season_low', a.key) === 'yes')) {
    say(t('diagnosis.problems.hay_epocas_del_ano_con'), 'season_low');
  }
  if (people.some((a) => base.known('income_change', a.key) === 'down')) {
    say(t('diagnosis.problems.se_espera_que_bajen_los'), 'income_change');
  }
  if (base.known('surprises') === 'several') {
    say(
      t('diagnosis.problems.indicas_varios_imprevistos_importantes_en'),
      'surprises',
    );
  }
  // Housing and vehicle only bear on a gap in the month.
  if (!ctx.main || group !== 'shortfall') return out;
  const need = base.known('vehicle_need') as string;
  if (needs[need])
    say(
      t('diagnosis.problems.el_vehiculo_hace_falta', needs[need]),
      'vehicle_need',
    );
  if (base.known('home_alternative') === 'no') {
    say(t('diagnosis.problems.indicas_que_no_hay_una'), 'home_alternative');
  }
  return out;
}

function habits(ctx: Ctx): Statement[] {
  if (!ctx.own) return [];
  const { base } = ctx;
  const often = (id: string) =>
    ['often', 'always'].includes(base.known(id) as string);
  const out: Statement[] = [];
  const say = (text: string, id: string) =>
    out.push(statement('fact', 'habit', text, answered(ctx, id), true));
  if (often('impulse')) {
    say(t('diagnosis.problems.indicas_que_haces_compras_no'), 'impulse');
  }
  if (often('unneeded')) {
    say(t('diagnosis.problems.indicas_que_compras_cosas_que'), 'unneeded');
  }
  if (base.known('budget') === 'no') {
    say(t('diagnosis.problems.indicas_que_no_tienes_presupuesto'), 'budget');
  }
  return out;
}

function possibleCauses(ctx: Ctx, anchor: Signal): Statement[] {
  const { base } = ctx;
  const out: Statement[] = [];
  const maybe = (text: string) =>
    out.push(statement('possible', 'possible_cause', text, anchor.refs));
  const why = base.known('credit_cause');
  const fromCredit =
    anchor.rule.startsWith('budget.') || anchor.rule.startsWith('debt.credit');
  if (Array.isArray(why) && fromCredit) {
    out.push(
      statement(
        'fact',
        'possible_cause',
        t(
          'diagnosis.problems.motivo_que_indicas_para_usar',
          (why as string[]).flatMap((c) => causes[c] ?? []).join(', '),
        ),
        answered(ctx, 'credit_cause'),
      ),
    );
  }
  if (anchor.rule === 'debt.arrears' || anchor.rule === 'debt.overdue_bills') {
    maybe(t('diagnosis.problems.el_atraso_puede_venir_de'));
  }
  if (anchor.rule === 'liquidity.low_buffer') {
    maybe(t('diagnosis.problems.puede_haber_poco_margen_imprevistos'));
  }
  if (anchor.rule === 'budget.no_saving') {
    maybe(t('diagnosis.problems.puede_haber_gastos_sin_contar'));
  }
  return out;
}

/* ---- Priority (§10) ---- */

const severities: (Severity | null)[] = ['critical', 'high', 'moderate', null];
const confidences: Confidence[] = ['high', 'medium', 'low'];
const urgencies: Urgency[] = ['immediate', 'near', 'ongoing', 'undetermined'];

const monthIndex = (month: string) => {
  const [y, m] = month.split('-').map(Number) as [number, number];
  return y * 12 + m - 1;
};

/** Months until a declared drop, or null when no date is known. */
function dropIn(ctx: Ctx, signal: Signal): number | null {
  const when = ctx.base.known('income_change_when', signal.member);
  return typeof when === 'string'
    ? monthIndex(when) - monthIndex(ctx.asOf)
    : null;
}

/**
 * Orders by level, urgency, severity, then confidence. A gap is shown on one
 * problem only and is never a sum of causes, which may overlap.
 * Rules: docs/P04.2-IMPLEMENTATION-SPEC.md.
 */
export function problems(ctx: Ctx, projection: Projection): Problem[] {
  const { base, scope, figures } = ctx;
  const unpaid =
    Array.isArray(base.known('deficit_cover')) &&
    (base.known('deficit_cover') as string[]).includes('unpaid');
  const flow = complete(figures.cashFlow);

  const grouped = consolidate(ctx.signals);
  const hasShortfall = grouped.some((g) => g.group.id === 'shortfall');
  const hasUpcoming = grouped.some((g) => g.group.id === 'upcoming');
  const built = grouped.map(({ group, anchor, related }): Problem => {
    const members = [anchor, ...related.map((r) => r.signal)];
    const has = (...rules: string[]) =>
      members.some((s) => rules.includes(s.rule));
    const uncovered = has('budget.essentials_uncovered');
    const short = ['shortfall', 'upcoming', 'liquidity'].includes(group.id);
    const level: Level =
      group.id === 'shortfall' &&
      has('budget.essentials_uncovered', 'housing.compromises_essentials')
        ? 1
        : group.level;

    const drop = members.find((s) => s.rule === 'income.expected_drop');
    const inMonths = drop ? dropIn(ctx, drop) : null;
    const override: Problem['override'] =
      group.id === 'arrears' || (group.id === 'shortfall' && unpaid)
        ? 'arrears'
        : has(
              'budget.essentials_uncovered',
              'housing.compromises_essentials',
              'liquidity.cannot_cover_shortfall',
            )
          ? 'basic_needs'
          : drop?.status === 'warning' &&
              inMonths !== null &&
              inMonths >= 0 &&
              inMonths <= 1
            ? 'imminent'
            : null;
    const urgency: Urgency = override
      ? 'immediate'
      : has('obligations.upcoming_shortfall', 'income.low_period') ||
          (inMonths !== null && inMonths >= 0 && inMonths <= 3)
        ? 'near'
        : drop && inMonths === null
          ? 'undetermined'
          : 'ongoing';

    // Each gap appears once, from the figures, never as a sum of causes.
    // The gap belongs to one problem: the shortfall one when there is one.
    const gapHere =
      group.id === 'shortfall' ||
      (!hasShortfall &&
        (group.id === 'upcoming' ||
          (group.id === 'liquidity' && !hasUpcoming)));
    const monthlyGap =
      gapHere && flow && flow.min < 0
        ? { min: Math.max(0, -flow.max), max: -flow.min }
        : null;
    const essentialGap =
      uncovered && scope.floor && scope.income
        ? {
            min: Math.max(0, scope.floor.min - scope.income.max),
            max: Math.max(0, scope.floor.max - scope.income.min),
          }
        : null;
    const periodGap = has('obligations.upcoming_shortfall')
      ? projection.gap
      : null;
    const impacts = members.flatMap((s) =>
      s.impact ? [{ ...s.impact, source: impactLabel(s) }] : [],
    );
    // Attribution needs the whole gap, not just a lower bound of it.
    const list = monthlyGap ? explanations(ctx, uncovered, monthlyGap) : [];

    const statements: Statement[] = [
      statement(
        anchor.status === 'problem' ? 'calculation' : 'estimate',
        'problem',
        anchor.what,
        anchor.refs,
      ),
      ...related.map(({ signal, role }) =>
        statement(
          signal.status === 'problem' || signal.status === 'context'
            ? 'fact'
            : 'estimate',
          role === 'cause' ? 'factor' : 'symptom',
          signal.what,
          signal.refs,
        ),
      ),
    ];
    if (essentialGap && flow && flow.max < 0) {
      statements.push(
        statement(
          'calculation',
          'note',
          t(
            'diagnosis.problems.en_total_contando_el_resto',
            euros({ min: -flow.max, max: -flow.min }),
          ),
          calc(ctx, 'cashFlow'),
        ),
      );
    }
    const cover = base.known('deficit_cover');
    if (group.id === 'shortfall' && Array.isArray(cover)) {
      const how = (cover as string[]).flatMap((c) => covers[c] ?? []);
      if (how.length) {
        statements.push(
          statement(
            'fact',
            'symptom',
            t(
              'diagnosis.problems.la_diferencia_se_cubre',
              how.join(t('diagnosis.problems.y')),
            ),
            answered(ctx, 'deficit_cover'),
          ),
        );
      }
    }
    if (uncovered) {
      statements.push(
        statement(
          'calculation',
          'factor',
          t('diagnosis.problems.la_causa_principal_es_que'),
          anchor.refs,
        ),
      );
    } else if (short) statements.push(...habits(ctx));
    if (list.length) {
      statements.push(statement('fact', 'note', NOT_WASTE(), anchor.refs));
    }
    statements.push(
      ...circumstances(ctx, group.id),
      ...possibleCauses(ctx, anchor),
    );
    if (group.id === 'margin' && !uncovered) statements.push(...habits(ctx));
    if (periodGap) {
      statements.push(
        statement('estimate', 'note', DATE_WARNING(), projection.refs),
      );
      if (periodGap.max > 0) {
        statements.push(
          statement(
            'estimate',
            'note',
            t('diagnosis.problems.en_el_periodo_de_tres', money(periodGap.max)),
            projection.refs,
          ),
        );
      }
    }
    statements.push(
      ...[...new Set(members.flatMap((s) => s.missing))].map((text) =>
        statement('unknown', 'missing', text, anchor.refs),
      ),
    );

    return {
      id: [group.id, ctx.perspective, anchor.member].filter(Boolean).join(':'),
      title: anchor.title,
      why: anchor.why,
      evidence: [
        ...new Map(
          members.flatMap((s) => s.evidence).map((e) => [e.label, e]),
        ).values(),
      ],
      confirmed: anchor.status === 'problem',
      anchor: anchor.id,
      related: related.map((r) => ({ signal: r.signal.id, role: r.role })),
      level,
      effectiveLevel: override ? 1 : level,
      override,
      severity:
        severities.find((v) => members.some((s) => s.severity === v)) ?? null,
      confidence: anchor.confidence,
      urgency,
      confirmFirst: anchor.confidence === 'low',
      impact: {
        monthlyGap,
        annualGap: monthlyGap && {
          min: monthlyGap.min * 12,
          max: monthlyGap.max * 12,
        },
        essentialGap,
        periodGap,
        cost: impacts.filter((i) => i.kind === 'cost'),
        possibleSaving: impacts.filter((i) => i.kind === 'possible_saving'),
      },
      explanations: list,
      statements,
      refs: [...new Set(members.flatMap((s) => s.refs))],
    };
  });

  const place = (p: Problem) => {
    const at = detectionOrder.indexOf(p.anchor.split(':')[0]!);
    return at < 0 ? detectionOrder.length : at;
  };
  return built.sort(
    (a, b) =>
      a.effectiveLevel - b.effectiveLevel ||
      urgencies.indexOf(a.urgency) - urgencies.indexOf(b.urgency) ||
      severities.indexOf(a.severity) - severities.indexOf(b.severity) ||
      confidences.indexOf(a.confidence) - confidences.indexOf(b.confidence) ||
      place(a) - place(b) ||
      a.id.localeCompare(b.id),
  );
}
