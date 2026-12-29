import { add, euros, money, percent, short, type Base } from './base';
import { debtRefs, incomeRefs, spendingRefs } from './budget';
import { screening } from './sources';
import { mortgagePayments } from './triggers';
import type { Range } from '../questionnaire/money';
import type { Impact } from './types';

const tenures: Record<string, string> = {
  rent: 'Vivienda de alquiler.',
  mortgage: 'Vivienda en propiedad con hipoteca.',
  owned: 'Vivienda en propiedad sin hipoteca.',
  free: 'Vivienda cedida o sin coste.',
};

const impact = (kind: Impact['kind'], monthly: Range): Impact => ({
  kind,
  monthly,
  annual: { min: monthly.min * 12, max: monthly.max * 12 },
});

export function housing(base: Base): void {
  const { facts } = base.questionnaire;
  const scope = base.main;
  const { perspective, income, committed, flow } = scope;
  const rent = base.amount('exp_housing');
  const utilities = base.amount('exp_utilities');
  const mortgage = mortgagePayments(facts, perspective);
  const loan = mortgage.missing.length
    ? null
    : { min: mortgage.min, max: mortgage.max };
  const tenure = base.known('home_tenure') as string | undefined;
  const yearly = base.amount('home_annual');
  const hasMortgage = facts.debts.some((d) => d.type === 'mortgage');

  const chosen = base.known('exp_essential');
  const essential = (id: string) =>
    Array.isArray(chosen) && chosen.includes(id);
  // The part of the housing cost that `committed` already contains.
  const inside =
    (loan?.min ?? 0) +
    (essential('housing') ? (rent?.min ?? 0) : 0) +
    (essential('utilities') ? (utilities?.min ?? 0) : 0);
  const known = [loan?.max ? loan : null, rent, utilities, yearly].filter(
    (r): r is Range => r !== null,
  );
  const whole = known.length ? add(...known) : null;

  const context = [
    ...(tenure ? [tenures[tenure]!] : []),
    ...(facts.dependants.length
      ? [`Personas dependientes: ${facts.dependants.length}.`]
      : []),
    ...(base.known('home_alternative') === 'no'
      ? ['Indicas que no hay una opción más barata realista.']
      : []),
    ...(base.known('home_alternative') === 'yes'
      ? ['Indicas que sí hay una opción más barata realista.']
      : []),
  ];
  const evidence = [
    ...(loan?.max ? [{ label: 'Hipoteca al mes', value: euros(loan) }] : []),
    ...(rent
      ? [{ label: 'Alquiler o comunidad al mes', value: euros(rent) }]
      : []),
    ...(utilities
      ? [{ label: 'Suministros al mes', value: euros(utilities) }]
      : []),
    ...(whole
      ? [{ label: 'Coste de vivienda conocido al mes', value: euros(whole) }]
      : []),
    ...(income
      ? [{ label: 'Ingresos netos al mes', value: euros(income) }]
      : []),
  ];
  const common = {
    category: 'housing' as const,
    perspective,
    figures: true,
    refs: [
      'home_tenure',
      'home_annual',
      'home_alternative',
      ...incomeRefs,
      ...spendingRefs,
      ...debtRefs,
    ],
    ask: ['home_tenure', 'home_annual', 'home_alternative'],
    context,
    evidence,
    missing: [
      ...(tenure ? [] : ['Si la vivienda es de alquiler o en propiedad.']),
      ...(yearly || tenure === 'free'
        ? []
        : ['Impuestos, seguro y arreglos de la vivienda.']),
    ],
  };

  if (
    income &&
    committed &&
    inside > 0 &&
    income.max < committed.min &&
    income.max >= committed.min - inside
  ) {
    base.emit({
      ...common,
      rule: 'housing.compromises_essentials',
      status: 'problem',
      severity: 'critical',
      title: 'Con la vivienda, los ingresos no cubren los gastos esenciales',
      what: `Los ingresos llegarían para el resto de gastos esenciales y cuotas, pero no al sumar la vivienda: faltan al menos ${money(committed.min - income.max)} al mes.`,
      why: 'La vivienda está comprometiendo otros gastos básicos o pagos.',
      evidence: [
        ...evidence,
        { label: 'Gastos esenciales y cuotas al mes', value: euros(committed) },
      ],
      changes: [
        'Ingresos que no se hayan indicado.',
        'Que otra persona pague parte de la vivienda.',
      ],
    });
    return;
  }

  // Rent or mortgage instalment only, as the source measures it.
  const paying =
    tenure === 'owned' || tenure === 'free'
      ? null
      : tenure === 'rent'
        ? rent
        : tenure === 'mortgage' || (loan?.max ?? 0) > 0
          ? loan
          : hasMortgage
            ? null
            : rent;
  if (!paying || !income || income.min <= 0) return;
  const share = paying.min / income.max;
  if (share <= screening.housingEffort) return;
  base.emit({
    ...common,
    rule: 'housing.high_effort',
    status: 'warning',
    severity: flow && flow.min < 0 ? 'high' : 'moderate',
    confidence: tenure ? 'medium' : 'low',
    title: 'La vivienda representa una parte elevada de los ingresos',
    what: `El ${tenure === 'rent' ? 'alquiler' : tenure === 'mortgage' || (loan?.max ?? 0) > 0 ? 'pago de la hipoteca' : 'pago de vivienda'} supone al menos el ${percent(share)} de los ingresos netos.`,
    why: 'Puede dejar menos margen para lo demás, sobre todo si bajan los ingresos.',
    context: [
      ...context,
      ...(flow && flow.min >= 0
        ? [
            `Con lo declarado, aún quedan ${euros(flow)} al mes: no es por sí solo un problema.`,
          ]
        : []),
      'El Banco de España observa que el consumo se resiente sobre todo por encima del 30 % de la renta bruta. Es una relación observada, no una causa, y aquí se usan ingresos netos.',
    ],
    changes: [
      'Ingresos estables y margen suficiente después de pagar.',
      'Que no haya una alternativa más barata en tu zona.',
    ],
    sources: ['bdeHousingEffort'],
  });
}

