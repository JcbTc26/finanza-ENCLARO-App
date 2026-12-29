import { sharedExpenses } from '../questionnaire/totals';
import type { Instance } from '../questionnaire/types';
import {
  add,
  euros,
  money,
  PARTIAL_ESSENTIAL,
  percent,
  short,
  CARD_EXCLUDED,
  type Base,
} from './base';
import { debtRefs, incomeRefs, spendingRefs } from './budget';

const whoIs = (adult: Instance) =>
  adult.self ? 'tus ingresos' : `los de ${adult.label}`;

export function income(base: Base): void {
  const { facts } = base.questionnaire;
  const scope = base.main;
  const { perspective, floor, committed, cash } = scope;
  const earners =
    perspective === 'individual' ? facts.adults.slice(0, 1) : facts.adults;
  const total = scope.income;
  const refs = [
    ...incomeRefs,
    'season_low',
    'season_income',
    'cash',
    ...spendingRefs,
  ];

  const irregular = earners.filter(
    (a) => base.known('income_regularity', a.key) === 'irregular',
  );
  const seasonal = earners.filter(
    (a) => base.known('season_low', a.key) === 'yes',
  );
  const noSeason = seasonal.filter((a) => !base.amount('season_income', a.key));
  if (noSeason.length) {
    base.emit({
      rule: 'income.season_unknown',
      category: 'income',
      perspective,
      status: 'insufficient',
      refs,
      title: 'No sabemos cuánto se ingresa en temporada baja',
      what: 'Indicas que hay épocas con bastantes menos ingresos.',
      why: 'Los tres últimos meses pueden no reflejarlas.',
      missing: ['Cuánto se ingresa al mes en esas épocas.'],
      changes: ['Con esa cifra se podrá comparar con los gastos.'],
    });
  }

  if (total && floor && (irregular.length || seasonal.length)) {
    // Worst month seen, with each seasonal low in place of that person's own.
    let worst = total.min;
    for (const adult of seasonal) {
      const low = base.amount('season_income', adult.key);
      const usual = base.monthlyIncome(adult);
      if (low && usual) worst -= Math.max(0, usual.min - low.min);
    }
    if (worst < floor.min && total.max >= floor.min) {
      const gap = floor.min - worst;
      const bridged = cash === null || cash.min >= gap;
      base.emit({
        rule: 'income.low_period',
        category: 'income',
        perspective,
        status: bridged ? 'warning' : 'problem',
        severity: 'high',
        confidence: 'medium',
        figures: true,
        refs,
        calculations: [`${perspective}.income`],
        title:
          'En los meses bajos los ingresos no cubren los gastos esenciales',
        what: `En un mes bajo entran ${money(worst)} y los gastos esenciales y las cuotas suman ${money(floor.min)}.`,
        why: 'Hace falta dinero guardado para pasar esos meses.',
        evidence: [
          { label: 'Ingreso en un mes bajo', value: money(worst) },
          { label: 'Ingreso en los meses vistos', value: euros(total) },
          { label: 'Gastos esenciales y cuotas al mes', value: euros(floor) },
          ...(cash ? [{ label: 'Dinero disponible', value: euros(cash) }] : []),
        ],
        context: [
          'La media de tres meses no se trata como un ingreso estable.',
          ...(committed ? [] : [PARTIAL_ESSENTIAL]),
          ...(scope.cardFull ? [CARD_EXCLUDED] : []),
        ],
        missing: seasonal.length
          ? ['Cuántos meses dura la temporada baja.']
          : ['Si hay épocas del año peores.'],
        changes: ['Que los meses bajos sean excepcionales.'],
      });
    }
  }

  for (const adult of earners) {
    const key = adult.key;
    if (base.known('income_change', key) === 'down') {
      const next = base.amount('income_expected', key);
      const usual = base.monthlyIncome(adult);
      const after =
        next && total && usual ? total.max - usual.max + next.max : null;
      const short = after !== null && floor !== null && after < floor.min;
      base.emit({
        rule: 'income.expected_drop',
        category: 'income',
        perspective,
        member: key,
        status: short ? 'warning' : 'context',
        severity: 'high',
        confidence: 'medium',
        refs: [...refs, 'income_change', 'income_expected'],
        ask: ['income_expected'],
        title: 'Se espera que bajen los ingresos',
        what: short
          ? `Tras el cambio entrarían como mucho ${money(after!)}, menos de los gastos esenciales y las cuotas.`
          : `Indicas que ${whoIs(adult)} van a bajar.`,
        why: 'Lo que hoy alcanza puede dejar de hacerlo.',
        missing: next ? [] : ['Cuánto se espera ingresar después.'],
        changes: ['Que el cambio no llegue o sea menor.'],
      });
    }
    if (base.known('income_stability', key) === 'unstable') {
      base.emit({
        rule: 'income.insecure',
        category: 'income',
        perspective,
        member: key,
        status: 'context',
        confidence: 'medium',
        refs: ['income_stability', 'employment'],
        title: 'Ingresos poco estables',
        what: `Indicas que ${whoIs(adult)} son poco estables.`,
        why: 'Conviene tenerlo en cuenta al mirar el colchón y las deudas.',
        changes: ['Un contrato o una fuente más estable.'],
      });
    }
  }
  if (base.known('one_payer') === 'yes') {
    base.emit({
      rule: 'income.single_payer',
      category: 'income',
      perspective,
      status: 'context',
      refs: ['one_payer', 'income_sources'],
      title: 'Todo el ingreso depende de un solo pagador',
      what: 'Indicas que todo el ingreso viene de una sola empresa, cliente o pagador.',
      why: 'Si se corta, no hay otra fuente. No significa que el empleo sea inestable.',
      changes: ['Otra fuente de ingresos.'],
    });
  }
}

