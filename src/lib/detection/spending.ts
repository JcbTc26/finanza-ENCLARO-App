import { mortgagePayments } from './triggers';
import { euros, short, type Base, type Scope } from './base';
import { spendingRefs } from './budget';
import type { Finding } from './types';
import type { Range } from '../questionnaire/money';

/*
 * P05.2A: what each expense is, and whether it can be afforded, read from the
 * whole situation. No amount or share of income decides anything by itself.
 */

export const spendingClasses = {
  essential: 'Esencial',
  committed: 'Comprometido por contrato',
  optimisable: 'Necesario, con posible margen',
  discretionary: 'Discrecional',
  excessive: 'Difícil de sostener hoy',
  underused: 'Sin uso o repetido',
  unknown: 'Depende del caso',
} as const;
export type SpendingClass = keyof typeof spendingClasses;

export const reducibilityLabels = {
  confirmed: 'Indicas que se puede reducir',
  potential: 'Quizá se pueda ajustar',
  declared_essential: 'Lo marcas como esencial: depende de tu caso',
  insufficient: 'Faltan datos para valorarlo',
  protected: 'No se propone recortarlo',
} as const;
export type Reducibility = keyof typeof reducibilityLabels;

export type Pressure = 'incompatible' | 'fragile' | 'none' | 'unknown';

export interface SpendingItem {
  /** Catalogue category, or a part of one. */
  id: string;
  label: string;
  class: SpendingClass;
  reducibility: Reducibility;
  /** A month, in cents. Null means "not known". */
  amount: Range | null;
  /** False when it is already inside another item: never added to it. */
  additive: boolean;
  why: string;
  alternatives: string[];
}

export interface SpendingAnalysis {
  pressure: Pressure;
  /** Facts behind the pressure, ready to read. */
  reasons: string[];
  items: SpendingItem[];
}

interface Category {
  label: string;
  class: SpendingClass;
  why: string;
  alternatives: string[];
}

const categories: Record<string, Category> = {
  housing: {
    label: 'Vivienda',
    class: 'essential',
    why: 'Es una necesidad y cambiarla tiene costes.',
    alternatives: ['Revisar qué parte del coste se puede cambiar sin mudarse.'],
  },
  utilities: {
    label: 'Suministros',
    class: 'optimisable',
    why: 'Son necesarios; a veces se puede pagar menos por lo mismo.',
    alternatives: [
      'Comparar tarifas de luz, agua, gas, internet y móvil.',
      'Juntar servicios repetidos cuando salga más barato.',
    ],
  },
  food: {
    label: 'Alimentación',
    class: 'optimisable',
    why: 'Es una necesidad: se puede comparar, no suprimir.',
    alternatives: [
      'Planificar la compra y comparar precios.',
      'Si hay comida a domicilio, pedirla menos a menudo.',
    ],
  },
  transport: {
    label: 'Transporte',
    class: 'optimisable',
    why: 'Suele ser necesario; a veces hay una forma más barata.',
    alternatives: ['Comparar abonos, horarios u otras formas de moverse.'],
  },
  health: {
    label: 'Salud',
    class: 'essential',
    why: 'La salud no se recorta para cuadrar las cuentas.',
    alternatives: [],
  },
  education: {
    label: 'Educación',
    class: 'essential',
    why: 'Suele responder a compromisos que no conviene interrumpir.',
    alternatives: [],
  },
  care: {
    label: 'Cuidados',
    class: 'essential',
    why: 'Hay personas que dependen de este gasto.',
    alternatives: [],
  },
  subscriptions: {
    label: 'Suscripciones',
    class: 'discretionary',
    why: 'Se repite cada mes aunque se use poco.',
    alternatives: [
      'Dejar las que no se usen.',
      'Juntar servicios que se solapen o bajar de plan.',
      'Alternarlas en lugar de tener varias a la vez.',
    ],
  },
  leisure: {
    label: 'Ocio',
    class: 'discretionary',
    why: 'Se puede ajustar sin renunciar a todo.',
    alternatives: [
      'Salir o pedir fuera menos veces.',
      'Fijar un tope al mes.',
      'Elegir planes más baratos o gratuitos.',
      'Aplazar viajes y compras no urgentes.',
    ],
  },
  other: {
    label: 'Otros gastos',
    class: 'unknown',
    why: 'No sabemos qué incluye: puede haber gastos necesarios.',
    alternatives: ['Separar lo necesario de lo que puede esperar.'],
  },
  annual: {
    label: 'Gastos anuales o imprevistos',
    class: 'unknown',
    why: 'Mezcla seguros e impuestos con vacaciones u otros gastos aplazables.',
    alternatives: ['Separar lo obligatorio de lo que puede esperar.'],
  },
};

/** Personal answers about one's own purchases stay out of the home. */
const limitedOut = (base: Base, scope: Scope) =>
  scope.perspective === 'household' &&
  base.questionnaire.facts.mode === 'combined';

