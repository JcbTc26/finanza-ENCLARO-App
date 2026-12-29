import type { Range } from '../questionnaire/money';
import { NOT_GUARANTEED, type Simulation } from './simulate';
import type { Baseline } from './types';

/*
 * Debt arithmetic. Only the nominal annual rate (TIN) builds a schedule, as a
 * constant monthly payment with monthly interest of TIN/12. APR/TAE is never
 * used: it includes fees and compounding, and would look falsely precise.
 */
export interface DebtTerms {
  id: string;
  label: string;
  /** Outstanding principal, cents. */
  balance: number;
  /** Nominal annual rate in basis points; absent when not known. */
  nominalRate?: number;
  /** Monthly payment, cents; derived from the term when absent. */
  payment?: number;
  remainingMonths?: number;
  /** Fee for repaying early, cents; absent when not known. */
  earlyFee?: number;
  mortgage?: boolean;
  arrears?: boolean;
}

export interface Payoff {
  months: number;
  interest: number;
}

const HORIZON = 600;
const valid = (v: number | undefined) =>
  v === undefined || (Number.isSafeInteger(v) && v >= 0);
const interestOf = (balance: number, rate: number) =>
  Math.round((balance * rate) / 120_000);

export function annuity(balance: number, rate: number, months: number): number {
  const r = rate / 120_000;
  return Math.ceil(
    r ? (balance * r) / (1 - (1 + r) ** -months) : balance / months,
  );
}

/** Null when the payment never clears the debt. */
export function payoff(
  balance: number,
  rate: number,
  payment: number,
): Payoff | null {
  let left = balance;
  let interest = 0;
  for (let month = 1; month <= HORIZON; month++) {
    const charged = interestOf(left, rate);
    interest += charged;
    left += charged - payment;
    if (left <= 0) return { months: month, interest };
    if (payment <= charged) return null;
  }
  return null;
}

/** Why a schedule cannot be built, or the payment to build it with. */
function schedule(debt: DebtTerms): { payment: number; plan: Payoff } | string {
  const { balance, nominalRate, remainingMonths } = debt;
  if (
    ![balance, nominalRate, debt.payment, remainingMonths, debt.earlyFee].every(
      valid,
    ) ||
    !balance
  ) {
    return `${debt.label}: hay un dato que no es válido.`;
  }
  if (nominalRate === undefined) {
    return `${debt.label}: falta el tipo de interés nominal. Con la TAE no se puede calcular.`;
  }
  const payment =
    debt.payment ??
    (remainingMonths ? annuity(balance, nominalRate, remainingMonths) : 0);
  if (!payment) return `${debt.label}: falta la cuota o el plazo restante.`;
  const plan = payoff(balance, nominalRate, payment);
  if (!plan) return `${debt.label}: con esta cuota la deuda no bajaría.`;
  if (remainingMonths && Math.abs(plan.months - remainingMonths) > 1) {
    return `${debt.label}: la cuota, el tipo y el plazo no cuadran entre sí.`;
  }
  return { payment, plan };
}

const assumptions = [
  NOT_GUARANTEED,
  'Cuota constante e interés mensual de una doceava parte del tipo nominal.',
  'Tipo sin cambios, sin compras ni disposiciones nuevas y sin seguros asociados.',
];

const none = (uses: string[], ...warnings: string[]) => ({
  kind: 'simulation' as const,
  status: 'not_calculable' as const,
  change: null,
  margin: null,
  warnings,
  assumptions: [],
  uses,
});

export interface ExtraSimulation extends Simulation {
  before: Payoff | null;
  after: Payoff | null;
  /** Interest not paid, minus the early fee when known. */
  saved: number | null;
  /** Hundredths of a month of cushion after a lump sum. */
  cushionAfter: Range | null;
}

