import type { Instance } from '../questionnaire/types';
import {
  euros,
  money,
  PARTIAL_ESSENTIAL,
  percent,
  short,
  CARD_EXCLUDED,
  value,
  type Base,
} from './base';
import { debtRefs, flowRefs, incomeRefs } from './budget';
import { screening } from './sources';

const credit: Record<string, string> = {
  sometimes: 'alguna vez',
  often: 'varias veces al año',
  monthly: 'casi todos los meses',
};
const causes: Record<string, string> = {
  income: 'los ingresos no alcanzan',
  irregular: 'los ingresos cambian',
  unexpected: 'hay gastos imprevistos',
  timing: 'las fechas de cobro y pago no coinciden',
  spending: 'se gasta más de lo previsto',
};

export function debt(base: Base): void {
  const { facts } = base.questionnaire;
  const main = base.main.perspective;
  const own = base.scopes[0]!.perspective;
  const name = (d: Instance) => d.label;
  const balance = (d: Instance) => {
    const b = base.amount('debt_balance', d.key);
    const rate = base.known('debt_rate', d.key);
    return {
      label: d.label,
      value: [
        b ? `quedan ${euros(b)}` : 'saldo sin conocer',
        typeof rate === 'string' ? `TAE ${rate} %` : 'TAE sin indicar',
      ].join(', '),
    };
  };

  const late = facts.debts.filter(
    (d) => base.known('debt_arrears', d.key) === 'yes',
  );
  if (late.length) {
    base.emit({
      rule: 'debt.arrears',
      category: 'debt',
      perspective: main,
      status: 'problem',
      severity: 'critical',
      refs: ['debt_arrears', 'debt_balance', 'debt_rate'],
      title: 'Hay pagos atrasados',
      what: `Indicas atrasos en: ${late.map(name).join(', ').toLowerCase()}.`,
      why: 'Los atrasos suelen añadir intereses y comisiones, y pueden acabar en reclamación.',
      evidence: late.map(balance),
      missing: ['Importe atrasado y desde cuándo.'],
      changes: ['Que los pagos ya estén al día.'],
    });
  }

  // Bills past their date are a different thing from what is merely owed.
  if (base.known('other_overdue') === 'yes') {
    const overdue = base.amount('other_overdue_amount');
    base.emit({
      rule: 'debt.overdue_bills',
      category: 'debt',
      perspective: main,
      status: 'problem',
      severity: 'critical',
      refs: ['other_overdue', 'other_overdue_amount', 'other_liabilities'],
      title: 'Hay impuestos o recibos vencidos sin pagar',
      what: overdue
        ? `Indicas ${euros(overdue)} vencidos y sin pagar.`
        : 'Indicas que hay pagos vencidos, sin el importe.',
      why: 'Pueden sumar recargos o provocar el corte de un servicio.',
      evidence: overdue
        ? [{ label: 'Vencido sin pagar', value: euros(overdue) }]
        : [],
      missing: overdue ? [] : ['Cuánto está vencido.'],
      changes: ['Que ya estén pagados o aplazados con un acuerdo.'],
    });
  }

  const unknownArrears = facts.debts.filter(
    (d) => !['yes', 'no'].includes(base.known('debt_arrears', d.key) as string),
  );
  if (!Array.isArray(base.known('debt_types')) || unknownArrears.length) {
    base.emit({
      rule: 'debt.insufficient',
      category: 'debt',
      perspective: main,
      status: 'insufficient',
      refs: ['debt_types', 'debt_arrears'],
      title: 'No sabemos cómo están las deudas',
      what: 'Falta saber qué deudas hay o si alguna lleva pagos atrasados.',
      why: 'Los atrasos cambian mucho la situación.',
      missing: unknownArrears.length
        ? unknownArrears.map((d) => `Atrasos en ${d.label.toLowerCase()}.`)
        : ['Qué deudas hay.'],
      changes: ['Con ese dato se podrá descartar o confirmar impagos.'],
    });
  }

  const use = base.known('credit_essentials') as string;
  if (credit[use]) {
    const regular = use !== 'sometimes';
    const why = base.known('credit_cause');
    const size = base.amount('credit_amount');
    base.emit({
      rule: 'debt.credit_for_essentials',
      category: 'debt',
      perspective: own,
      status: regular ? 'problem' : 'warning',
      severity: regular ? 'high' : 'moderate',
      refs: ['credit_essentials', 'credit_amount', 'credit_cause'],
      ask: ['credit_amount', 'credit_cause'],
      title: 'Se usa crédito para pagar gastos básicos',
      what: `Indicas que ${credit[use]} usas crédito para comida, recibos u otros gastos básicos.`,
      why: 'El gasto básico se paga más tarde y puede costar intereses.',
      evidence: size
        ? [{ label: 'Cantidad en un mes en que ocurre', value: euros(size) }]
        : [],
      context: Array.isArray(why)
        ? [
            `Motivo que indicas: ${(why as string[]).flatMap((c) => causes[c] ?? []).join(', ')}.`,
          ]
        : [],
      missing: size ? [] : ['Cuánto se cubre con crédito.'],
      changes: ['Que haya sido algo puntual y ya esté devuelto.'],
    });
  }

  const cards = facts.debts.filter((d) => d.type === 'credit_card');
  const revolving = cards.filter((d) =>
    ['partial', 'minimum'].includes(
      base.known('card_payment', d.key) as string,
    ),
  );
  if (revolving.length) {
    const minimum = revolving.some(
      (d) => base.known('card_payment', d.key) === 'minimum',
    );
    base.emit({
      rule: 'debt.revolving',
      category: 'debt',
      perspective: main,
      status: 'problem',
      severity: minimum ? 'high' : 'moderate',
      refs: ['card_payment', 'debt_balance', 'debt_payment', 'debt_rate'],
      title: minimum
        ? 'En la tarjeta se paga solo el mínimo'
        : 'La tarjeta no se paga entera',
      what: 'Parte del saldo queda aplazado de un mes a otro.',
      why: 'El saldo aplazado genera intereses. Con cuotas bajas la deuda puede tardar muchísimo en bajar, o incluso crecer.',
      evidence: revolving.map(balance),
      missing: revolving.some((d) => !base.known('debt_rate', d.key))
        ? ['El interés (TAE) de la tarjeta.']
        : [],
      changes: ['Que el aplazamiento sea sin intereses y con fecha de fin.'],
      sources: ['bdeRevolving'],
    });
  }

  const advance = cards.filter(
    (d) => base.known('card_advance', d.key) === 'yes',
  );
  if (advance.length) {
    base.emit({
      rule: 'debt.cash_advance',
      category: 'debt',
      perspective: main,
      status: 'warning',
      severity: 'high',
      refs: ['card_advance'],
      title: 'Se saca efectivo a crédito',
      what: 'Indicas que se saca dinero en efectivo con cargo a la tarjeta.',
      why: 'Suele tener comisiones e intereses, y es señal de que falta efectivo.',
      evidence: advance.map(balance),
      missing: ['Cuánto y con qué frecuencia.'],
      changes: ['Que sea algo excepcional.'],
    });
  }

  for (const scope of base.scopes) {
    const income = scope.income;
    if (!scope.debt || !income || income.min <= 0) continue;
    // Full card payments are purchases, not borrowing.
    const paid = Math.max(0, scope.debt.min - scope.cardFull);
    if (paid <= screening.debtBurden * income.max) continue;
    base.emit({
      rule: 'debt.high_burden',
      category: 'debt',
      perspective: scope.perspective,
      status: 'warning',
      severity: 'high',
      confidence: 'medium',
      figures: true,
      refs: [...debtRefs, ...incomeRefs],
      calculations: [
        `${scope.perspective}.debtService`,
        `${scope.perspective}.income`,
      ],
      title: 'Las cuotas representan una parte muy elevada de los ingresos',
      what: `Las cuotas suponen al menos el ${percent(paid / income.max)} de los ingresos netos.`,
      why: 'Deja poco para el resto de gastos y poco margen si algo cambia.',
      evidence: [
        { label: 'Cuotas al mes', value: money(paid) },
        { label: 'Ingresos netos al mes', value: euros(income) },
      ],
      context: [
        'El Banco de España considera carga alta más del 40 % de la renta bruta. Aquí se compara con ingresos netos, así que es solo una señal.',
      ],
      missing: ['Ingresos brutos, para comparar igual que la fuente.'],
      changes: ['Que queden pocas cuotas por pagar.'],
      sources: ['bdeDebtBurden'],
    });
  }
}

