import { t } from '../i18n';
import type { Ctx } from '../diagnosis/context';
import type { Range } from '../questionnaire/money';
import type { LiquidityReference } from './types';

/**
 * An internal protection reference, not a safety guarantee. Three months is
 * the approved P03 value; six, the top of the range Finanzas para Todos gives,
 * is used when income is unstable or others depend on it (ENCLARO rule).
 * Known upcoming payments are set aside before counting.
 */
export function liquidityReference(
  ctx: Ctx,
  upcoming: Range | null,
): LiquidityReference {
  const { base, people, scope } = ctx;
  const unstable = people.some(
    (a) =>
      base.known('income_regularity', a.key) === 'irregular' ||
      base.known('season_low', a.key) === 'yes' ||
      base.known('income_change', a.key) === 'down' ||
      ['temporary', 'self'].includes(base.known('employment', a.key) as string),
  );
  const reasons = [
    ...(unstable ? [t('plan.liquidity.los_ingresos_no_son_estables')] : []),
    ...(ctx.questionnaire.facts.dependants.length
      ? [t('plan.liquidity.hay_personas_que_dependen_de')]
      : []),
  ];
  const { cash, committed } = scope;
  const after = cash && {
    min: Math.max(0, cash.min - (upcoming?.max ?? 0)),
    max: Math.max(0, cash.max - (upcoming?.min ?? 0)),
  };
  return {
    months: reasons.length ? 6 : 3,
    reasons,
    coverage:
      after && committed && committed.min > 0
        ? {
            min: Math.floor((after.min * 100) / committed.max),
            max: Math.floor((after.max * 100) / committed.min),
          }
        : null,
  };
}
