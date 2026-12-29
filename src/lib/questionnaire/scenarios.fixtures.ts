/*
 * Representative households for tests and for measuring the questionnaire.
 * Invented figures. Keys are `question` or `question:instance`.
 */
import type { Answer, AssessmentMode } from '../assessment';
import type { Period } from './money';
import type { RawValue, Step } from './types';

export type Reply = string | string[] | 'unknown' | 'declined';
export interface Scenario {
  name: string;
  mode: AssessmentMode;
  replies: Record<string, Reply>;
}

const choices: Record<string, string> = {
  employment: 'permanent',
  income_regularity: 'regular',
  income_stability: 'stable',
  income_change: 'same',
  organisation: 'mixed',
  credit_essentials: 'never',
  card_payment: 'full',
  impulse: 'never',
  unneeded: 'never',
  overspend: 'never',
  avoidance: 'never',
  hidden: 'never',
  budget: 'yes',
  credit_compare: 'always',
  loss_months: '3to6',
  drop30: 'fine',
  surprises: 'none',
};

/** Unlisted optional questions stay blank, as a person would leave them. */
export function replyTo(
  scenario: Scenario,
  step: Step,
): Answer<RawValue> | undefined {
  const { question } = step;
  const { id, type } = question;
  let reply: Reply | undefined =
    scenario.replies[step.id] ?? scenario.replies[id];
  if (reply === undefined) {
    if (id.startsWith('clarify_')) {
      return { status: 'known', value: ['unsure', ''] };
    }
    if (!question.required) return undefined;
    if (type === 'money') reply = '0';
    else if (type === 'count') reply = String(question.min ?? 0);
    else if (type === 'yesno') reply = id === 'income_has' ? 'yes' : 'no';
    else if (type === 'multi') {
      const option =
        step.options.find((o) => o.exclusive && o.id === 'none') ??
        step.options[0]!;
      reply = [option.id];
    } else reply = choices[id] ?? step.options[0]!.id;
  }
  if (reply === 'unknown' || reply === 'declined') {
    const status = question.allow?.includes(reply) ? reply : 'declined';
    return { status };
  }
  if (type === 'money') {
    const period: Period | undefined = question.periods?.[0];
    return {
      status: 'known',
      value: { min: reply as string, ...(period && { period }) },
    };
  }
  return { status: 'known', value: reply };
}

const spending = {
  exp_housing: '600',
  exp_utilities: '120',
  exp_food: '300',
  exp_transport: '80',
  exp_leisure: '100',
  exp_annual: '900',
  exp_essential: ['housing', 'utilities', 'food'],
};

export const scenarios: Scenario[] = [
  {
    name: 'Personal sencillo',
    mode: 'personal',
    replies: {
      ...spending,
      living: 'alone',
      income_sources: ['salary'],
      income_net: '1800',
      debt_types: ['none'],
      cash: '6000',
      saving_monthly: '300',
    },
  },
  {
    name: 'Personal con deudas e ingreso irregular',
    mode: 'personal',
    replies: {
      ...spending,
      living: 'alone',
      employment: 'self',
      income_regularity: 'irregular',
      income_month1: '1500',
      income_month2: '2100',
      income_month3: '1900',
      income_sources: ['business'],
      debt_types: ['personal_loan', 'credit_card'],
      'debt_balance:personal_loan-1': '5000',
      'debt_payment:personal_loan-1': '180',
      'debt_balance:credit_card-1': '400',
      'debt_payment:credit_card-1': '400',
      debt_payer: 'a1',
      debt_owner: 'a1',
      cash: '2500',
      saving_monthly: '100',
      asset_types: ['vehicle'],
      asset_value: '7000',
    },
  },
  {
    name: 'Hogar con gastos y deudas compartidos',
    mode: 'household',
    replies: {
      ...spending,
      adults: '2',
      dependants: '1',
      income_sources: ['salary'],
      'income_net:a1': '1900',
      'income_net:a2': '1500',
      'exp_personal:a1': '200',
      'exp_personal:a2': '180',
      debt_types: ['mortgage'],
      debt_balance: '90000',
      debt_payment: '550',
      debt_owner: 'shared',
      debt_payer: 'shared_home',
      debt_pays: '275',
      debt_part_basis: 'percent',
      debt_part_pct: '50',
      cash: '8000',
      saving_monthly: '400',
      asset_types: ['home'],
      asset_value: '180000',
      asset_owner: 'shared',
      asset_part_basis: 'percent',
      asset_part_pct: '50',
    },
  },
  {
    name: 'Combinado con bienes propios y comunes',
    mode: 'combined',
    replies: {
      ...spending,
      adults: '2',
      living: 'partner',
      income_sources: ['salary'],
      'income_net:a1': '2000',
      'income_net:a2': '1400',
      'exp_personal:a1': '300',
      'exp_personal:a2': '200',
      exp_contribution: '700',
      debt_types: ['mortgage', 'credit_card'],
      'debt_balance:mortgage-1': '100000',
      'debt_payment:mortgage-1': '500',
      'debt_owner:mortgage-1': 'shared',
      'debt_payer:mortgage-1': 'shared_home',
      'debt_share:mortgage-1': '300',
      'debt_pays:mortgage-1.a2': '200',
      'debt_balance:credit_card-1': '500',
      'debt_payment:credit_card-1': '50',
      'debt_owner:credit_card-1': 'a2',
      'debt_payer:credit_card-1': 'a2',
      debt_part_basis: 'percent',
      'debt_part_pct:mortgage-1.a1': '40',
      'debt_part_pct:mortgage-1.a2': '60',
      cash: '10000',
      cash_own: '3000',
      saving_monthly: '500',
      saving_own: '200',
      asset_types: ['home', 'vehicle', 'funds'],
      asset_value: '10000',
      'asset_value:home': '200000',
      asset_owner: 'a1',
      'asset_owner:home': 'shared',
      'asset_owner:funds': 'a2',
      asset_part_basis: 'percent',
      'asset_part_pct:home.a1': '40',
      'asset_part_pct:home.a2': '60',
    },
  },
  {
    name: 'Con información que falta',
    mode: 'personal',
    replies: {
      ...spending,
      living: 'declined',
      income_net: 'unknown',
      exp_utilities: 'unknown',
      exp_annual: 'declined',
      debt_types: 'unknown',
      cash: 'declined',
      saving_monthly: 'unknown',
      asset_types: 'declined',
    },
  },
  {
    name: 'Con varias vulnerabilidades',
    mode: 'personal',
    replies: {
      ...spending,
      living: 'family',
      dependants: '1',
      employment: 'temporary',
      income_net: '900',
      income_change: 'down',
      income_stability: 'unstable',
      income_sources: ['salary'],
      debt_types: ['personal_loan'],
      debt_balance: '3000',
      debt_payment: '150',
      debt_owner: 'a1',
      debt_payer: 'a1',
      debt_arrears: 'yes',
      credit_essentials: 'monthly',
      cash: '100',
      saving_monthly: '0',
      deficit_cover: ['credit'],
      drop30: 'debts',
    },
  },
];
