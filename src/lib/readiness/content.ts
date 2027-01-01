/*
 * P07.2 educational content, the same for everyone. Sources and the sentences
 * they support are listed in docs/P07.1-RISK-AND-FINANCIAL-READINESS.md §12.
 */
import { localised, msg } from '../i18n';
import type { Explanation, Pathway, Source } from './types';

export const sources: Source[] = localised([
  {
    id: 'ecb_inflation',
    title: msg('readiness.content.banco_central_europeo_que_es'),
    url: 'https://www.ecb.europa.eu/ecb-and-you/explainers/tell-me-more/html/what_is_inflation.es.html',
    read: '2026-12-31',
  },
  {
    id: 'fpt_steps',
    title: msg('readiness.content.finanzas_para_todos_los_3'),
    url: 'https://www.finanzasparatodos.es/los-3-pasos-para-tomar-decisiones-de-inversi-n',
    read: '2026-12-31',
  },
  {
    id: 'fpt_invest',
    title: msg('readiness.content.finanzas_para_todos_como_invertir'),
    url: 'https://www.finanzasparatodos.es/c-mo-invertir-tu-dinero',
    read: '2026-12-31',
  },
  {
    id: 'fpt_2027',
    title: msg('readiness.content.finanzas_para_todos_propositos_financieros'),
    url: 'https://www.finanzasparatodos.es/propositos-financieros-para-2027-crear-un-fondo-de-emergencia-e-invertir-a-largo-plazo',
    read: '2026-12-31',
  },
  {
    id: 'eu_costs',
    title: msg('readiness.content.reglamento_delegado_ue_2017_565'),
    url: 'https://www.boe.es/doue/2017/087/L00001-00083.pdf',
    read: '2027-01-01',
  },
]);

export const explanations: Explanation[] = localised([
  {
    concept: 'inflation',
    title: msg('readiness.content.inflacion_y_poder_de_compra'),
    text: msg('readiness.content.cuando_los_precios_suben_en'),
    verified: true,
    sources: ['ecb_inflation'],
  },
  {
    concept: 'diversification',
    title: msg('readiness.content.diversificar'),
    text: msg('readiness.content.si_todo_depende_de_una'),
    verified: true,
    sources: ['fpt_steps'],
  },
  {
    concept: 'risk_return',
    title: msg('readiness.content.riesgo_y_rentabilidad'),
    text: msg('readiness.content.no_existe_inversion_sin_riesgo'),
    verified: true,
    sources: ['fpt_invest'],
  },
  {
    concept: 'liquidity',
    title: msg('readiness.content.disponer_del_dinero'),
    text: msg('readiness.content.unas_inversiones_se_venden_con'),
    verified: true,
    sources: ['fpt_steps'],
  },
  {
    concept: 'costs',
    title: msg('readiness.content.gastos_y_comisiones'),
    text: msg('readiness.content.los_gastos_y_comisiones_reducen'),
    verified: true,
    sources: ['fpt_steps', 'eu_costs'],
  },
  {
    concept: 'capital_loss',
    title: msg('readiness.content.perdidas'),
    text: msg('readiness.content.invertir_puede_suponer_recuperar_menos'),
    verified: true,
    sources: ['fpt_invest'],
  },
]);

/** R6: one order for everyone until a legal review approves another. */
export const pathways: Pathway[] = localised([
  {
    id: 'stability',
    title: msg('readiness.content.estabilidad_financiera'),
    explains: msg('readiness.content.antes_que_el_largo_plazo'),
    limit: msg('readiness.content.lleva_tiempo_y_no_siempre'),
    concepts: [],
    verified: true,
    sources: ['fpt_steps', 'fpt_2027'],
  },
  {
    id: 'objectives',
    title: msg('readiness.content.ahorro_y_objetivos'),
    explains: msg('readiness.content.cada_objetivo_tiene_una_cantidad'),
    limit: msg('readiness.content.puede_rendir_menos_que_la'),
    concepts: [],
    verified: true,
    sources: ['fpt_steps', 'fpt_invest'],
  },
  {
    id: 'inflation',
    title: msg('readiness.content.inflacion_y_poder_de_compra'),
    explains: '',
    limit: msg('readiness.content.buscar_mas_rendimiento_exige_asumir'),
    concepts: ['inflation'],
    verified: true,
    sources: ['ecb_inflation', 'fpt_invest'],
  },
  {
    id: 'risk_return',
    title: msg('readiness.content.riesgo_y_rentabilidad'),
    explains: '',
    limit: msg('readiness.content.nadie_puede_asegurar_un_resultado'),
    concepts: ['risk_return'],
    verified: true,
    sources: ['fpt_invest'],
  },
  {
    id: 'diversification',
    title: msg('readiness.content.diversificacion'),
    explains: '',
    limit: msg('readiness.content.no_evita_todas_las_perdidas'),
    concepts: ['diversification'],
    verified: true,
    sources: ['fpt_steps'],
  },
  {
    id: 'liquidity',
    title: msg('readiness.content.disponer_del_dinero'),
    explains: '',
    limit: msg('readiness.content.que_algo_se_venda_rapido'),
    concepts: ['liquidity'],
    verified: true,
    sources: ['fpt_steps'],
  },
  {
    id: 'costs_loss',
    title: msg('readiness.content.costes_y_perdidas'),
    explains: '',
    limit: msg('readiness.content.se_puede_perder_lo_invertido'),
    concepts: ['costs', 'capital_loss'],
    verified: true,
    sources: ['fpt_steps', 'fpt_invest', 'eu_costs'],
  },
]);

/** What a public build may show: unverified content stays out. */
export const publicExplanations = (list: Explanation[] = explanations) =>
  list.filter((e) => e.verified && e.sources.length > 0);

export const publicPathways = (list: Pathway[] = pathways) =>
  list.filter((p) => p.verified && p.sources.length > 0);