const needs: Record<string, string> = {
  work: 'para trabajar',
  care: 'para cuidar o llevar a otras personas',
  access: 'por movilidad o discapacidad',
};

export function vehicle(base: Base): void {
  if (!base.asked('vehicle_need')) return;
  const scope = base.main;
  const { perspective, income } = scope;
  const loan = base.amount('vehicle_loan');
  const running = base.amount('vehicle_running');
  const fixed = base.amount('vehicle_fixed');
  const need = base.known('vehicle_need') as string | undefined;
  const parts = [
    ['Financiación al mes', loan],
    ['Uso al mes', running],
    ['Seguro, impuestos y mantenimiento (al mes)', fixed],
  ] as const;
  const known = parts.flatMap(([, range]) => range ?? []);
  const total = known.length ? add(...known) : null;
  if (total && total.max === 0 && known.length === 3) return;

  // A breakdown cannot exceed what it is part of.
  const transport = base.amount('exp_transport');
  const annual = base.amount('exp_annual');
  const exceeds =
    (running && transport && running.min > transport.max) ||
    (fixed && annual && fixed.min > annual.max);
  const unknown = [
    ...parts.flatMap(([label, range]) => (range ? [] : [`${label}.`])),
    ...(need ? [] : ['Para qué hace falta el vehículo.']),
  ];
  const common = {
    category: 'vehicle' as const,
    perspective,
    figures: true,
    refs: [
      'vehicle_need',
      'vehicle_loan',
      'vehicle_running',
      'vehicle_fixed',
      'exp_transport',
      'exp_annual',
      ...incomeRefs,
    ],
    ask: ['vehicle_need', 'vehicle_loan', 'vehicle_running', 'vehicle_fixed'],
    evidence: [
      ...parts.flatMap(([label, range]) =>
        range ? [{ label, value: euros(range) }] : [],
      ),
      ...(total
        ? [{ label: 'Coste conocido al mes', value: euros(total) }]
        : []),
      ...(income
        ? [{ label: 'Ingresos netos al mes', value: euros(income) }]
        : []),
    ],
    context: [
      ...(need && needs[need] ? [`Lo necesitas ${needs[need]}.`] : []),
      'No incluye la pérdida de valor del vehículo.',
      ...(exceeds
        ? [
            'Lo desglosado supera el transporte o los gastos anuales indicados: conviene revisarlo.',
          ]
        : []),
    ],
    changes: [
      'Cuánto queda por pagar, por cuánto se podría vender y cuánto costaría moverse de otra forma.',
    ],
    ...(total && { impact: impact('cost', total) }),
  };

  if (!total || unknown.length || exceeds) {
    base.emit({
      ...common,
      rule: 'vehicle.insufficient',
      status: 'insufficient',
      title: 'No sabemos cuánto pesa el vehículo',
      what: total
        ? `Lo conocido suma ${euros(total)} al mes, pero falta información.`
        : 'Faltan los costes del vehículo.',
      why: 'La cuota de un préstamo es solo una parte del coste.',
      missing: unknown,
    });
    return;
  }

  const missing = short(scope);
  const unsaved = base.amount('saving_monthly')?.max === 0;
  if (!missing && !unsaved) return;
  if (need === 'optional') {
    base.emit({
      ...common,
      rule: 'vehicle.compromises_budget',
      status: missing ? 'problem' : 'warning',
      severity: missing ? 'high' : 'moderate',
      title: 'El vehículo tiene un peso elevado en un presupuesto ajustado',
      what: `El vehículo cuesta ${euros(total)} al mes y ${missing ? 'cada mes falta dinero' : 'no queda ahorro'}. Indicas que hay alternativas.`,
      why: 'Es un coste fijo importante que limita el margen.',
    });
  } else {
    base.emit({
      ...common,
      rule: 'vehicle.necessary_cost',
      status: 'context',
      title: 'El vehículo supone un coste necesario',
      what: `Cuesta ${euros(total)} al mes y lo consideras necesario.`,
      why: 'Cuenta en el presupuesto, pero prescindir de él puede no ser posible.',
    });
  }
}

