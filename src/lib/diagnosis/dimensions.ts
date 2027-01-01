import { localised, msg, t } from '../i18n';
import { euros } from '../detection/base';
import type { Confidence, Severity } from '../detection/types';
import { baseId, complete, concerns, type Ctx } from './context';
import type { Projection } from './upcoming';
import {
  dimensionLabels,
  type Blocker,
  type BlockReason,
  type Dimension,
  type DimensionId,
  type DimensionState,
} from './types';

/** P04.2 §5.1: main dimension first, then the ones it also affects. */
export const assignment: Record<string, DimensionId[]> = {
  'budget.essentials_uncovered': ['sustainability', 'income', 'expenses'],
  'budget.deficit': ['sustainability'],
  'budget.possible_deficit': ['sustainability'],
  'budget.no_saving': ['expenses'],
  'budget.insufficient': ['sustainability', 'income', 'expenses'],
  'income.low_period': ['income', 'sustainability'],
  'income.insecure': ['income'],
  'income.single_payer': ['income'],
  'income.season_unknown': ['income'],
  'income.expected_drop': ['income', 'obligations'],
  'housing.compromises_essentials': ['housing'],
  'housing.high_effort': ['housing'],
  'vehicle.compromises_budget': ['vehicle'],
  'vehicle.necessary_cost': ['vehicle'],
  'vehicle.insufficient': ['vehicle'],
  'debt.arrears': ['debt'],
  'debt.overdue_bills': ['debt'],
  'debt.credit_for_essentials': ['debt'],
  'debt.revolving': ['debt'],
  'debt.cash_advance': ['debt'],
  'debt.high_burden': ['debt'],
  'debt.insufficient': ['debt'],
  'distress.reported': ['debt'],
  'liquidity.cannot_cover_shortfall': ['liquidity'],
  'liquidity.low_buffer': ['liquidity'],
  'liquidity.insufficient': ['liquidity'],
  // Also their own month: otherwise it would read as not assessable.
  'household.individual_vulnerability': ['household', 'sustainability'],
  'household.member_shortfall': ['household'],
  'household.unequal_contribution': ['household'],
  'household.single_income_dependency': ['household', 'income'],
  'spending.small_recurring': ['recurring'],
  'spending.insufficient': ['recurring'],
  'spending.affordability': ['expenses'],
  'spending.optimisation': ['expenses'],
  'subscriptions.unused_or_duplicate': ['recurring'],
  'subscriptions.insufficient': ['recurring'],
  'obligations.upcoming_shortfall': ['obligations', 'liquidity'],
};

const severities: Severity[] = ['critical', 'high', 'moderate'];
const confidences: Confidence[] = ['high', 'medium', 'low'];

const contradicts: Record<string, DimensionId[]> = {
  deficit: ['income', 'expenses', 'sustainability'],
  saving: ['sustainability'],
  nopayment: ['debt', 'sustainability'],
  overpayment: ['debt', 'sustainability'],
  payers: ['debt', 'sustainability'],
  shares: ['debt'],
  duplicate: ['debt'],
  credit: ['debt'],
  overdue: ['debt'],
  liabilities: ['debt'],
  food: ['expenses'],
  essential: ['expenses'],
  contribution: ['expenses', 'household'],
  restricted: ['liquidity'],
  cash: ['liquidity'],
};

/** Question text for a missing datum, never a reproach for withholding it. */
function gap(ctx: Ctx, stepId: string): Blocker {
  const { steps, facts } = ctx.questionnaire;
  const step =
    steps.find((s) => s.id === stepId) ??
    steps.find((s) => baseId(s.id) === baseId(stepId));
  const [id, key] = stepId.split(':') as [string, string?];
  const reason: BlockReason = !step
    ? 'not_asked'
    : facts.withheld(id, key)
      ? 'withheld'
      : 'missing';
  return {
    reason,
    refs: [`answer:${stepId}`],
    text: step
      ? t('diagnosis.dimensions.sin_dato', step.text)
      : t('diagnosis.dimensions.no_se_ha_preguntado'),
  };
}

const block = (reason: BlockReason, text: string, refs: string[] = []) => ({
  reason,
  text,
  refs,
});

const hidden = localised(
  block('private', msg('diagnosis.dimensions.esta_vista_no_usa_respuestas')),
);