export function household(base: Base): void {
  const { facts } = base.questionnaire;
  const { mode, adults } = facts;
  if (mode === 'personal' || adults.length < 2) return;
  const home = base.main;
  const incomes = adults.map((adult) => ({
    adult,
    income: base.monthlyIncome(adult),
  }));

  // What is left if the largest income stops.
  if (home.floor && incomes.every((i) => i.income)) {
    const top = incomes.reduce((a, b) =>
      b.income!.min > a.income!.min ? b : a,
    );
    const rest = home.income ? home.income.max - top.income!.max : null;
    if (rest !== null && top.income!.min > 0 && rest < home.floor.min) {
      base.emit({
        rule: 'household.single_income_dependency',
        category: 'household',
        perspective: 'household',
        status: 'warning',
        severity: 'high',
        figures: true,
        refs: [...incomeRefs, ...spendingRefs, ...debtRefs, 'earner_backup'],
        ask: ['earner_backup'],
        calculations: ['household.incomeConcentration'],
        title: 'El hogar depende sobre todo de un ingreso',
        what: `Sin ${top.adult.self ? 'tu ingreso' : `el de ${top.adult.label}`} quedarían ${money(rest)} al mes, menos que los gastos esenciales y las cuotas (${euros(home.floor)}).`,
        why: 'Una baja, un despido o una separación dejaría pagos sin cubrir.',
        evidence: [
          { label: 'Ingreso principal', value: euros(top.income!) },
          { label: 'Resto de ingresos', value: money(rest) },
          {
            label: 'Gastos esenciales y cuotas al mes',
            value: euros(home.floor),
          },
        ],
        context: [
          ...(home.committed ? [] : [PARTIAL_ESSENTIAL]),
          ...(home.cardFull ? [CARD_EXCLUDED] : []),
          ...(facts.dependants.length
            ? [`Personas dependientes: ${facts.dependants.length}.`]
            : []),
          ...(base.known('earner_backup') === 'yes'
            ? ['Indicas que otra persona podría empezar a ingresar pronto.']
            : []),
        ],
        missing: ['Prestaciones o seguros que entrarían en ese caso.'],
        changes: ['Ahorro o ingresos que cubran esos meses.'],
      });
    }
  }

  const individual = base.scopes.find((s) => s.perspective === 'individual');
  if (individual && short(individual) && home.flow && home.flow.min >= 0) {
    base.emit({
      rule: 'household.individual_vulnerability',
      category: 'household',
      perspective: 'individual',
      status: 'problem',
      severity: 'high',
      figures: true,
      refs: [...incomeRefs, ...spendingRefs, ...debtRefs],
      calculations: ['individual.cashFlow', 'household.cashFlow'],
      title: 'El hogar cubre sus gastos, pero tus ingresos no cubren los tuyos',
      what: `En conjunto quedan ${euros(home.flow)} al mes, pero a ti te faltan al menos ${money(-(individual.flow!.max + individual.cardFull))}.`,
      why: 'Dependes de lo que aporten otras personas o de tus ahorros.',
      evidence: [
        { label: 'Tus ingresos al mes', value: euros(individual.income!) },
        { label: 'Tu margen al mes', value: euros(individual.flow!) },
        { label: 'Margen del hogar', value: euros(home.flow) },
      ],
      missing: ['Si otras personas te pasan dinero para cubrirlo.'],
      changes: ['Que haya traspasos entre vosotros que no se hayan contado.'],
    });
  }

  // Each person against their own spending and the instalments they pay.
  for (const { adult, income } of incomes) {
    // The respondent in combined mode is covered by their own margin.
    if (mode === 'combined' && adult.self) continue;
    const own = base.amount('exp_personal', adult.key);
    if (!income || !own) continue;
    const paid = facts.debts.flatMap((d) => {
      const payer = base.known('debt_payer', d.key);
      const range =
        payer === adult.key
          ? base.amount('debt_payment', d.key)
          : payer === 'shared_home' || payer === 'shared_outside'
            ? base.amount('debt_pays', `${d.key}.${adult.key}`)
            : null;
      return range ?? [];
    });
    const needs = add(own, ...paid);
    if (income.max >= needs.min) continue;
    base.emit({
      rule: 'household.member_shortfall',
      category: 'household',
      perspective: 'household',
      member: adult.key,
      status: 'warning',
      severity: 'moderate',
      figures: true,
      refs: [...incomeRefs, 'exp_personal', ...debtRefs],
      title: `Los ingresos de ${adult.label} no cubren lo suyo`,
      what: `Ingresa ${euros(income)} y entre gastos propios y cuotas paga ${euros(needs)}, sin contar lo común.`,
      why: 'Depende de otras personas del hogar.',
      evidence: [
        { label: 'Ingresos netos al mes', value: euros(income) },
        { label: 'Gastos propios y cuotas', value: euros(needs) },
      ],
      missing: ['Cuánto aporta a los gastos comunes.'],
      changes: ['Que reciba dinero que no se haya indicado.'],
    });
  }

  // Only the respondent's contribution is known, so only that is compared.
  const contribution = base.amount('exp_contribution');
  const common = sharedExpenses(facts).monthly();
  const mine = incomes[0]!.income;
  if (
    mode === 'combined' &&
    contribution &&
    common.missing.length === 0 &&
    common.max > 0 &&
    mine &&
    home.income &&
    home.income.min > 0
  ) {
    const paying = contribution.min / common.max;
    const others = Math.max(0, home.income.min - mine.min);
    const earning = mine.max / (mine.max + others);
    if (paying > earning) {
      base.emit({
        rule: 'household.unequal_contribution',
        category: 'household',
        perspective: 'individual',
        status: 'context',
        figures: true,
        refs: ['exp_contribution', ...incomeRefs, ...spendingRefs],
        title: 'Aportas a lo común más de lo que pesan tus ingresos',
        what: `Cubres al menos el ${percent(paying)} de los gastos comunes y tus ingresos son como mucho el ${percent(earning)} de los del hogar.`,
        why: 'No es un problema por sí mismo: depende de lo que hayáis acordado.',
        evidence: [
          { label: 'Tu aportación', value: euros(contribution) },
          { label: 'Gastos comunes', value: money(common.max) },
          { label: 'Tus ingresos', value: euros(mine) },
          { label: 'Ingresos del hogar', value: euros(home.income) },
        ],
        missing: [
          'Cuánto aporta cada persona y qué se reparte fuera de estos gastos.',
        ],
        changes: ['Otros pagos que asuma la otra parte.'],
      });
    }
  }
}