export function smallSpending(base: Base): void {
  const count = base.known('small_count');
  if (typeof count !== 'string' || Number(count) === 0) return;
  const each = base.amount('small_each');
  const perspective = base.scopes[0]!.perspective;
  const common = {
    category: 'spending' as const,
    perspective,
    refs: ['small_count', 'small_each', 'small_value'],
    ask: ['small_each', 'small_value'],
    context: ['Es parte del gasto ya declarado: no se suma otra vez.'],
  };
  if (!each) {
    base.emit({
      ...common,
      rule: 'spending.insufficient',
      status: 'insufficient',
      title: 'No sabemos cuánto suman las compras pequeñas',
      what: `Indicas unas ${count} a la semana.`,
      why: 'Sin el importe no se puede saber si pesan.',
      missing: ['Cuánto suele costar cada una.'],
      changes: ['Con el importe se calculará el total al mes y al año.'],
    });
    return;
  }
  const times = Number(count) * 52;
  const monthly = {
    min: Math.round((each.min * times) / 12),
    max: Math.round((each.max * times) / 12),
  };
  const worth = base.known('small_value');
  const worthIt = worth === 'yes';
  const total = impact(worth === 'no' ? 'possible_saving' : 'cost', monthly);
  base.emit({
    ...common,
    rule: 'spending.small_recurring',
    status: worthIt ? 'context' : 'warning',
    severity: 'moderate',
    confidence: 'medium',
    title: 'Compras pequeñas que se repiten',
    what: `Unas ${count} a la semana suman cerca de ${euros(monthly)} al mes (${euros(total.annual)} al año).`,
    why: worthIt
      ? 'Indicas que te merecen la pena.'
      : 'Sumadas pueden pesar cuando el dinero no alcanza.',
    evidence: [
      { label: 'Compras a la semana', value: count },
      { label: 'Importe habitual', value: euros(each) },
    ],
    missing: worth ? [] : ['Si te merecen la pena.'],
    changes: ['Es una estimación tuya: apuntarlas unas semanas la afinaría.'],
    impact: total,
  });
}

const issues: Record<string, string> = {
  duplicate: 'servicios repetidos',
  unused: 'alguno casi sin usar',
  premium: 'un plan superior al necesario',
};

export function subscriptions(base: Base): void {
  const chosen = base.known('subs_issues');
  if (!Array.isArray(chosen) || chosen.includes('none')) return;
  const waste = base.amount('subs_waste');
  const all = base.amount('exp_subscriptions');
  const cancel = base.known('subs_cancel');
  const exceeds = Boolean(waste && all && waste.min > all.max);
  const list = (chosen as string[]).flatMap((c) => issues[c] ?? []).join(', ');
  const common = {
    category: 'subscriptions' as const,
    perspective: base.main.perspective,
    refs: ['subs_issues', 'subs_waste', 'subs_cancel', 'exp_subscriptions'],
    ask: ['subs_waste', 'subs_cancel'],
  };
  if (!waste) {
    base.emit({
      ...common,
      rule: 'subscriptions.insufficient',
      status: 'insufficient',
      title: 'Hay suscripciones que pueden sobrar',
      what: `Indicas ${list}.`,
      why: 'Sin el importe no se sabe cuánto supone.',
      missing: ['Cuánto suman al mes.'],
      changes: ['Con el importe se calculará cuánto es al año.'],
    });
    return;
  }
  const tight = short(base.main) || base.amount('saving_monthly')?.max === 0;
  base.emit({
    ...common,
    rule: 'subscriptions.unused_or_duplicate',
    status: tight ? 'problem' : 'warning',
    severity: 'moderate',
    ...(exceeds && { confidence: 'low' as const }),
    title: 'Hay suscripciones que no se aprovechan',
    what: `Indicas ${list}, por ${euros(waste)} al mes.`,
    why: 'Es un gasto que se repite sin aprovecharse.',
    evidence: [
      { label: 'Lo que sobra al mes', value: euros(waste) },
      ...(all ? [{ label: 'Todas las suscripciones', value: euros(all) }] : []),
    ],
    context: [
      ...(cancel === 'later'
        ? ['Hay permanencia: el ahorro no sería inmediato.']
        : []),
      ...(cancel === 'no' ? ['Indicas que no se pueden cambiar.'] : []),
      ...(exceeds
        ? ['Supera lo indicado en suscripciones: conviene revisarlo.']
        : []),
    ],
    missing: cancel ? [] : ['Si se pueden dar de baja.'],
    changes: ['Que se sigan usando más de lo que parece.'],
    impact: impact(
      cancel === 'now' && !exceeds ? 'possible_saving' : 'cost',
      waste,
    ),
  });
}