const has = (found: Finding[], scope: Scope, ...rules: string[]) =>
  found.some(
    (f) =>
      f.perspective === scope.perspective &&
      rules.includes(f.rule) &&
      (f.status === 'problem' || f.status === 'warning'),
  );

function pressureOf(base: Base, scope: Scope, found: Finding[]) {
  const incompatible: string[] = [];
  const fragile: string[] = [];
  const { facts } = base.questionnaire;

  if (
    has(found, scope, 'budget.essentials_uncovered') ||
    has(found, scope, 'housing.compromises_essentials')
  ) {
    incompatible.push('Los ingresos no cubren los gastos esenciales.');
  } else if (short(scope)) {
    incompatible.push('Cada mes sale más dinero del que entra.');
  }
  if (has(found, scope, 'debt.arrears', 'debt.overdue_bills')) {
    incompatible.push('Hay pagos atrasados.');
  }
  const upcoming = scope === base.main ? base.amount('upcoming') : null;
  if (
    upcoming &&
    scope.cash &&
    scope.flow &&
    upcoming.min > scope.cash.max + 3 * Math.max(0, scope.flow.max)
  ) {
    incompatible.push('Los pagos de los próximos meses no están cubiertos.');
  }

  if (has(found, scope, 'budget.possible_deficit')) {
    fragile.push('Algunos meses podría faltar dinero.');
  }
  if (has(found, scope, 'liquidity.low_buffer', 'budget.no_saving')) {
    fragile.push('Queda poco margen para un imprevisto.');
  }
  if (
    facts.adults.some(
      (a) => facts.known('income_regularity', a.key) === 'irregular',
    )
  ) {
    fragile.push('Los ingresos cambian de un mes a otro.');
  }

  const pressure: Pressure = incompatible.length
    ? 'incompatible'
    : !scope.flow
      ? 'unknown'
      : fragile.length
        ? 'fragile'
        : 'none';
  return { pressure, reasons: [...incompatible, ...fragile] };
}

export function analyseSpending(
  base: Base,
  scope: Scope,
  found: Finding[],
): SpendingAnalysis {
  const { facts } = base.questionnaire;
  const { pressure, reasons } = pressureOf(base, scope, found);
  const chosen = base.known('exp_essential');
  const declared = (id: string) => Array.isArray(chosen) && chosen.includes(id);
  const tight = pressure === 'incompatible';
  const items: SpendingItem[] = [];
  const limited = limitedOut(base, scope);

  /** Discretionary money, judged against what can be afforded. */
  const optional = (
    id: string,
    label: string,
    amount: Range | null,
    why: string,
    alternatives: string[],
    additive = true,
  ): SpendingItem => ({
    id,
    label,
    class: tight && !declared(id) ? 'excessive' : 'discretionary',
    reducibility: !amount
      ? 'insufficient'
      : declared(id)
        ? 'declared_essential'
        : 'potential',
    amount,
    additive,
    why: !tight
      ? why
      : declared(id)
        ? 'Con la situación actual conviene mirar qué parte es de verdad imprescindible.'
        : 'Hoy compite con gastos esenciales o pagos comprometidos.',
    alternatives,
  });

  // Shared categories are declared once, where the common costs are.
  if (scope === base.main) {
    for (const [id, category] of Object.entries(categories)) {
      if (id === 'care' && !facts.dependants.length) continue;
      const amount = base.amount(`exp_${id}`);
      if (amount?.max === 0) continue;
      if (!amount && !base.asked(`exp_${id}`)) continue;
      if (category.class === 'discretionary') {
        items.push(
          optional(
            id,
            category.label,
            amount,
            category.why,
            category.alternatives,
          ),
        );
        continue;
      }
      const cheaper =
        id === 'housing' && base.known('home_alternative') === 'yes';
      const kind = cheaper ? 'optimisable' : category.class;
      items.push({
        id,
        label: category.label,
        class: kind,
        reducibility: !amount
          ? 'insufficient'
          : kind === 'essential'
            ? 'protected'
            : kind === 'unknown'
              ? 'insufficient'
              : declared(id)
                ? 'declared_essential'
                : 'potential',
        amount,
        additive: true,
        why: cheaper
          ? 'Indicas que hay una opción más barata realista.'
          : category.why,
        alternatives: category.alternatives,
      });
    }
  }

  // One's own spending, when there is a separate figure for it.
  if (scope.perspective === 'individual' && facts.adults.length > 1) {
    const all = base.amount('exp_personal', 'a1');
    const needed = base.amount('exp_personal_essential', 'a1');
    if (all && all.max > 0) {
      const rest = needed && {
        min: Math.max(0, all.min - needed.max),
        max: Math.max(0, all.max - needed.min),
      };
      if (!rest || rest.max > 0) {
        items.push(
          optional(
            'personal',
            'Gastos solo tuyos no esenciales',
            rest,
            'Lo que no has indicado como esencial.',
            ['Reducir la frecuencia o fijar un tope al mes.'],
          ),
        );
      }
    }
  }

  const mortgage = mortgagePayments(facts, scope.perspective);
  const instalments = scope.debt;
  if (instalments && instalments.max > 0) {
    items.push({
      id: 'instalments',
      label: mortgage.max ? 'Hipoteca y otras cuotas' : 'Cuotas de deudas',
      class: 'committed',
      reducibility: 'protected',
      amount: instalments,
      additive: true,
      why: 'Están comprometidas: dejar de pagarlas tiene consecuencias.',
      alternatives: [],
    });
  }

  // Parts of the figures above: shown, never added.
  if (!limited && scope === base.main) {
    const issues = base.known('subs_issues');
    const waste = base.amount('subs_waste');
    if (Array.isArray(issues) && !issues.includes('none')) {
      const cancel = base.known('subs_cancel');
      items.push({
        id: 'subscriptions_waste',
        label: 'Suscripciones sin uso o repetidas',
        class: cancel === 'later' ? 'committed' : 'underused',
        reducibility: !waste
          ? 'insufficient'
          : cancel === 'now'
            ? 'confirmed'
            : cancel === 'no'
              ? 'protected'
              : 'potential',
        amount: waste,
        additive: false,
        why:
          cancel === 'later'
            ? 'Hay permanencia: se podrá dejar más adelante.'
            : 'Se paga por algo que no se aprovecha.',
        alternatives: ['Dar de baja o cambiar de plan.'],
      });
    }
    const count = Number(base.known('small_count') ?? 0);
    const each = base.amount('small_each');
    if (count > 0) {
      const worth = base.known('small_value');
      const amount = each && {
        min: Math.round((each.min * count * 52) / 12),
        max: Math.round((each.max * count * 52) / 12),
      };
      items.push({
        id: 'small_spending',
        label: 'Compras pequeñas frecuentes',
        class: tight && worth !== 'yes' ? 'excessive' : 'discretionary',
        reducibility: !amount
          ? 'insufficient'
          : worth === 'no'
            ? 'confirmed'
            : worth === 'yes'
              ? 'protected'
              : 'potential',
        amount,
        additive: false,
        why:
          worth === 'yes'
            ? 'Indicas que te merecen la pena.'
            : 'Se repiten y suman más de lo que parece.',
        alternatives: ['Hacerlas menos a menudo o buscar una opción barata.'],
      });
    }
  }

  return { pressure, reasons, items };
}