/** Data each dimension needs before "no signals" may be said (§5.2). */
function minimum(ctx: Ctx, id: DimensionId, projection: Projection): Blocker[] {
  const { base, figures, people, main, scope } = ctx;
  const { facts } = ctx.questionnaire;
  const need = (step: string, key?: string): Blocker[] =>
    base.known(step, key) !== undefined || facts.notApplicable(step, key)
      ? []
      : [gap(ctx, key ? `${step}:${key}` : step)];
  const outcome = (...names: (keyof typeof figures)[]): Blocker[] =>
    names.flatMap((name) => {
      const o = figures[name];
      if (o.status === 'complete') return [];
      if (!o.missing.length) return [block('no_rule', o.reason)];
      return o.missing.map((m) => {
        if (m.startsWith('contribution_not_classified')) {
          return block(
            'unshared_split',
            t('diagnosis.dimensions.no_se_sabe_que_parte'),
          );
        }
        return gap(ctx, m.replace(/^income_month(?=:|$)/, 'income_month1'));
      });
    });
  const elsewhere = () => [
    block('no_rule', t('diagnosis.dimensions.esto_se_valora_con_las')),
  ];

  switch (id) {
    case 'income':
      return [
        ...outcome('income'),
        ...people.flatMap((a) => [
          ...(base.known('income_has', a.key) === 'yes'
            ? need('income_regularity', a.key)
            : []),
          ...need('income_change', a.key),
          ...(base.known('season_low', a.key) === 'yes'
            ? need('season_income', a.key)
            : []),
          ...(base.known('income_change', a.key) === 'down'
            ? need('income_expected', a.key)
            : []),
        ]),
      ];
    case 'expenses':
      return outcome('expenses', 'essentialExpenses');
    case 'housing': {
      if (!main) return elsewhere();
      const mortgages = facts.debts.filter((d) => d.type === 'mortgage');
      return [
        ...outcome('income'),
        ...need('exp_housing'),
        ...need('debt_types'),
        ...mortgages.flatMap((d) => [
          ...need('debt_payment', d.key),
          ...(facts.asked('debt_payer', d.key)
            ? need('debt_payer', d.key)
            : []),
        ]),
      ];
    }
    case 'vehicle': {
      if (!main) return elsewhere();
      const assets = base.known('asset_types');
      if (!Array.isArray(assets)) return need('asset_types');
      if (!assets.includes('vehicle')) return [];
      if (!base.asked('vehicle_need')) {
        return [
          block(
            'not_asked',
            t('diagnosis.dimensions.no_se_han_preguntado_los'),
          ),
        ];
      }
      return [
        'vehicle_need',
        'vehicle_loan',
        'vehicle_running',
        'vehicle_fixed',
      ].flatMap((q) => need(q));
    }
    case 'debt': {
      const types = need('debt_types');
      const each = facts.debts.flatMap((d) =>
        ['debt_balance', 'debt_payment', 'debt_arrears'].flatMap((q) =>
          need(q, d.key),
        ),
      );
      const owed = base.amount('other_liabilities');
      const overdue = base.known('other_overdue');
      return [
        ...types,
        ...each,
        ...need('credit_essentials'),
        ...(overdue === undefined ? need('other_overdue') : []),
        ...(owed === null ? need('other_liabilities') : []),
        // Owed but not known to be overdue or not: never called a default.
        ...(owed && owed.max > 0 && overdue === undefined
          ? [
              block(
                'missing',
                t(
                  'diagnosis.dimensions.indicas_que_debes_ademas_no',
                  euros(owed),
                ),
                ['answer:other_liabilities'],
              ),
            ]
          : []),
      ];
    }
    case 'liquidity':
      if (!main) return elsewhere();
      return outcome('availableCash', 'essentialExpenses', 'debtService');
    case 'household': {
      if (facts.mode === 'personal' || facts.adults.length < 2) {
        return [
          block(
            'no_rule',
            t('diagnosis.dimensions.solo_hay_una_persona_adulta'),
          ),
        ];
      }
      return [
        ...(facts.mode === 'combined'
          ? [
              block(
                'no_rule',
                t('diagnosis.dimensions.no_se_sabe_cuanto_aportan'),
              ),
            ]
          : []),
        ...(scope.income ? [] : outcome('income')),
        ...facts.adults.flatMap((a) => need('exp_personal', a.key)),
      ];
    }
    case 'recurring': {
      const none = base.amount('exp_subscriptions')?.max === 0;
      const small = base.known('small_count') !== undefined;
      const subs = base.known('subs_issues') !== undefined || none;
      if (small && subs) return [];
      // Only what is really missing is named.
      const gaps = [
        ...(small
          ? []
          : [['small_count', t('diagnosis.dimensions.las_compras_pequenas')]]),
        ...(subs
          ? []
          : [['subs_issues', t('diagnosis.dimensions.las_suscripciones')]]),
      ] as [string, string][];
      return [
        block(
          gaps.some(([id]) => !base.asked(id)) ? 'not_asked' : 'missing',
          t(
            'diagnosis.dimensions.no_se_han_revisado',
            gaps.map(([, name]) => name).join(t('diagnosis.dimensions.ni')),
          ),
        ),
      ];
    }
    case 'obligations': {
      if (!main) return elsewhere();
      if (projection.result === 'covers') return [];
      if (projection.result === 'unknown') {
        return [
          ...need('upcoming'),
          block(
            'missing',
            t('diagnosis.dimensions.faltan_datos_de_pagos_dinero'),
          ),
        ];
      }
      return [
        block('no_rule', t('diagnosis.dimensions.no_hay_pagos_grandes_a')),
      ];
    }
    case 'sustainability':
      return outcome('cashFlow');
  }
}

