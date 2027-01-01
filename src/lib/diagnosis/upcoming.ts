import { localised, msg, t } from '../i18n';
import { euros } from '../detection/base';
import type { Questionnaire } from '../questionnaire/engine';
import type { Range } from '../questionnaire/money';
import type { Instance } from '../questionnaire/types';
import { complete, type Ctx } from './context';
import type { Signal } from './types';

/*
 * P04.2 §9: the three months after the assessment. A projection, never a fact.
 */
export interface Projection {
  result: 'covers' | 'does_not_cover' | 'may_not_cover' | 'unknown';
  upcoming: Range | null;
  need: Range | null;
  resources: Range | null;
  gap: Range | null;
  refs: string[];
}

/** One person's income in a future month. Null means "not known". */
interface Month {
  min: number | null;
  max: number | null;
}

const monthsAfter = (asOf: string, n: number) => {
  const [year, month] = asOf.split('-').map(Number) as [number, number];
  const total = year * 12 + month - 1 + n;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}`;
};

/**
 * One adult's expected income in a future month, as a range over the declared
 * changes and low season.
 */
function personMonth(ctx: Ctx, adult: Instance, month: string): Month {
  const { base } = ctx;
  const key = adult.key;
  if (base.known('income_has', key) === 'no') return { min: 0, max: 0 };
  const now = base.monthlyIncome(adult);
  if (!now) return { min: null, max: null };

  const options: Month[] = [];
  const change = base.known('income_change', key);
  const when = base.known('income_change_when', key) as string | undefined;
  const next = base.amount('income_expected', key);
  if (change === 'down') {
    if (next && when) {
      options.push(month >= when ? next : now);
    } else options.push({ min: next?.min ?? null, max: now.max });
  } else if (change === 'up') {
    const reached = next && (!when || month >= when);
    options.push({ min: now.min, max: reached ? next.max : now.max });
  }
  if (base.known('season_low', key) === 'yes') {
    // Which months are low is not asked, so all three might be.
    const low = base.amount('season_income', key);
    options.push({ min: low?.min ?? null, max: now.max });
  }
  if (!options.length) return now;
  return {
    min: options.some((o) => o.min === null)
      ? null
      : Math.min(...options.map((o) => o.min!)),
    max: options.some((o) => o.max === null)
      ? null
      : Math.max(...options.map((o) => o.max!)),
  };
}

/**
 * Whether cash plus three months of income covers three months of costs and the
 * known payments. Yearly costs may be the same payments as `upcoming`, so the
 * low end does not count both.
 */
export function project(ctx: Ctx): Projection {
  const { base, figures, people, asOf } = ctx;
  const upcoming = base.amount('upcoming');
  const cash = complete(figures.availableCash);
  const spending = complete(figures.expenses);
  const yearly = complete(figures.irregularExpenses);
  const debt = complete(figures.debtService);
  const refs = [
    ...Object.keys(ctx.questionnaire.active)
      .filter((id) => id.startsWith('upcoming'))
      .map((id) => `answer:${id}`),
    ...[
      'availableCash',
      'income',
      'expenses',
      'irregularExpenses',
      'debtService',
    ].map((n) => `calc:${ctx.perspective}.${n}`),
  ];
  const unknown = {
    result: 'unknown' as const,
    upcoming,
    need: null,
    resources: null,
    gap: null,
    refs,
  };
  if (!upcoming || !cash || !spending || !yearly || !debt) return unknown;

  // The yearly costs already spread over the months may be the same payments.
  const low = 3 * (spending.min - yearly.max + debt.min);
  const need = {
    min: Math.max(upcoming.min, low + upcoming.min),
    max: 3 * (spending.max + debt.max) + upcoming.max,
  };

  let min: number | null = cash.min;
  let max: number | null = cash.max;
  const dependants =
    ctx.perspective === 'household' ? ctx.questionnaire.facts.dependants : [];
  for (let n = 1; n <= 3; n++) {
    const month = monthsAfter(asOf, n);
    for (const adult of people) {
      const earned = personMonth(ctx, adult, month);
      min = min === null || earned.min === null ? null : min + earned.min;
      max = max === null || earned.max === null ? null : max + earned.max;
    }
    for (const person of dependants) {
      const given = base.amount('dependant_income', person.key);
      if (given) {
        if (min !== null) min += given.min;
        if (max !== null) max += given.max;
      } else if (
        ctx.questionnaire.facts.withheld('dependant_income', person.key)
      ) {
        max = null;
      }
    }
  }
  const resources = min !== null && max !== null ? { min, max } : null;
  const result =
    min !== null && min >= need.max
      ? 'covers'
      : max !== null && max < need.min
        ? 'does_not_cover'
        : resources
          ? 'may_not_cover'
          : 'unknown';
  return {
    result,
    upcoming,
    need,
    resources,
    gap:
      resources && result !== 'covers' && result !== 'unknown'
        ? {
            min: Math.max(0, need.min - resources.max),
            max: Math.max(0, need.max - resources.min),
          }
        : null,
    refs,
  };
}

export const DATE_WARNING = () =>
  t('diagnosis.upcoming.aunque_el_total_alcance_un');

export function upcomingSignal(ctx: Ctx, p: Projection): Signal | null {
  if (!ctx.main) return null;
  if (p.result !== 'does_not_cover' && p.result !== 'may_not_cover')
    return null;
  // With nothing big coming, the shortfall is the monthly one, counted there.
  if (!p.upcoming || p.upcoming.max === 0) return null;
  const sure = p.result === 'does_not_cover';
  const doubtful = ctx.contradictions.length > 0;
  return {
    id: `obligations.upcoming_shortfall:${ctx.perspective}`,
    rule: 'obligations.upcoming_shortfall',
    origin: 'diagnosis',
    perspective: ctx.perspective,
    status: 'warning',
    severity: sure ? 'high' : 'moderate',
    confidence: doubtful ? 'low' : 'medium',
    title: sure
      ? t('diagnosis.upcoming.los_pagos_de_los_proximos')
      : t('diagnosis.upcoming.los_pagos_de_los_proximos_2'),
    what: t(
      'diagnosis.upcoming.en_tres_meses_harian_falta',
      euros(p.need!),
      p.resources
        ? euros(p.resources)
        : t('diagnosis.upcoming.menos_de_lo_necesario'),
    ),
    why: t('diagnosis.upcoming.si_no_llega_habria_que'),
    evidence: [
      {
        label: t('diagnosis.upcoming.haria_falta_en_tres_meses'),
        value: euros(p.need!),
      },
      ...(p.resources
        ? [
            {
              label: t('diagnosis.upcoming.habria_en_tres_meses'),
              value: euros(p.resources),
            },
          ]
        : []),
    ],
    refs: p.refs,
    missing: [t('diagnosis.upcoming.en_que_fecha_vence_cada')],
    impact: null,
  };
}

const distress: Record<string, string> = localised({
  embargo: msg('diagnosis.upcoming.un_embargo'),
  eviction: msg('diagnosis.upcoming.un_desahucio_una_ejecucion_o'),
  insolvency: msg('diagnosis.upcoming.un_concurso_o_una_exoneracion'),
});

/** What the person reports: there is no rule to infer it from figures. */
export function distressSignal(questionnaire: Questionnaire): Signal | null {
  const chosen = questionnaire.facts.known('distress');
  if (!Array.isArray(chosen)) return null;
  const list = (chosen as string[]).flatMap((c) => distress[c] ?? []);
  if (!list.length) return null;
  const perspective =
    questionnaire.facts.mode === 'personal' ? 'individual' : 'household';
  return {
    id: `distress.reported:${perspective}`,
    rule: 'distress.reported',
    origin: 'diagnosis',
    perspective,
    status: 'problem',
    severity: 'critical',
    confidence: 'high',
    title: t('diagnosis.upcoming.hay_un_proceso_grave_por'),
    what: t('diagnosis.upcoming.indicas', list.join(t('diagnosis.upcoming.y'))),
    why: t('diagnosis.upcoming.un_proceso_asi_suele_tener'),
    evidence: [],
    refs: ['answer:distress'],
    missing: [t('diagnosis.upcoming.en_que_fase_esta_y')],
    impact: null,
  };
}