/** Discretionary money that could be looked at, each euro counted once. */
export const adjustable = (items: SpendingItem[]) =>
  items.filter(
    (i) =>
      i.additive &&
      (i.class === 'discretionary' || i.class === 'excessive') &&
      i.reducibility === 'potential' &&
      i.amount !== null &&
      i.amount.max > 0,
  );

export const total = (items: SpendingItem[]): Range => ({
  min: items.reduce((n, i) => n + i.amount!.min, 0),
  max: items.reduce((n, i) => n + i.amount!.max, 0),
});

/**
 * Says so when discretionary spending does not fit the situation. With a
 * comfortable month nothing is raised, whatever the amount.
 */
export function spending(base: Base, found: Finding[]): void {
  for (const scope of base.scopes) {
    const { pressure, reasons, items } = analyseSpending(base, scope, found);
    if (pressure !== 'incompatible' && pressure !== 'fragile') continue;
    const list = items.filter(
      (i) =>
        i.additive &&
        (i.class === 'discretionary' || i.class === 'excessive') &&
        i.amount !== null &&
        i.amount.max > 0,
    );
    if (!list.length) continue;
    const sum = total(list);
    const annual = { min: sum.min * 12, max: sum.max * 12 };
    const tight = pressure === 'incompatible';
    const contested = list.some((i) => i.reducibility === 'declared_essential');
    base.emit({
      category: 'spending',
      perspective: scope.perspective,
      rule: 'spending.affordability',
      status: tight ? 'warning' : 'context',
      severity: 'moderate',
      figures: true,
      refs: [...spendingRefs],
      title: tight
        ? 'Hay gasto no imprescindible que hoy cuesta sostener'
        : 'Hay gasto no imprescindible a tener presente',
      what: `${list.map((i) => `${i.label}: ${euros(i.amount!)}`).join('; ')}. Suman ${euros(sum)} al mes (${euros(annual)} al año).`,
      why: tight
        ? `${reasons.join(' ')} Este gasto compite con lo necesario.`
        : `${reasons.join(' ')} Conviene saber qué se podría aplazar.`,
      evidence: list.map((i) => ({ label: i.label, value: euros(i.amount!) })),
      context: [
        ...(contested
          ? ['Parte la has marcado como esencial: depende de tu caso.']
          : []),
        ...(base.questionnaire.facts.dependants.length
          ? [
              `Personas dependientes: ${base.questionnaire.facts.dependants.length}.`,
            ]
          : []),
        'No es un juicio sobre el gasto: depende de cada situación.',
      ],
      changes: ['Gastos que sean necesarios aunque no lo parezcan.'],
      impact: { kind: 'cost', monthly: sum, annual },
    });
  }
}
