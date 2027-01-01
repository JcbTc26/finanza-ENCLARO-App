/*
 * P07.2 educational content, the same for everyone. Sources and the sentences
 * they support are listed in docs/P07.1-RISK-AND-FINANCIAL-READINESS.md §12.
 */
import type { Explanation, Pathway, Source } from './types';

export const sources: Source[] = [
  {
    id: 'ecb_inflation',
    title: 'Banco Central Europeo: ¿Qué es la inflación?',
    url: 'https://www.ecb.europa.eu/ecb-and-you/explainers/tell-me-more/html/what_is_inflation.es.html',
    read: '2026-12-31',
  },
  {
    id: 'fpt_steps',
    title:
      'Finanzas para Todos: los 3 pasos para tomar decisiones de inversión',
    url: 'https://www.finanzasparatodos.es/los-3-pasos-para-tomar-decisiones-de-inversi-n',
    read: '2026-12-31',
  },
  {
    id: 'fpt_invest',
    title: 'Finanzas para Todos: ¿Cómo invertir tu dinero?',
    url: 'https://www.finanzasparatodos.es/c-mo-invertir-tu-dinero',
    read: '2026-12-31',
  },
  {
    id: 'fpt_2027',
    title: 'Finanzas para Todos: propósitos financieros para 2027',
    url: 'https://www.finanzasparatodos.es/propositos-financieros-para-2027-crear-un-fondo-de-emergencia-e-invertir-a-largo-plazo',
    read: '2026-12-31',
  },
  {
    id: 'eu_costs',
    title: 'Reglamento Delegado (UE) 2017/565, artículo 50.10',
    url: 'https://www.boe.es/doue/2017/087/L00001-00083.pdf',
    read: '2027-01-01',
  },
];

export const explanations: Explanation[] = [
  {
    concept: 'inflation',
    title: 'Inflación y poder de compra',
    text: 'Cuando los precios suben en general, con el mismo dinero se compran menos cosas.',
    verified: true,
    sources: ['ecb_inflation'],
  },
  {
    concept: 'diversification',
    title: 'Diversificar',
    text: 'Si todo depende de una sola empresa, un mal resultado afecta a todo el dinero. Repartirlo reduce esa dependencia, pero no elimina el riesgo de perder.',
    verified: true,
    sources: ['fpt_steps'],
  },
  {
    concept: 'risk_return',
    title: 'Riesgo y rentabilidad',
    text: 'No existe inversión sin riesgo, y asumir más riesgo no garantiza ganar más. Ante una promesa de ganancia segura, conviene desconfiar.',
    verified: true,
    sources: ['fpt_invest'],
  },
  {
    concept: 'liquidity',
    title: 'Disponer del dinero',
    text: 'Unas inversiones se venden con más facilidad que otras. Y aunque se vendan rápido, se recibe el precio de ese momento, que puede ser menor.',
    verified: true,
    sources: ['fpt_steps'],
  },
  {
    concept: 'costs',
    title: 'Gastos y comisiones',
    text: 'Los gastos y comisiones reducen lo que se obtiene, y su efecto se acumula. Antes de decidir, conviene conocer su importe total.',
    verified: true,
    sources: ['fpt_steps', 'eu_costs'],
  },
  {
    concept: 'capital_loss',
    title: 'Pérdidas',
    text: 'Invertir puede suponer recuperar menos de lo que se puso, o perderlo.',
    verified: true,
    sources: ['fpt_invest'],
  },
];

/** R6: one order for everyone until a legal review approves another. */
export const pathways: Pathway[] = [
  {
    id: 'stability',
    title: 'Estabilidad financiera',
    explains:
      'Antes que el largo plazo van lo básico, los pagos al día, la deuda y un fondo para imprevistos. Como referencia, suele aconsejarse guardar entre 3 y 6 meses de gastos.',
    limit: 'Lleva tiempo y no siempre depende de uno mismo.',
    concepts: [],
    verified: true,
    sources: ['fpt_steps', 'fpt_2027'],
  },
  {
    id: 'objectives',
    title: 'Ahorro y objetivos',
    explains:
      'Cada objetivo tiene una cantidad y un plazo. El dinero que pueda hacer falta pronto conviene tenerlo disponible.',
    limit: 'Puede rendir menos que la subida de precios.',
    concepts: [],
    verified: true,
    sources: ['fpt_steps', 'fpt_invest'],
  },
  {
    id: 'inflation',
    title: 'Inflación y poder de compra',
    explains: '',
    limit: 'Buscar más rendimiento exige asumir riesgo, sin garantía.',
    concepts: ['inflation'],
    verified: true,
    sources: ['ecb_inflation', 'fpt_invest'],
  },
  {
    id: 'risk_return',
    title: 'Riesgo y rentabilidad',
    explains: '',
    limit: 'Nadie puede asegurar un resultado.',
    concepts: ['risk_return'],
    verified: true,
    sources: ['fpt_invest'],
  },
  {
    id: 'diversification',
    title: 'Diversificación',
    explains: '',
    limit: 'No evita todas las pérdidas.',
    concepts: ['diversification'],
    verified: true,
    sources: ['fpt_steps'],
  },
  {
    id: 'liquidity',
    title: 'Disponer del dinero',
    explains: '',
    limit: 'Que algo se venda rápido no evita perder dinero.',
    concepts: ['liquidity'],
    verified: true,
    sources: ['fpt_steps'],
  },
  {
    id: 'costs_loss',
    title: 'Costes y pérdidas',
    explains: '',
    limit: 'Se puede perder lo invertido.',
    concepts: ['costs', 'capital_loss'],
    verified: true,
    sources: ['fpt_steps', 'fpt_invest', 'eu_costs'],
  },
];

/** What a public build may show: unverified content stays out. */
export const publicExplanations = (list: Explanation[] = explanations) =>
  list.filter((e) => e.verified && e.sources.length > 0);

export const publicPathways = (list: Pathway[] = pathways) =>
  list.filter((p) => p.verified && p.sources.length > 0);
