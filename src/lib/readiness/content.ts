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
    id: 'sec_fees',
    title:
      'SEC (EE. UU.): How Fees and Expenses Affect Your Investment Portfolio (en inglés)',
    url: 'https://www.sec.gov/investor/alerts/ib_fees_expenses.pdf',
    read: '2026-12-31',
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
    text: 'Con el mismo resultado antes de gastos, cuanto más se paga cada año, menos queda. El efecto aumenta con el tiempo.',
    verified: true,
    sources: ['sec_fees'],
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
    title: 'Estabilidad y protección',
    explains: 'Cubrir lo básico, atrasos, deuda cara y colchón.',
    limit: 'Lleva tiempo y no siempre depende de uno mismo.',
    concepts: [],
  },
  {
    id: 'short_term',
    title: 'Ahorrar para objetivos a corto plazo',
    explains: 'Plazos, separar el dinero y tenerlo disponible.',
    limit: 'Puede rendir menos que la subida de precios.',
    concepts: ['liquidity'],
  },
  {
    id: 'purchasing_power',
    title: 'Conservar poder de compra',
    explains: 'Qué es la inflación y qué efecto tiene.',
    limit: 'Buscar más rendimiento exige asumir riesgo, sin garantía.',
    concepts: ['inflation'],
  },
  {
    id: 'long_term',
    title: 'Planificar a largo plazo',
    explains: 'Objetivos, horizonte y constancia.',
    limit: 'El plazo largo reduce la urgencia, pero no elimina el riesgo.',
    concepts: [],
  },
  {
    id: 'diversification',
    title: 'Diversificación',
    explains: 'No depender de un solo resultado.',
    limit: 'No evita todas las pérdidas.',
    concepts: ['diversification'],
  },
  {
    id: 'risks_costs',
    title: 'Riesgos y costes de invertir',
    explains: 'Riesgo y rentabilidad, liquidez, comisiones y pérdidas.',
    limit: 'Se puede perder lo invertido.',
    concepts: ['risk_return', 'liquidity', 'costs', 'capital_loss'],
  },
];

/** What a public build may show: unverified content stays out. */
export const publicExplanations = (list: Explanation[] = explanations) =>
  list.filter((e) => e.verified && e.sources.length > 0);
