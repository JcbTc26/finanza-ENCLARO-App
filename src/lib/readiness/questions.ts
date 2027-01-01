/* P07.1 §3: the optional questions. Identifiers are stable. */
import { localised, msg } from '../i18n';
import type { CapacityValue, OptionalAnswers, Question } from './types';

const opts = (...list: [string, string][]) =>
  list.map(([id, label]) => ({ id, label }));
const unsure: [string, string] = [
  'unknown',
  msg('readiness.questions.no_lo_se'),
];

export const questions: Question[] = localised([
  {
    id: 'rk_horizon',
    group: 'capacity',
    text: msg('readiness.questions.para_cuando_podrias_necesitar_el'),
    options: opts(
      ['lt2', msg('readiness.questions.menos_de_2_anos')],
      ['2to5', msg('readiness.questions.de_2_a_5_anos')],
      ['gt5', msg('readiness.questions.mas_de_5_anos')],
      unsure,
    ),
  },
  {
    id: 'rk_loss_effect',
    group: 'capacity',
    text: msg('readiness.questions.si_ese_dinero_valiera_una'),
    options: opts(
      ['none', msg('readiness.questions.nada_importante')],
      ['delay', msg('readiness.questions.aplazaria_un_plan')],
      ['needs', msg('readiness.questions.no_podria_pagar_algo_necesario')],
      unsure,
    ),
  },
  {
    id: 'rk_drop_reaction',
    group: 'tolerance',
    text: msg('readiness.questions.apartas_1_000_y_un'),
    options: opts(
      ['all', msg('readiness.questions.sacarlo_todo')],
      ['part', msg('readiness.questions.sacar_una_parte')],
      ['wait', msg('readiness.questions.esperar')],
      unsure,
    ),
  },
  {
    id: 'rk_drop_bearable',
    group: 'tolerance',
    text: msg('readiness.questions.de_1_000_que_bajada'),
    options: opts(
      ['0', msg('readiness.questions.ninguna')],
      ['50', '50\u00a0€'],
      ['100', '100\u00a0€'],
      ['200', '200\u00a0€'],
      ['more', msg('readiness.questions.mas_de_200')],
      unsure,
    ),
  },
  {
    id: 'rk_know_inflation',
    group: 'knowledge',
    concept: 'inflation',
    text: msg('readiness.questions.los_precios_suben_un_3'),
    options: opts(
      ['more', msg('readiness.questions.mas')],
      ['same', msg('readiness.questions.lo_mismo')],
      ['less', msg('readiness.questions.menos')],
      unsure,
    ),
    correct: 'less',
  },
  {
    id: 'rk_know_diversification',
    group: 'knowledge',
    concept: 'diversification',
    text: msg('readiness.questions.que_suele_arriesgar_mas_ponerlo'),
    options: opts(
      ['one', msg('readiness.questions.una_sola_empresa')],
      ['spread', msg('readiness.questions.repartirlo')],
      ['equal', msg('readiness.questions.igual')],
      unsure,
    ),
    correct: 'one',
  },
  {
    id: 'rk_know_risk',
    group: 'knowledge',
    concept: 'risk_return',
    text: msg('readiness.questions.alguien_ofrece_mucha_ganancia_segura'),
    options: opts(
      ['yes', msg('readiness.questions.si')],
      ['no', msg('common.no')],
      unsure,
    ),
    correct: 'no',
  },
  {
    id: 'rk_know_liquidity',
    group: 'knowledge',
    concept: 'liquidity',
    text: msg('readiness.questions.todo_el_dinero_invertido_se'),
    options: opts(
      ['yes', msg('readiness.questions.si')],
      ['no', msg('common.no')],
      unsure,
    ),
    correct: 'no',
  },
  {
    id: 'rk_know_costs',
    group: 'knowledge',
    concept: 'costs',
    text: msg('readiness.questions.dos_opciones_ganan_lo_mismo'),
    options: opts(
      ['cheaper', msg('readiness.questions.con_la_que_cobra_menos')],
      ['dearer', msg('readiness.questions.con_la_otra')],
      ['equal', msg('readiness.questions.igual')],
      unsure,
    ),
    correct: 'cheaper',
  },
  {
    id: 'rk_know_loss',
    group: 'knowledge',
    concept: 'capital_loss',
    text: msg('readiness.questions.se_puede_recuperar_menos_dinero'),
    options: opts(
      ['yes', msg('readiness.questions.si')],
      ['no', msg('common.no')],
      unsure,
    ),
    correct: 'yes',
  },
]);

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
