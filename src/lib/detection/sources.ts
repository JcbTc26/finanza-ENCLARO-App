/*
 * Every number used to raise a signal lives here, with where it comes from.
 * Checked on 29 December 2026; see docs/P03-FINANCIAL-DETECTION.md.
 * A rule without a source here uses arithmetic on declared figures only.
 */
export const sources = {
  bdeDebtBurden: {
    name: 'Banco de España, Informe de Estabilidad Financiera, primavera de 2025 (capítulo 2)',
    url: 'https://www.bde.es/f/webbe/Secciones/Publicaciones/InformesBoletinesRevistas/InformesEstabilidadFinancera/25/IEF_2025_1_Cap2.pdf',
  },
  bdeHousingEffort: {
    name: 'Banco de España, Informe de Estabilidad Financiera, otoño de 2025 (recuadro 2.1)',
    url: 'https://www.bde.es/f/webbe/Secciones/Publicaciones/InformesBoletinesRevistas/InformesEstabilidadFinancera/25/IEF_2025_2_Rec2_1.pdf',
  },
  bdeEmergencyFund: {
    name: 'Finanzas para Todos (Banco de España), «Aprendemos a planificar nuestras finanzas personales»',
    url: 'https://www.bde.es/f/webbe/INF/MenuHorizontal/AreasActuacion/conducta/ficheros/Sesion4Gestionfinanzaspersonales.pdf',
  },
  bdeRevolving: {
    name: 'Banco de España, Portal del Cliente Bancario, «Qué son las tarjetas revolving» (2020)',
    url: 'https://clientebancario.bde.es/pcb/es/blog/que-son-las-tarjetas-revolving.html',
  },
} as const;
export type SourceId = keyof typeof sources;

/**
 * Screening values. The Bank of Spain measures against gross income and
 * ENCLARO collects net income, so these can only raise a warning.
 */
export const screening = {
  /** Rent or mortgage payment over income. */
  housingEffort: 0.3,
  /** All debt payments over income. */
  debtBurden: 0.4,
  /** Months of essential spending and instalments held as cash. */
  bufferMonths: 3,
} as const;
