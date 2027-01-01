import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { couple, loan, person, run, type Replies } from '../plan/fixtures';
import type { AssessmentMode } from '../assessment';
import { matrix } from '../qa-04.fixtures';
import {
  assessReadiness,
  TOLERANCE_CONTRADICTION,
  TOLERANCE_WARNING,
} from './assess';
import {
  explanations,
  pathways,
  publicExplanations,
  publicPathways,
  sources,
} from './content';
import { questions } from './questions';
import type { OptionalAnswers, Readiness } from './types';

const assess = (
  mode: AssessmentMode,
  replies: Replies,
  answers: OptionalAnswers = {},
) => assessReadiness(run(mode, replies).input, answers);
const own = (r: Readiness) =>
  r.views.find((v) => v.perspective === r.personal.perspective)!;

/** Stable job, eight months put aside. */
const steady = person({
  income_net: '2500',
  cash: '10000',
  saving_monthly: '800',
  income_stability: 'stable',
  income_regularity: 'regular',
  employment: 'permanent',
  one_payer: 'no',
});
const calm: OptionalAnswers = { rk_horizon: 'gt5', rk_loss_effect: 'none' };
const bold: OptionalAnswers = {
  rk_drop_reaction: 'wait',
  rk_drop_bearable: 'more',
};
const wise: OptionalAnswers = {
  rk_know_inflation: 'less',
  rk_know_diversification: 'one',
  rk_know_risk: 'no',
  rk_know_liquidity: 'no',
  rk_know_costs: 'cheaper',
  rk_know_loss: 'yes',
};
const thin = { ...steady, cash: '900' };

describe('escenarios P07.1', () => {
  it('A: un déficit no lo oculta el ahorro', () => {
    const r = assess(
      'personal',
      person({
        income_net: '1000',
        cash: '20000',
        saving_monthly: '0',
      }),
      { rk_drop_reaction: 'wait' },
    );
    expect(own(r).readiness.state).toBe('stabilise');
    expect(r.personal.capacity.value).toBe('limited');
  });

  it('B: tolerancia alta con poca liquidez no mejora nada', () => {
    const without = assess('personal', thin);
    const with_ = assess('personal', thin, bold);
    expect(own(with_).readiness.state).toBe('protect');
    expect(with_.personal.capacity.value).toBe('limited');
    expect(with_.views).toEqual(without.views);
    expect(with_.personal.capacity).toEqual(without.personal.capacity);
    expect(with_.personal.tolerance?.notes).toEqual([TOLERANCE_WARNING()]);
    // Already limited: horizon and effect of a loss cannot change it.
    expect(with_.questions.map((q) => q.id)).not.toContain('rk_horizon');
    expect(with_.questions).toHaveLength(8);
  });

  it('C: base estable y objetivos a largo plazo', () => {
    const r = assess('personal', steady, calm);
    expect(own(r).readiness).toMatchObject({
      state: 'foundations',
      missing: [],
      reasons: [],
    });
    expect(r.personal.capacity.value).toBe('none_observed');
    expect(r.personal.capacity.note).toContain('No indica que puedas');
    expect(r.questions).toHaveLength(10);
  });

  it('una persona estable puede preferir poco riesgo', () => {
    const r = assess('personal', steady, {
      ...calm,
      rk_drop_reaction: 'all',
      rk_drop_bearable: '0',
    });
    expect(r.personal.capacity.value).toBe('none_observed');
    expect(r.personal.tolerance?.answers.map((a) => a.answer)).toEqual([
      'Sacarlo todo',
      'Ninguna',
    ]);
    expect(r.personal.tolerance?.notes).toEqual([]);
  });

  it('D: dependientes y un solo ingreso condicionan', () => {
    const r = assess(
      'household',
      couple({
        dependants: '2',
        'income_has:a2': 'no',
        'income_net:a1': '3500',
        cash: '14000',
        exp_essential: ['housing', 'utilities', 'food'],
        income_stability: 'stable',
        employment: 'permanent',
      }),
      calm,
    );
    expect(own(r).readiness.state).toBe('foundations');
    expect(r.personal.capacity.value).toBe('conditioned');
    expect(r.personal.capacity.limitations.map((f) => f.code)).toContain(
      'dependants',
    );
  });

  it('E: un plazo de un año limita aunque la base sea buena', () => {
    const r = assess('personal', steady, { ...bold, rk_horizon: 'lt2' });
    expect(own(r).readiness.state).toBe('foundations');
    expect(r.personal.capacity.value).toBe('limited');
    expect(r.personal.tolerance?.notes).toEqual([TOLERANCE_WARNING()]);
    expect(r.questions.map((q) => q.id)).not.toContain('rk_loss_effect');
  });

  it('F: ingresos irregulares sin dinero disponible declarado', () => {
    const r = assess(
      'personal',
      person({ employment: 'self', cash: 'declined' }),
      calm,
    );
    expect(own(r).readiness.state).toBe('insufficient');
    expect(own(r).readiness.missing.map((f) => f.code)).toContain(
      'availableCash',
    );
    expect(r.personal.capacity.value).not.toBe('none_observed');
  });
});

