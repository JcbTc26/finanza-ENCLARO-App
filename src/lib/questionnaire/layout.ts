import { groupHelp, groupTitles } from './catalog';
import type { AssessmentMode } from '../assessment';
import type { Context, GroupId, Question } from './types';

/*
 * Which questions share a screen. Presentation only: it changes no question,
 * condition, answer or figure. Neighbours with the same group, person and stage
 * are shown together.
 */
const layout: [GroupId, string[]][] = [
  ['home', ['adults', 'living', 'dependants']],
  ['family', ['dependant_duties', 'organisation', 'shared_duties']],
  ['work', ['employment', 'income_has']],
  ['pay', ['income_regularity', 'income_net']],
  ['incomeDetail', ['income_sources', 'income_year']],
  ['incomeChange', ['income_change_when', 'income_expected']],
  ['outlook', ['income_stability', 'income_change']],
  ['annual', ['exp_annual']],
  ['personal', ['exp_personal', 'exp_personal_essential']],
  // Late payments stay apart: a shared debt puts its split in between.
  ['debt', ['debt_payer']],
  ['debtTerms', ['debt_rate', 'card_payment']],
  ['debtOwner', ['debt_owner', 'debt_liable']],
  [
    'share',
    [
      'debt_part_basis',
      'debt_part_pct',
      'debt_part_amount',
      'debt_pays',
      'asset_part_basis',
      'asset_part_pct',
      'asset_part_amount',
    ],
  ],
  [
    'others',
    [
      'other_liabilities',
      'other_liabilities_own',
      'other_overdue',
      'other_overdue_amount',
      'credit_essentials',
    ],
  ],
  ['credit', ['credit_amount', 'credit_cause']],
  ['cash', ['cash', 'cash_own', 'cash_joint']],
  ['saving', ['saving_monthly', 'saving_own']],
  ['restricted', ['restricted', 'restricted_amount', 'restricted_own']],
  ['cushion', ['reserve', 'unexpected_cover']],
  ['asset', ['asset_value', 'asset_owner']],
  // Choice questions are tall: two to a screen.
  ['habits', ['impulse', 'unneeded']],
  ['habits2', ['overspend', 'avoidance']],
  ['habits3', ['hidden', 'budget']],
  ['resilience', ['loss_months', 'drop30']],
  ['support', ['support', 'surprises']],
  ['backup', ['one_payer', 'earner_backup']],
  // Tenure goes alone: it decides which of the other two apply.
  ['housingCost', ['home_annual', 'home_alternative']],
  ['vehicle', ['vehicle_need', 'vehicle_loan']],
  ['vehicleCost', ['vehicle_running', 'vehicle_fixed']],
  ['small', ['small_count', 'small_each', 'small_value']],
  ['subscriptions', ['subs_issues', 'subs_waste', 'subs_cancel']],
  ['season', ['season_low', 'season_income']],
  [
    'spendOut',
    ['out_amount', 'out_times', 'delivery_amount', 'delivery_times'],
  ],
  ['spendBuy', ['shopping_amount', 'tech_amount', 'holiday_amount']],
  ['spendKeep', ['spend_committed', 'spend_valued']],
];
const byId = new Map(
  layout.flatMap(([group, ids]) => ids.map((id) => [id, group] as const)),
);

export function groupOf(
  question: Question,
  mode: AssessmentMode,
): GroupId | undefined {
  // In a household it only applies to a single adult, so it must not sit next
  // to the question that decides that: it would vanish while being read.
  if (question.id === 'living' && mode !== 'personal') return undefined;
  if (question.id.startsWith('asset_count_')) return 'assetCounts';
  return byId.get(question.id) ?? question.group;
}

type Title = (c: Context) => string;
const home = (c: Context) => c.mode !== 'personal';
const about = (self: string, other: string) => (c: Context) =>
  c.instance.self ? self : other.replace('{x}', c.instance.label);
const item = (c: Context) => c.instance.label.toLowerCase();

const titles: Record<GroupId, Title> = {
  ...(groupTitles as Record<GroupId, Title>),
  debt: (c) => `Sobre esta deuda: ${item(c)}`,
  home: () => 'Convivencia',
  family: () => 'Organización del dinero en casa',
  work: about('Tu trabajo y tus ingresos', 'Trabajo e ingresos de {x}'),
  incomeDetail: about(
    'Más información sobre tus ingresos',
    'Más información sobre los ingresos de {x}',
  ),
  pay: about('Tus ingresos netos', 'Ingresos netos de {x}'),
  incomeChange: about(
    'El cambio que esperas',
    'El cambio en los ingresos de {x}',
  ),
  annual: () => 'Gastos no mensuales',
  outlook: about(
    'Estabilidad de tus ingresos',
    'Los ingresos de {x}, más adelante',
  ),
  personal: about('Tus gastos personales', 'Gastos personales de {x}'),
  debtTerms: (c) => `Condiciones de: ${item(c)}`,
  debtOwner: (c) => `De quién es: ${item(c)}`,
  share: (c) => {
    const [thing = '', who = ''] = c.instance.label.split(' · ');
    return c.instance.self
      ? `Tu parte de: ${thing.toLowerCase()}`
      : `La parte de ${who} en: ${thing.toLowerCase()}`;
  },
  others: () => 'Otras deudas y pagos',
  credit: () => 'Cuando hace falta crédito',
  cash: (c) => (home(c) ? 'Dinero disponible en casa' : 'Tu dinero'),
  saving: () => 'Capacidad de ahorro',
  restricted: () => 'Dinero que no se puede usar ya',
  cushion: () => 'Para imprevistos',
  assetCounts: () => '¿Cuántos hay de cada tipo?',
  asset: (c) => `Sobre: ${item(c)}`,
  habits: () => 'Hábitos de compra',
  habits2: () => 'Gastos y cuentas',
  habits3: () => 'Cómo te organizas',
  resilience: () => 'Ante una bajada de ingresos',
  support: () => 'Imprevistos y apoyos',
  backup: () => 'Si falta un ingreso',
  housingCost: () => 'Tu vivienda',
  vehicle: () => 'El vehículo',
  vehicleCost: () => 'Lo que cuesta el vehículo',
  small: () => 'Compras pequeñas',
  subscriptions: () => 'Suscripciones',
  spendOut: () => 'Salidas y comida a domicilio',
  spendBuy: () => 'Compras y vacaciones',
  spendKeep: () => 'Compromisos y preferencias',
  season: about(
    'Temporadas con menos ingresos',
    'Meses de menores ingresos de {x}',
  ),
};
export const titleOf = (group: GroupId, context: Context) =>
  titles[group](context);
export const helpOf = (group: GroupId, context: Context) =>
  groupHelp[group]?.(context);
