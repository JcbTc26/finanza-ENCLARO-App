/* QA-04: representative households. Invented figures. */
import type { AssessmentMode } from './assessment';
import { car, couple, loan, person, type Replies } from './plan/fixtures';

export const matrix: Record<string, [AssessmentMode, Replies]> = {
  lowIncomeSustainable: [
    'personal',
    person({
      income_net: '1000',
      exp_housing: '300',
      exp_utilities: '60',
      exp_food: '220',
      exp_leisure: '80',
      cash: '4000',
      saving_monthly: '150',
    }),
  ],
  highIncomeDeficit: [
    'personal',
    person({
      income_net: '5000',
      exp_housing: '2200',
      exp_food: '700',
      exp_leisure: '900',
      ...loan,
      debt_balance: '40000',
      debt_payment: '1400',
      cash: '2000',
      saving_monthly: '0',
    }),
  ],
  essentialsUncovered: [
    'personal',
    person({
      income_net: '1200',
      exp_housing: '900',
      exp_food: '400',
      exp_leisure: '100',
      cash: '200',
      saving_monthly: '0',
    }),
  ],
  heavyHousing: [
    'personal',
    person({
      exp_housing: '1100',
      exp_food: '300',
      cash: '500',
      saving_monthly: '0',
      home_tenure: 'rent',
      home_alternative: 'yes',
    }),
  ],
  necessaryVehicle: ['personal', person({ ...car, vehicle_need: 'work' })],
  optionalVehicle: ['personal', person(car)],
  overdue: [
    'personal',
    person({
      ...loan,
      debt_arrears: 'yes',
      other_overdue: 'yes',
      cash: '100',
      saving_monthly: '0',
    }),
  ],
  debtFree: ['personal', person()],
  assetRichCashPoor: [
    'personal',
    person({
      cash: '200',
      asset_types: ['home'],
      asset_value: '250000',
    }),
  ],
  irregular: [
    'personal',
    person({
      income_regularity: 'irregular',
      income_month1: '2400',
      income_month2: '900',
      income_month3: '1800',
      season_low: 'yes',
      season_income: '700',
    }),
  ],
  dependantsOneIncome: [
    'household',
    couple({
      dependants: '2',
      'income_has:a2': 'no',
      'income_net:a1': '2400',
      exp_care: '200',
      exp_essential: ['housing', 'utilities', 'food', 'care'],
    }),
  ],
  stable: [
    'personal',
    person({ income_net: '2500', cash: '12000', saving_monthly: '800' }),
  ],
  vulnerableMember: [
    'combined',
    couple({
      'income_net:a1': '500',
      'income_net:a2': '3000',
      cash_own: '200',
      exp_contribution: '450',
      saving_own: '0',
    }),
  ],
  externalCoBorrower: [
    'personal',
    person({
      ...loan,
      debt_balance: '10000',
      debt_payment: '300',
      debt_owner: 'shared',
      debt_liable: ['a1'],
      debt_payer: 'shared_outside',
      debt_share: '150',
      debt_part_basis: 'percent',
      debt_part_pct: '50',
      saving_monthly: '100',
    }),
  ],
  missingAndEstimated: [
    'personal',
    person({
      income_net: 'declined',
      exp_food: 'unknown',
      cash: 'declined',
      debt_types: 'declined',
    }),
  ],
  contradictory: ['personal', person({ saving_monthly: '2000' })],
  upcomingPayments: [
    'personal',
    person({ cash: '500', saving_monthly: '100', upcoming: '3000' }),
  ],
};