/**
 * A dimension with anything blocking it is not assessable: absence of findings
 * is never read as good health.
 */
export function dimensions(ctx: Ctx, projection: Projection): Dimension[] {
  const result: Dimension[] = [];
  const ids = Object.keys(dimensionLabels) as DimensionId[];
  // Sustainability depends on liquidity and debt, so it goes last.
  for (const id of ids) {
    const signals = ctx.signals.filter((s) => assignment[s.rule]?.includes(id));
    const raised = concerns(signals);
    const blockers: Blocker[] = [
      ...minimum(ctx, id, projection),
      ...signals
        .filter((s) => s.status === 'insufficient')
        .map((s) => block('missing', s.title, s.refs)),
      ...ctx.contradictions
        .filter((c) => contradicts[c.id.split('_')[0]!]?.includes(id))
        .map((c) => block('contradiction', c.message, [`answer:${c.fix}`])),
    ];
    if (id === 'sustainability') {
      for (const other of ['liquidity', 'debt'] as const) {
        const d = result.find((x) => x.id === other)!;
        if (d.state === 'not_assessable') {
          blockers.push(
            block(
              'missing',
              t(
                'diagnosis.dimensions.no_se_puede_valorar',
                dimensionLabels[other].toLowerCase(),
              ),
            ),
          );
        }
      }
    }
    // Fixed, whatever was answered: its presence must reveal nothing.
    if (ctx.limited && (id === 'debt' || id === 'recurring')) {
      const kept =
        id === 'debt'
          ? blockers.filter(
              (b) => !b.refs.some((r) => r.includes('credit_essentials')),
            )
          : [];
      blockers.splice(0, blockers.length, ...kept, hidden);
    }
    const unique = [...new Map(blockers.map((b) => [b.text, b])).values()];
    // A declared fact worth watching, which is not a problem by itself.
    const noted =
      id === 'income'
        ? signals.find((s) => s.rule === 'income.single_payer')
        : undefined;
    const state: DimensionState = raised.some((s) => s.status === 'problem')
      ? 'attention'
      : raised.length || noted
        ? 'watch'
        : unique.length
          ? 'not_assessable'
          : 'no_signals';
    const severity =
      severities.find((v) => raised.some((s) => s.severity === v)) ?? null;
    const marking = raised
      .filter((s) => s.severity === severity)
      .map((s) => confidences.indexOf(s.confidence));
    result.push({
      id,
      label: dimensionLabels[id],
      perspective: ctx.perspective,
      state,
      incomplete: raised.length > 0 && unique.length > 0,
      severity,
      confidence: marking.length ? confidences[Math.max(...marking)]! : null,
      signals: signals.map((s) => s.id),
      blockers: unique,
      ...(noted && {
        note: t('diagnosis.dimensions.todo_el_ingreso_depende_de'),
      }),
      // Not even as a reference may a hidden answer show through.
      refs: [...new Set(refsFor(ctx, id, signals))].filter(
        (r) =>
          !ctx.limited ||
          (id !== 'recurring' && !r.includes('credit_essentials')),
      ),
    });
  }
  return result;
}

const data: Record<DimensionId, string[]> = {
  income: ['income_net', 'income_month1', 'income_change', 'income_regularity'],
  expenses: ['exp_essential', 'exp_food', 'exp_utilities'],
  housing: ['exp_housing', 'debt_payment'],
  vehicle: ['asset_types', 'vehicle_need'],
  debt: ['debt_types', 'debt_arrears', 'other_overdue', 'credit_essentials'],
  liquidity: ['cash', 'restricted'],
  household: ['adults', 'exp_personal'],
  recurring: ['small_count', 'subs_issues', 'exp_subscriptions'],
  obligations: ['upcoming'],
  sustainability: ['cash', 'debt_types'],
};

function refsFor(ctx: Ctx, id: DimensionId, signals: { refs: string[] }[]) {
  if (signals.length) return signals.flatMap((s) => s.refs);
  const answers = Object.keys(ctx.questionnaire.active)
    .filter((step) => data[id].includes(baseId(step)))
    .map((step) => `answer:${step}`);
  return id === 'sustainability' && complete(ctx.figures.cashFlow)
    ? [...answers, `calc:${ctx.perspective}.cashFlow`]
    : answers;
}
