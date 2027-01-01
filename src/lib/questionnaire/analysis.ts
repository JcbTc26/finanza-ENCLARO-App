import { t } from '../i18n';
import type { Perspective } from '../assessment';
import { debtTypes } from './catalog';
import {
  amount,
  expenses,
  income,
  isShared,
  lumpyExpenses,
  payments,
  shares,
  sharedExpenses,
  type Facts,
} from './totals';

export {
  debtBalance,
  expenses,
  income,
  payments,
  type Facts,
  type Total,
} from './totals';

/*
 * Data-quality checks only: no score, risk level or advice. A check fires only
 * when the contradiction is certain for every value in the known ranges, so no
 * tolerance threshold is needed.
 */
export interface Contradiction {
  id: string;
  /** An error cannot be explained away: the figures must change. */
  severity: 'error' | 'possible';
  perspective: Perspective | 'data';
  message: string;
  /** Step to jump to when the user wants to correct the figures. */
  fix: string;
  /** Changes when the compared figures change, so old replies expire. */
  signature: string;
}

const complete = (total: { missing: string[] }) => total.missing.length === 0;
const sign = (...values: number[]) => values.join('/');

export function findContradictions(facts: Facts): Contradiction[] {
  const found: Contradiction[] = [];
  const add = (
    severity: Contradiction['severity'],
    id: string,
    perspective: Contradiction['perspective'],
    message: string,
    fix: string,
    values: number[],
  ) =>
    found.push({
      id,
      severity,
      perspective,
      message,
      fix,
      signature: sign(...values),
    });
  const flag = (
    id: string,
    perspective: Contradiction['perspective'],
    message: string,
    fix: string,
    ...values: number[]
  ) => add('possible', id, perspective, message, fix, values);

  const perspectives: Perspective[] =
    facts.mode === 'personal'
      ? ['individual']
      : facts.mode === 'household'
        ? ['household']
        : ['individual', 'household'];
  const split = facts.mode !== 'personal' && facts.adults.length > 1;

  for (const perspective of perspectives) {
    const whose =
      facts.mode === 'combined'
        ? perspective === 'individual'
          ? t('questionnaire.analysis.tus_cifras')
          : t('questionnaire.analysis.el_hogar')
        : '';
    const earn = income(facts, perspective);
    const spend = expenses(facts, perspective);
    const pay = payments(facts, perspective);
    const out = spend.min + pay.min;
    if (complete(earn) && out > earn.max) {
      flag(
        `deficit_${perspective}`,
        perspective,
        t('questionnaire.analysis.los_gastos_y_cuotas_superan', whose),
        'exp_housing',
        earn.max,
        out,
      );
    }
    // Own savings of a split household are checked against their own total.
    const savingId =
      perspective === 'individual' && split ? 'saving_own' : 'saving_monthly';
    const saving = amount(facts, savingId);
    // Saving is asked for a normal month, which does not carry the yearly or
    // quarterly payments: they are left out before comparing.
    const usual = out - lumpyExpenses(facts, perspective).min;
    if (
      saving &&
      complete(earn) &&
      saving.min > Math.max(0, earn.max - usual)
    ) {
      flag(
        `saving_${perspective}`,
        perspective,
        t('questionnaire.analysis.el_ahorro_mensual_supera_el', whose),
        savingId,
        saving.min,
        earn.max - usual,
      );
    }
  }

  for (const debt of facts.debts) {
    const balance = amount(facts, 'debt_balance', debt.key);
    const payment = amount(facts, 'debt_payment', debt.key);
    if (!balance || !payment) continue;
    const name = debt.label.toLowerCase();
    if (
      balance.min > 0 &&
      payment.max === 0 &&
      facts.known('debt_arrears', debt.key) === 'no'
    ) {
      flag(
        `nopayment_${debt.key}`,
        'data',
        t('questionnaire.analysis.queda_saldo_en_pero_no', name),
        `debt_payment:${debt.key}`,
        balance.min,
      );
    }
    if (payment.min > balance.max) {
      flag(
        `overpayment_${debt.key}`,
        'data',
        t('questionnaire.analysis.la_cuota_de_es_mayor', name),
        `debt_balance:${debt.key}`,
        payment.min,
        balance.max,
      );
    }
  }

  const credit = facts.known('credit_essentials');
  const types = facts.known('debt_types');
  if (
    (credit === 'often' || credit === 'monthly') &&
    Array.isArray(types) &&
    !debtTypes.some((t) => (types as string[]).includes(t.id))
  ) {
    flag(
      'credit_without_debt',
      'data',
      t('questionnaire.analysis.indicas_que_usas_credito_para'),
      'debt_types',
      1,
    );
  }

  const food = amount(facts, 'exp_food');
  if (food && food.max === 0 && !split) {
    flag(
      'food_zero',
      'data',
      t('questionnaire.analysis.el_gasto_en_alimentacion_es'),
      'exp_food',
      0,
    );
  }

  const contribution = amount(facts, 'exp_contribution');
  if (contribution) {
    const shared = sharedExpenses(facts).monthly();
    if (complete(shared) && contribution.min > shared.max) {
      flag(
        'contribution_shared',
        'data',
        t('questionnaire.analysis.tu_aportacion_es_mayor_que'),
        'exp_contribution',
        contribution.min,
        shared.max,
      );
    }
    const own = income(facts, 'individual');
    if (complete(own) && contribution.min > own.max) {
      flag(
        'contribution_income',
        'data',
        t('questionnaire.analysis.tu_aportacion_a_los_gastos'),
        'exp_contribution',
        contribution.min,
        own.max,
      );
    }
  }

  const exceeds = (
    part: string,
    whole: string,
    id: string,
    message: string,
  ) => {
    const a = amount(facts, part);
    const b = amount(facts, whole);
    if (a && b && a.min > b.max) flag(id, 'data', message, part, a.min, b.max);
  };
  exceeds(
    'restricted_own',
    'restricted_amount',
    'restricted_own',
    t('questionnaire.analysis.tu_dinero_no_disponible_supera'),
  );
  exceeds(
    'restricted_own',
    'cash_own',
    'restricted_cash_own',
    t('questionnaire.analysis.tu_dinero_no_disponible_supera_2'),
  );
  exceeds(
    'other_overdue_amount',
    'other_liabilities',
    'overdue_total',
    t('questionnaire.analysis.lo_vencido_supera_lo_que'),
  );
  exceeds(
    'other_liabilities_own',
    'other_liabilities',
    'liabilities_own',
    t('questionnaire.analysis.lo_que_debes_tu_supera'),
  );
  exceeds(
    'cash_own',
    'cash',
    'cash_own',
    t('questionnaire.analysis.tu_parte_del_dinero_supera'),
  );
  exceeds(
    'saving_own',
    'saving_monthly',
    'saving_own',
    t('questionnaire.analysis.tu_ahorro_supera_el_ahorro'),
  );
  exceeds(
    'reserve',
    'cash',
    'reserve',
    t('questionnaire.analysis.la_reserva_para_emergencias_supera'),
  );
  exceeds(
    'restricted_amount',
    'cash',
    'restricted',
    t('questionnaire.analysis.el_dinero_no_disponible_supera'),
  );
  exceeds(
    'unexpected_cover',
    'cash',
    'cushion',
    t('questionnaire.analysis.el_imprevisto_que_podrias_pagar'),
  );

  for (const [kind, list] of [
    ['asset', facts.assets],
    ['debt', facts.debts],
  ] as const) {
    for (const item of list) {
      if (!isShared(facts.known(`${kind}_owner`, item.key))) continue;
      const split = shares(facts, kind, item);
      if (split?.error) {
        add(
          'error',
          `shares_${item.key}`,
          'data',
          t(
            'questionnaire.analysis.las_partes_de_suman_mas',
            item.label.toLowerCase(),
          ),
          `${kind}_owner:${item.key}`,
          [
            split.unattributed.max,
            ...Object.values(split.members).map((m) => m?.max ?? 0),
          ],
        );
      }
    }
  }

  for (const debt of facts.debts) {
    const payment = amount(facts, 'debt_payment', debt.key);
    const parts = [
      amount(facts, 'debt_share', debt.key),
      ...facts.adults.map((a) =>
        amount(facts, 'debt_pays', `${debt.key}.${a.key}`),
      ),
    ];
    const paid = parts.reduce((n, p) => n + (p?.min ?? 0), 0);
    if (payment && paid > payment.max) {
      add(
        'error',
        `payers_${debt.key}`,
        'data',
        t(
          'questionnaire.analysis.lo_que_paga_cada_persona',
          debt.label.toLowerCase(),
        ),
        `debt_payment:${debt.key}`,
        [paid, payment.max],
      );
    }
  }

  for (const adult of facts.adults) {
    const all = amount(facts, 'exp_personal', adult.key);
    const part = amount(facts, 'exp_personal_essential', adult.key);
    if (all && part && part.min > all.max) {
      add(
        'error',
        `essential_${adult.key}`,
        'data',
        adult.self
          ? t('questionnaire.analysis.los_gastos_esenciales_superan_tus')
          : t(
              'questionnaire.analysis.los_gastos_esenciales_superan_los',
              adult.label,
            ),
        `exp_personal_essential:${adult.key}`,
        [part.min, all.max],
      );
    }
  }

  const own = amount(facts, 'cash_own');
  const joint = amount(facts, 'cash_joint');
  const cashTotal = amount(facts, 'cash');
  if (
    split &&
    own &&
    joint &&
    cashTotal &&
    own.min + joint.min > cashTotal.max
  ) {
    add(
      'error',
      'cash_split',
      'data',
      t('questionnaire.analysis.tu_dinero_y_el_de'),
      'cash',
      [own.min, joint.min, cashTotal.max],
    );
  }

  // Identical entries may be one thing registered twice.
  for (const [kind, list, fields] of [
    ['asset', facts.assets, ['asset_value']],
    ['debt', facts.debts, ['debt_balance', 'debt_payment']],
  ] as const) {
    const seen = new Map<string, string>();
    for (const item of list) {
      const values = fields.map((f) => amount(facts, f, item.key));
      if (values.some((v) => !v || v.max === 0)) continue;
      const signature = `${item.type}/${values.map((v) => `${v!.min}-${v!.max}`).join('/')}`;
      const first = seen.get(signature);
      if (first) {
        flag(
          `duplicate_${item.key}`,
          'data',
          t(
            'questionnaire.analysis.y_tienen_las_mismas_cifras',
            first,
            item.label,
            kind === 'debt'
              ? t('questionnaire.analysis.la_misma_deuda')
              : t('questionnaire.analysis.el_mismo_bien'),
          ),
          `${kind === 'debt' ? 'debt_balance' : 'asset_value'}:${item.key}`,
          ...values.map((v) => v!.min),
        );
      } else seen.set(signature, item.label);
    }
  }

  // The answer's own lower bound ("three to six months" needs at least three).
  const bound: Record<string, number> = { '1to3': 1, '3to6': 3, over6: 6 };
  const months = bound[String(facts.known('loss_months'))];
  const cash = amount(facts, 'cash');
  if (months && cash) {
    const scope = facts.mode === 'personal' ? 'individual' : 'household';
    const need =
      months * (expenses(facts, scope).min + payments(facts, scope).min);
    const assets = facts.known('asset_types');
    // Investments could also be sold, so only flag when there are none.
    const sellable =
      !Array.isArray(assets) ||
      (assets as string[]).some((a) =>
        ['funds', 'crypto', 'term_deposit'].includes(a),
      );
    if (!sellable && need > cash.max) {
      flag(
        'months_cover',
        'data',
        t('questionnaire.analysis.el_dinero_disponible_no_alcanza'),
        'loss_months',
        need,
        cash.max,
      );
    }
  }
  return found;
}
