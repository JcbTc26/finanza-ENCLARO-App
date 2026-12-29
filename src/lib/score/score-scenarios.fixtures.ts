/* P06.2A: extra cases for the experimental score. Invented figures. */
import type { AssessmentMode } from '../assessment';
import { couple, loan, person, type Replies } from '../plan/fixtures';
import type { ScoreInputs } from './score';

export const eur = (n: number) => ({ min: n * 100, max: n * 100 });

/** Monthly euros: income, outgoings, instalments, committed; cash held. */
export const inputs = (
  income: number,
  outgoings: number,
  instalments: number,
  committed: number,
  cash: number,
  more: Partial<ScoreInputs> = {},
): ScoreInputs => ({
  perspective: 'individual',
  income: eur(income),
  outgoings: eur(outgoings),
  instalments: eur(instalments),
  committed: eur(committed),
  cash: eur(cash),
  lowestIncome: null,
  upcoming: null,
  arrears: false,
  distress: false,
  doubts: [],
  blocked: [],
  ...more,
});

export const figures: Record<string, ScoreInputs> = {
  noMargin: inputs(2000, 2000, 0, 1200, 7200),
  oneMonth: inputs(2000, 1600, 0, 1200, 1200),
  threeMonths: inputs(2000, 1600, 0, 1200, 3600),
  intermediate: inputs(2200, 1980, 300, 1400, 2100),
  lowIncomeSustainable: inputs(900, 810, 0, 650, 2600),
  highIncomeDeficit: inputs(8000, 8400, 1200, 5000, 20000),
  cashFlowNoLiquidity: inputs(4000, 2400, 0, 1800, 0),
  irregularLowMonth: inputs(2100, 1600, 0, 1200, 6000, {
    lowestIncome: eur(900),
  }),
  upcomingCovered: inputs(2000, 1600, 0, 1200, 9000, { upcoming: eur(1500) }),
  upcomingEatsCushion: inputs(2000, 1600, 0, 1200, 3000, {
    upcoming: eur(2500),
  }),
  upcomingUncovered: inputs(2000, 1800, 0, 1200, 500, { upcoming: eur(3000) }),
};

/* A 1.500 € income, 1.200 € of spending, and what is owed. */
const card = (payment: string): Replies => ({
  debt_types: ['credit_card'],
  debt_balance: '500',
  debt_payment: '500',
  card_payment: payment,
  saving_monthly: '0',
});

export const households: Record<string, [AssessmentMode, Replies]> = {
  cardPaidInFull: ['personal', person(card('full'))],
  cardRevolving: ['personal', person(card('minimum'))],
  instalmentLoan: ['personal', person({ ...loan, saving_monthly: '100' })],
  affordableDiscretionary: [
    'personal',
    person({
      income_net: '3000',
      exp_leisure: '900',
      cash: '9000',
      saving_monthly: '500',
    }),
  ],
  stableHomeVulnerableMember: [
    'household',
    couple({ 'income_net:a1': '0', 'income_net:a2': '3800' }),
  ],
  stableHomeEvenIncomes: [
    'household',
    couple({ 'income_net:a1': '1900', 'income_net:a2': '1900' }),
  ],
};