export function liquidity(base: Base): void {
  const { facts } = base.questionnaire;
  // Cash is declared for everyone at home; one person's share has no
  // essential total to compare with.
  const scope = base.main;
  const { perspective, cash, committed, floor, flow } = scope;
  const refs = [
    'cash',
    'restricted',
    'restricted_amount',
    'upcoming',
    ...flowRefs,
  ];
  const common = {
    category: 'liquidity' as const,
    perspective,
    refs,
    calculations: [`${perspective}.availableCash`],
  };
  if (!cash) {
    base.emit({
      ...common,
      rule: 'liquidity.insufficient',
      status: 'insufficient',
      title: 'No sabemos cuánto dinero hay disponible',
      what: 'Falta el dinero en cuentas, o saber qué parte no se puede usar.',
      why: 'Sin ese dato no se puede saber cuánto se aguantaría un imprevisto.',
      missing: base.gaps(scope.view.availableCash),
      changes: ['Con ese dato se podrá comparar con los gastos.'],
    });
    return;
  }

  const context: string[] = [];
  const worth = value(scope.view.netWorth);
  if (worth && worth.min > 0) {
    context.push(
      'El patrimonio es positivo, pero viviendas, vehículos o inversiones no sirven para pagar de inmediato.',
    );
  }
  const soon = base.amount('upcoming');
  if (soon && soon.max > 0) {
    context.push(
      `En los próximos tres meses hay pagos grandes por ${euros(soon)}.`,
    );
  }
  if (facts.dependants.length) {
    context.push(`Personas dependientes: ${facts.dependants.length}.`);
  }
  if (
    facts.adults.some(
      (a) => facts.known('income_regularity', a.key) === 'irregular',
    )
  ) {
    context.push(
      'Con ingresos irregulares conviene mirar el colchón con más margen.',
    );
  }
  const evidence = [
    { label: 'Dinero disponible', value: euros(cash) },
    ...(floor
      ? [{ label: 'Gastos esenciales y cuotas al mes', value: euros(floor) }]
      : []),
  ];

  const gap = short(scope) ? -(flow!.max + scope.cardFull) : 0;
  if (gap > 0 && cash.max < gap) {
    base.emit({
      ...common,
      rule: 'liquidity.cannot_cover_shortfall',
      status: 'problem',
      severity: 'critical',
      figures: true,
      title: 'El dinero disponible no cubre el descuadre de un mes',
      what: `Faltan al menos ${money(gap)} al mes y hay ${euros(cash)} disponibles.`,
      why: 'Algún pago de este mes tendría que aplazarse o pagarse con deuda.',
      evidence: [...evidence, { label: 'Margen al mes', value: euros(flow!) }],
      context,
      changes: ['Un cobro próximo o dinero que no se haya indicado.'],
    });
  } else if (floor && cash.max < screening.bufferMonths * floor.min) {
    const months = cash.max / floor.min;
    // Said of the worst case: with a range, a month may not be covered.
    const monthShort = cash.min < floor.max;
    base.emit({
      ...common,
      rule: 'liquidity.low_buffer',
      status: 'warning',
      severity: months < 1 ? 'high' : 'moderate',
      confidence: 'medium',
      title: 'El colchón de seguridad es reducido',
      what: `El dinero disponible cubre como mucho ${months.toLocaleString('es-ES', { maximumFractionDigits: 1 })} meses de gasto esencial y cuotas.`,
      why: monthShort
        ? 'Un mes sin ingresos podría no quedar cubierto con el dinero disponible.'
        : 'Alcanza para un primer tiempo sin ingresos, pero una falta más larga o un imprevisto grande podría no quedar cubierto.',
      evidence,
      context: [
        ...context,
        ...(committed ? [] : [PARTIAL_ESSENTIAL]),
        ...(scope.cardFull ? [CARD_EXCLUDED] : []),
        'La orientación de Finanzas para Todos es de tres a seis meses de gastos fijos, y depende de cada caso.',
      ],
      changes: ['Ahorro accesible que no se haya indicado.'],
      sources: ['bdeEmergencyFund'],
    });
  } else if (!committed) {
    base.emit({
      ...common,
      rule: 'liquidity.insufficient',
      status: 'insufficient',
      title: 'No sabemos cuánto tiempo daría el dinero disponible',
      what: 'Falta parte del gasto esencial o de las cuotas.',
      why: 'El mismo saldo puede ser mucho o poco según lo que haya que pagar.',
      evidence,
      missing: base.gaps(scope.view.essentialExpenses, scope.view.debtService),
      changes: ['Con esos datos se sabrá cuántos meses cubre.'],
    });
  }
}