describe('otros criterios de aceptación', () => {
  it('patrimonio alto con poco dinero disponible', () => {
    const r = assess(...matrix.assetRichCashPoor!, bold);
    expect(['stabilise', 'protect']).toContain(own(r).readiness.state);
    expect(r.personal.capacity.value).toBe('limited');
  });

  it('ingresos irregulares y pagos próximos', () => {
    const [mode, replies] = matrix.irregular!;
    const r = assess(mode, { ...replies, upcoming: '3000' });
    expect(own(r).readiness.state).not.toBe('foundations');
    expect(r.personal.capacity.limitations.map((f) => f.code)).toContain(
      'income_unstable',
    );
  });

  it('atrasos: estabilizar aunque falten datos', () => {
    const r = assess(
      'personal',
      person({ ...loan, debt_arrears: 'yes', cash: 'declined' }),
      { ...calm, ...bold },
    );
    expect(own(r).readiness.state).toBe('stabilise');
    expect(own(r).readiness.reasons.map((f) => f.code)).toContain(
      'debt.arrears',
    );
    expect(r.personal.capacity.value).toBe('limited');
  });

  it('saber mucho no cambia la preparación ni la capacidad', () => {
    const without = assess('personal', thin);
    const r = assess('personal', thin, wise);
    expect(r.personal.clarify).toEqual([]);
    expect(r.views).toEqual(without.views);
    expect(r.personal.capacity).toEqual(without.personal.capacity);
  });

  it('señala lo que conviene aclarar, sin nota', () => {
    const r = assess('personal', steady, {
      rk_know_inflation: 'same',
      rk_know_costs: 'unknown',
      rk_know_loss: 'yes',
    });
    expect(r.personal.clarify).toEqual([
      {
        concept: 'inflation',
        question: 'rk_know_inflation',
        reason: 'other_answer',
      },
      { concept: 'costs', question: 'rk_know_costs', reason: 'unsure' },
    ]);
    expect(JSON.stringify(r)).not.toMatch(/"(score|grade|points|profile)"/);
  });

  it('datos que no coinciden: no se valora', () => {
    const r = assess(...matrix.contradictory!, calm);
    expect(own(r).readiness.state).toBe('insufficient');
    expect(r.personal.capacity.value).toBe('not_assessable');
  });

  it('respuestas contradictorias de tolerancia', () => {
    const r = assess('personal', thin, {
      rk_drop_reaction: 'all',
      rk_drop_bearable: 'more',
    });
    expect(r.personal.tolerance?.notes).toEqual([TOLERANCE_CONTRADICTION()]);
  });

  it('saltarse todo es válido y no inventa nada', () => {
    const r = assess('personal', steady);
    expect(own(r).readiness.state).toBe('foundations');
    expect(r.personal.tolerance).toBeNull();
    expect(r.personal.clarify).toEqual([]);
    expect(r.personal.capacity.value).toBe('not_assessable');
    expect(r.pathways).toEqual(pathways);
  });

  it('una opción que no existe cuenta como sin respuesta', () => {
    const r = assess('personal', steady, { rk_horizon: 'forever' });
    expect(r.personal.capacity.missing.map((f) => f.code)).toContain('horizon');
  });

  it('no altera el diagnóstico ni el plan', () => {
    const result = run('personal', thin);
    const before = JSON.stringify([result.diagnosis, result.plan]);
    assessReadiness(result.input, { ...calm, ...bold, ...wise });
    expect(JSON.stringify([result.diagnosis, result.plan])).toBe(before);
  });
});

