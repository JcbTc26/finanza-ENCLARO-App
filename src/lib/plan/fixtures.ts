/* Invented households for the P05.2 tests. */
import type { Answer, AssessmentMode } from '../assessment';
import { detect } from '../detection/detect';
import { diagnose } from '../diagnosis/diagnose';
import { calculate } from '../questionnaire/calculations';
import { buildQuestionnaire, validate } from '../questionnaire/engine';
import { replyTo, type Reply } from '../questionnaire/scenarios.fixtures';
import type { RawValue } from '../questionnaire/types';
import { planImprovement } from './plan';

export type Replies = Record<string, Reply>;

export function run(mode: AssessmentMode, replies: Replies, asOf = '2026-12') {
  const answers: Record<string, Answer<RawValue>> = {};
  const tried = new Set<string>();
  for (;;) {
    const step = buildQuestionnaire(mode, answers).steps.find(
      (s) => !tried.has(s.id),
    );
    if (!step) break;
    tried.add(step.id);
    const reply = replyTo({ name: '', mode, replies }, step);
    const problem = validate(step, reply);
    if (problem) throw new Error(`${step.id}: ${problem}`);
    if (reply) answers[step.id] = reply;
  }
  const questionnaire = buildQuestionnaire(mode, answers);
  const base = {
    questionnaire,
    calculation: calculate(questionnaire.facts),
    findings: detect(questionnaire),
  };
  const diagnosis = diagnose({ ...base, asOf });
  const input = { ...base, diagnosis };
  const plan = planImprovement(input);
  return { input, diagnosis, plan, view: plan.views[0]!, answers };
}

/** 1.500 € in, 1.200 € out, money put aside. */
export const person = (replies: Replies = {}): Replies => ({
  living: 'alone',
  income_sources: ['salary'],
  income_net: '1500',
  exp_housing: '400',
  exp_utilities: '100',
  exp_food: '500',
  exp_leisure: '200',
  exp_essential: ['housing', 'utilities', 'food'],
  debt_types: ['none'],
  cash: '6000',
  saving_monthly: '300',
  asset_types: ['none'],
  ...replies,
});

export const couple = (replies: Replies = {}): Replies => ({
  adults: '2',
  living: 'partner',
  income_sources: ['salary'],
  'income_net:a1': '2000',
  'income_net:a2': '1800',
  exp_housing: '700',
  exp_food: '300',
  'exp_personal:a1': '100',
  'exp_personal:a2': '100',
  'exp_personal_essential:a1': '50',
  'exp_personal_essential:a2': '50',
  exp_contribution: '600',
  exp_essential: ['housing', 'utilities', 'food'],
  debt_types: ['none'],
  cash: '12000',
  cash_own: '5000',
  saving_monthly: '300',
  saving_own: '100',
  asset_types: ['none'],
  ...replies,
});

export const loan: Replies = {
  debt_types: ['personal_loan'],
  debt_balance: '5000',
  debt_payment: '100',
};

export const car: Replies = {
  exp_utilities: '120',
  exp_leisure: '0',
  exp_transport: '300',
  exp_annual: '1200',
  debt_types: ['personal_loan'],
  debt_balance: '12000',
  debt_payment: '350',
  saving_monthly: '0',
  asset_types: ['vehicle'],
  asset_value: '9000',
  vehicle_need: 'optional',
  vehicle_loan: '350',
  vehicle_running: '200',
  vehicle_fixed: '1200',
};

export const scenarios: Record<string, [AssessmentMode, Replies]> = {
  uncovered: [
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
  arrears: [
    'personal',
    person({ ...loan, debt_arrears: 'yes', cash: '100', saving_monthly: '0' }),
  ],
  highIncome: [
    'personal',
    person({
      income_net: '5000',
      exp_housing: '2200',
      exp_food: '700',
      exp_leisure: '900',
      debt_types: ['personal_loan'],
      debt_balance: '40000',
      debt_payment: '1400',
      cash: '2000',
      saving_monthly: '0',
    }),
  ],
  housing: [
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
  optionalCar: ['personal', person(car)],
  necessaryCar: ['personal', person({ ...car, vehicle_need: 'work' })],
  lowIncomeSound: [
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
  smallSpending: [
    'personal',
    person({
      income_net: '1100',
      exp_housing: '900',
      exp_food: '400',
      exp_leisure: '100',
      cash: '300',
      saving_monthly: '0',
      small_count: '5',
      small_each: '3',
      small_value: 'no',
    }),
  ],
  irregularDependent: [
    'household',
    {
      adults: '2',
      living: 'partner',
      dependants: '1',
      income_sources: ['business'],
      employment: 'self',
      'income_has:a2': 'no',
      income_regularity: 'irregular',
      income_month1: '2600',
      income_month2: '1400',
      income_month3: '2000',
      exp_housing: '700',
      exp_food: '400',
      exp_essential: ['housing', 'food'],
      debt_types: ['none'],
      cash: '4500',
      saving_monthly: '100',
      asset_types: ['none'],
    },
  ],
  richNoCash: [
    'personal',
    person({
      cash: '200',
      asset_types: ['home'],
      asset_value: '250000',
      saving_monthly: '300',
    }),
  ],
  vulnerableMember: [
    'combined',
    couple({
      'income_net:a1': '500',
      'income_net:a2': '3000',
      cash_own: '200',
    }),
  ],
  stable: [
    'personal',
    person({ income_net: '2500', cash: '12000', saving_monthly: '800' }),
  ],
  unknown: [
    'personal',
    person({
      income_net: 'declined',
      exp_food: 'unknown',
      cash: 'declined',
      debt_types: 'declined',
    }),
  ],
};