export function payExtra(
  baseline: Baseline,
  debt: DebtTerms,
  extra: { monthly?: number; lump?: number },
): ExtraSimulation {
  const uses = [`debt:${debt.id}`];
  const { monthly = 0, lump = 0 } = extra;
  const fail = (reason: string) => ({
    ...none(uses, reason),
    before: null,
    after: null,
    saved: null,
    cushionAfter: null,
  });
  if (!valid(monthly) || !valid(lump) || (!monthly && !lump))
    return fail('Falta el importe extra.');
  if (debt.arrears)
    return fail(
      'Con pagos atrasados, antes hay que ponerse al día o acordarlo.',
    );
  const plan = schedule(debt);
  if (typeof plan === 'string') return fail(plan);
  const { cash, committed, margin, upcoming, referenceMonths } = baseline;
  if (monthly && (!margin || margin.min < monthly)) {
    return fail(
      'Ese extra no sale de lo que queda libre en un mes de menores ingresos.',
    );
  }
  if (lump && (!cash || lump > cash.min))
    return fail('Ese pago supera el dinero disponible.');

  const left = debt.balance - Math.min(lump, debt.balance);
  const after = left
    ? payoff(left, debt.nominalRate!, plan.payment + monthly)
    : { months: 0, interest: 0 };
  if (!after) return fail('No se puede calcular.');
  const rest = cash && Math.max(0, cash.min - lump - (upcoming?.max ?? 0));
  const cushionAfter =
    rest !== null && committed && committed.min > 0
      ? {
          min: Math.floor((rest * 100) / committed.max),
          max: Math.floor(
            (Math.max(0, cash!.max - lump - (upcoming?.min ?? 0)) * 100) /
              committed.min,
          ),
        }
      : null;
  const warnings = [
    ...(debt.earlyFee === undefined
      ? [
          'No se conoce la comisión por pagar antes: el ahorro puede ser menor o no existir.',
        ]
      : []),
    ...(debt.remainingMonths === undefined
      ? ['Sin el plazo restante no se puede comprobar la cuota.']
      : []),
    ...(!cushionAfter
      ? ['No se puede comprobar cómo queda el colchón.']
      : cushionAfter.min < referenceMonths * 100
        ? ['El colchón quedaría por debajo de la referencia de protección.']
        : []),
  ];
  const saved = plan.plan.interest - after.interest - (debt.earlyFee ?? 0);
  return {
    kind: 'simulation',
    status: 'ok',
    change: { min: -monthly, max: -monthly },
    margin: margin && { min: margin.min - monthly, max: margin.max - monthly },
    warnings:
      saved <= 0
        ? [...warnings, 'Con la comisión, adelantar no ahorra.']
        : warnings,
    assumptions,
    uses,
    before: plan.plan,
    after,
    saved,
    cushionAfter,
  };
}

export interface Offer {
  payment: number;
  months: number;
  /** Opening, brokerage and other costs of the new loan. */
  fees: number;
  /** Fees to cancel what is owed now. */
  cancellation: number;
}

export interface OfferSimulation extends Simulation {
  /** Total payable with the offer minus total payable today. */
  totalDifference: number | null;
  months: { now: number; offer: number } | null;
}

export function compareOffer(
  baseline: Baseline,
  debts: DebtTerms[],
  offer: Offer,
): OfferSimulation {
  const uses = debts.map((d) => `debt:${d.id}`);
  const fail = (reason: string) => ({
    ...none(uses, reason),
    totalDifference: null,
    months: null,
  });
  if (
    !debts.length ||
    !valid(offer.payment) ||
    !valid(offer.months) ||
    !valid(offer.fees) ||
    !valid(offer.cancellation) ||
    !offer.payment ||
    !offer.months
  ) {
    return fail('Falta un dato de la oferta.');
  }
  if (debts.some((d) => !d.payment || !d.remainingMonths)) {
    return fail(
      'Sin la cuota y el plazo que queda de cada deuda no se puede comparar el coste total.',
    );
  }
  const paying = debts.reduce((n, d) => n + d.payment!, 0);
  const today = debts.reduce((n, d) => n + d.payment! * d.remainingMonths!, 0);
  const totalDifference =
    offer.payment * offer.months + offer.fees + offer.cancellation - today;
  const change = { min: paying - offer.payment, max: paying - offer.payment };
  return {
    kind: 'simulation',
    status: 'ok',
    change,
    margin: baseline.margin && {
      min: baseline.margin.min + change.min,
      max: baseline.margin.max + change.max,
    },
    warnings:
      totalDifference > 0
        ? ['La oferta cuesta más en total, aunque la cuota pueda bajar.']
        : [],
    assumptions: [
      NOT_GUARANTEED,
      'El total actual se estima como cuota por meses restantes.',
    ],
    uses,
    totalDifference,
    months: {
      now: Math.max(...debts.map((d) => d.remainingMonths!)),
      offer: offer.months,
    },
  };
}

export interface MethodResult {
  /** Debt ids in the order they receive the extra. */
  order: string[];
  months: number | null;
  interest: number | null;
  firstClosedMonth: number | null;
}