describe('privacidad', () => {
  const personal: OptionalAnswers = {
    ...calm,
    ...bold,
    rk_know_inflation: 'more',
  };

  it('en conjunto, las respuestas propias no llegan al hogar', () => {
    const [mode, replies] = matrix.vulnerableMember!;
    const without = assess(mode, replies);
    const r = assess(mode, replies, personal);
    expect(r.views.length).toBe(3);
    // No view changes, so none can carry a personal answer.
    expect(r.views).toEqual(without.views);
    expect(JSON.stringify(r.views)).not.toContain('optional:');
    expect(r.personal.perspective).toBe('individual');
  });

  it('la vulnerabilidad de una persona no sale en la vista compartida', () => {
    const r = assess(...matrix.vulnerableMember!);
    const shared = r.views.find((v) => v.audience === 'shared')!;
    const text = JSON.stringify(shared);
    expect(text).not.toContain('individual');
    expect(text).not.toContain('deficit_cover');
    expect(own(r).readiness.state).not.toBe('foundations');
  });

  it('en modo hogar las vistas tampoco cambian con las respuestas', () => {
    const [mode, replies] = matrix.dependantsOneIncome!;
    expect(assess(mode, replies, personal).views).toEqual(
      assess(mode, replies).views,
    );
  });
});

describe('contrato y contenido', () => {
  it('las preguntas tienen identificadores estables y son diez', () => {
    expect(questions.map((q) => q.id)).toEqual([
      'rk_horizon',
      'rk_loss_effect',
      'rk_drop_reaction',
      'rk_drop_bearable',
      'rk_know_inflation',
      'rk_know_diversification',
      'rk_know_risk',
      'rk_know_liquidity',
      'rk_know_costs',
      'rk_know_loss',
    ]);
    for (const q of questions.filter((q) => q.group === 'knowledge')) {
      expect(q.options.map((o) => o.id)).toContain(q.correct);
    }
  });

  it('cada explicación tiene fuente; lo no verificado queda fuera', () => {
    const known = sources.map((s) => s.id);
    for (const e of explanations) {
      expect(e.sources.length).toBeGreaterThan(0);
      for (const id of e.sources) expect(known).toContain(id);
    }
    expect(publicExplanations()).toEqual(explanations);
    expect(
      publicExplanations([{ ...explanations[0]!, verified: false }]),
    ).toEqual([]);
  });

  it('el aprendizaje tiene un orden fijo, con fuentes europeas', () => {
    expect(pathways.map((p) => p.id)).toEqual([
      'stability',
      'objectives',
      'inflation',
      'risk_return',
      'diversification',
      'liquidity',
      'costs_loss',
    ]);
    expect(publicPathways()).toEqual(pathways);
    for (const source of sources) {
      expect(new URL(source.url).hostname).toMatch(/(\.es|europa\.eu)$/);
    }
  });

  it('no habla de idoneidad, productos ni repartos, y el orden es fijo', () => {
    const results = Object.values(matrix).map(([mode, replies]) =>
      assess(mode, replies, { ...calm, ...bold }),
    );
    for (const r of results) {
      expect(r.pathways.map((p) => p.id)).toEqual(pathways.map((p) => p.id));
      expect(JSON.stringify(r)).not.toMatch(
        /idóne|adecuado para ti|tu perfil|te recomendamos|\bfondos? (de inversión|indexado)|\bacciones\b|\bETF\b|\d+ ?% en /i,
      );
    }
  });

  it('es determinista y no usa la puntuación ni la interfaz', () => {
    expect(assess('personal', steady, calm)).toEqual(
      assess('personal', steady, calm),
    );
    const dir = new URL('.', import.meta.url);
    for (const file of readdirSync(dir)) {
      if (file.endsWith('.test.ts')) continue;
      const code = readFileSync(new URL(file, dir), 'utf8');
      expect(code).not.toMatch(
        /\/score|from 'react|localStorage|sessionStorage/,
      );
    }
  });
});
