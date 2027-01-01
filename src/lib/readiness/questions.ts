/* P07.1 §3: the optional questions. Identifiers are stable. */
import type { CapacityValue, OptionalAnswers, Question } from './types';

const opts = (...list: [string, string][]) =>
  list.map(([id, label]) => ({ id, label }));
const unsure: [string, string] = ['unknown', 'No lo sé'];

export const questions: Question[] = [
  {
    id: 'rk_horizon',
    group: 'capacity',
    text: '¿Para cuándo podrías necesitar el dinero que quieres apartar?',
    options: opts(
      ['lt2', 'Menos de 2 años'],
      ['2to5', 'De 2 a 5 años'],
      ['gt5', 'Más de 5 años'],
      unsure,
    ),
  },
  {
    id: 'rk_loss_effect',
    group: 'capacity',
    text: 'Si ese dinero valiera una quinta parte menos justo cuando lo necesitas, ¿qué pasaría?',
    options: opts(
      ['none', 'Nada importante'],
      ['delay', 'Aplazaría un plan'],
      ['needs', 'No podría pagar algo necesario'],
      unsure,
    ),
  },
  {
    id: 'rk_drop_reaction',
    group: 'tolerance',
    text: 'Apartas 1.000\u00a0€ y un año después valen 800\u00a0€. ¿Qué harías?',
    options: opts(
      ['all', 'Sacarlo todo'],
      ['part', 'Sacar una parte'],
      ['wait', 'Esperar'],
      unsure,
    ),
  },
  {
    id: 'rk_drop_bearable',
    group: 'tolerance',
    text: 'De 1.000\u00a0€, ¿qué bajada en un año podrías sobrellevar sin cambiar de planes?',
    options: opts(
      ['0', 'Ninguna'],
      ['50', '50\u00a0€'],
      ['100', '100\u00a0€'],
      ['200', '200\u00a0€'],
      ['more', 'Más de 200\u00a0€'],
      unsure,
    ),
  },
  {
    id: 'rk_know_inflation',
    group: 'knowledge',
    concept: 'inflation',
    text: 'Los precios suben un 3 % y tu dinero no crece. Dentro de un año, ¿puedes comprar más, lo mismo o menos?',
    options: opts(
      ['more', 'Más'],
      ['same', 'Lo mismo'],
      ['less', 'Menos'],
      unsure,
    ),
    correct: 'less',
  },
  {
    id: 'rk_know_diversification',
    group: 'knowledge',
    concept: 'diversification',
    text: '¿Qué suele arriesgar más: ponerlo todo en una sola empresa o repartirlo entre muchas?',
    options: opts(
      ['one', 'Una sola empresa'],
      ['spread', 'Repartirlo'],
      ['equal', 'Igual'],
      unsure,
    ),
    correct: 'one',
  },
  {
    id: 'rk_know_risk',
    group: 'knowledge',
    concept: 'risk_return',
    text: 'Alguien ofrece mucha ganancia segura y sin ningún riesgo. ¿Es creíble?',
    options: opts(['yes', 'Sí'], ['no', 'No'], unsure),
    correct: 'no',
  },
  {
    id: 'rk_know_liquidity',
    group: 'knowledge',
    concept: 'liquidity',
    text: '¿Todo el dinero invertido se puede recuperar al momento y sin perder nada?',
    options: opts(['yes', 'Sí'], ['no', 'No'], unsure),
    correct: 'no',
  },
  {
    id: 'rk_know_costs',
    group: 'knowledge',
    concept: 'costs',
    text: 'Dos opciones ganan lo mismo antes de gastos y una cobra más cada año. ¿Con cuál queda más dinero?',
    options: opts(
      ['cheaper', 'Con la que cobra menos'],
      ['dearer', 'Con la otra'],
      ['equal', 'Igual'],
      unsure,
    ),
    correct: 'cheaper',
  },
  {
    id: 'rk_know_loss',
    group: 'knowledge',
    concept: 'capital_loss',
    text: '¿Se puede recuperar menos dinero del que se invirtió?',
    options: opts(['yes', 'Sí'], ['no', 'No'], unsure),
    correct: 'yes',
  },
];

/** The chosen option, or undefined: an id that is not offered counts as none. */
export const chosen = (question: Question, answers: OptionalAnswers) =>
  question.options.find((o) => o.id === answers[question.id]);

/**
 * Horizon and effect of a loss are only asked while they can still change the
 * capacity. The rest is always offered, and everything can be skipped.
 */
export function applicable(
  economic: CapacityValue,
  answers: OptionalAnswers,
): Question[] {
  return questions.filter((q) => {
    if (q.group !== 'capacity') return true;
    if (economic === 'limited') return false;
    return q.id !== 'rk_loss_effect' || answers.rk_horizon !== 'lt2';
  });
}