export interface MethodsSimulation {
  kind: 'simulation';
  status: 'ok' | 'not_calculable';
  /** Null when a nominal rate is missing: it cannot be ordered. */
  avalanche: MethodResult | null;
  snowball: MethodResult | null;
  /** Snowball interest minus avalanche interest. */
  interestDifference: number | null;
  /** Mortgages are left out. */
  excluded: string[];
  warnings: string[];
  assumptions: string[];
}

/** All keep their payment; the extra, plus what finished debts free, goes to one. */
function run(debts: (DebtTerms & { payment: number })[], extra: number) {
  const left = debts.map((d) => d.balance);
  const budget = debts.reduce((n, d) => n + d.payment, 0) + extra;
  let interest = 0;
  let firstClosedMonth: number | null = null;
  for (let month = 1; month <= HORIZON; month++) {
    let spare = budget;
    debts.forEach((d, i) => {
      if (!left[i]) return;
      const charged = interestOf(left[i]!, d.nominalRate!);
      interest += charged;
      left[i] = left[i]! + charged;
      const paid = Math.min(d.payment, left[i]!);
      left[i] = left[i]! - paid;
      spare -= paid;
    });
    for (let i = 0; i < debts.length && spare > 0; i++) {
      const paid = Math.min(spare, left[i]!);
      left[i] = left[i]! - paid;
      spare -= paid;
    }
    if (firstClosedMonth === null && left.includes(0)) firstClosedMonth = month;
    if (left.every((v) => v === 0))
      return { months: month, interest, firstClosedMonth };
  }
  return { months: null, interest: null, firstClosedMonth };
}

export function compareMethods(
  baseline: Baseline,
  debts: DebtTerms[],
  extra: number,
): MethodsSimulation {
  const eligible = debts.filter((d) => !d.mortgage);
  const excluded = debts.filter((d) => d.mortgage).map((d) => d.id);
  const fail = (...warnings: string[]): MethodsSimulation => ({
    kind: 'simulation',
    status: 'not_calculable',
    avalanche: null,
    snowball: null,
    interestDifference: null,
    excluded,
    warnings,
    assumptions: [],
  });
  if (eligible.length < 2)
    return fail('Hacen falta al menos dos deudas sin contar la hipoteca.');
  if (!valid(extra) || !extra) return fail('Falta el importe extra.');
  if (eligible.some((d) => d.arrears))
    return fail(
      'Con pagos atrasados, antes hay que ponerse al día o acordarlo.',
    );
  if (!baseline.margin || baseline.margin.min < extra) {
    return fail(
      'Ese extra no sale de lo que queda libre en un mes de menores ingresos.',
    );
  }
  if (eligible.some((d) => !d.payment || !d.balance))
    return fail('Falta el saldo o la cuota de alguna deuda.');
  const list = eligible as (DebtTerms & { payment: number })[];
  const snowballOrder = [...list].sort(
    (a, b) => a.balance - b.balance || a.id.localeCompare(b.id),
  );
  const fees = list.some((d) => d.earlyFee === undefined || d.earlyFee > 0)
    ? [
        'Las comisiones por pagar antes no están incluidas y pueden cambiar la comparación.',
      ]
    : [];
  const unrated = list.filter((d) => d.nominalRate === undefined);
  if (unrated.length) {
    return {
      ...fail(
        `Falta el tipo nominal de: ${unrated.map((d) => d.label).join(', ')}. Solo se puede mostrar el orden por saldo, sin importes.`,
      ),
      snowball: {
        order: snowballOrder.map((d) => d.id),
        months: null,
        interest: null,
        firstClosedMonth: null,
      },
    };
  }
  for (const debt of list) {
    const plan = schedule(debt);
    if (typeof plan === 'string') return fail(plan);
  }
  const of = (order: typeof list): MethodResult => ({
    order: order.map((d) => d.id),
    ...run(order, extra),
  });
  const avalanche = of(
    [...list].sort(
      (a, b) => b.nominalRate! - a.nominalRate! || a.balance - b.balance,
    ),
  );
  const snowball = of(snowballOrder);
  return {
    kind: 'simulation',
    status: 'ok',
    avalanche,
    snowball,
    interestDifference:
      avalanche.interest === null || snowball.interest === null
        ? null
        : snowball.interest - avalanche.interest,
    excluded,
    warnings: fees,
    assumptions: [
      ...assumptions,
      'La cuota que se libera al cerrar una deuda se suma al extra.',
    ],
  };
}
