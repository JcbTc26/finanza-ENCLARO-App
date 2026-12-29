/*
 * Public support pages. Read on 29 December 2026; see
 * docs/P04.2-IMPLEMENTATION-SPEC.md §11. ENCLARO never decides eligibility and
 * makes no request to these addresses: they are plain links.
 */
export interface SupportResource {
  id: string;
  organisation: string;
  url: string;
  topic:
    | 'arrears'
    | 'mortgage'
    | 'bank_claim'
    | 'social'
    | 'legal_aid'
    | 'social_security'
    | 'tax'
    | 'insolvency';
  summary: string;
  eligibility: string;
  /** `AAAA-MM-DD`. */
  verifiedAt: string | null;
  verification: 'verified' | 'partial' | 'unverified';
  /** Six months after verification, unless the source ends earlier. */
  validUntil: string | null;
}

const read = {
  verifiedAt: '2026-12-29',
  verification: 'verified',
  validUntil: '2027-06-29',
} as const;
const unread = { verifiedAt: null, validUntil: null } as const;

export const SUPPORT_RESOURCES: SupportResource[] = [
  {
    id: 'social_services',
    organisation:
      'Ministerio de Derechos Sociales, Consumo y Agenda 2030: servicios sociales',
    url: 'https://www.dsca.gob.es/es/derechos-sociales/servicios-sociales',
    topic: 'social',
    summary:
      'Los servicios sociales son competencia autonómica y la primera atención se presta en los municipios. Pregunta en tu ayuntamiento.',
    eligibility: 'La página no indica requisitos.',
    ...read,
  },
  {
    id: 'bde_claim',
    organisation: 'Banco de España: cómo reclamar a una entidad',
    url: 'https://clientebancario.bde.es/pcb/es/menu-horizontal/podemosayudarte/consultasreclama/comorealizarrecl/',
    topic: 'bank_claim',
    summary:
      'Explica cómo reclamar cuando hay una discrepancia con una entidad. No es una ayuda para pagar.',
    eligibility:
      'El organismo indica que antes hay que reclamar por escrito a la propia entidad y que hay plazos.',
    ...read,
  },
  {
    id: 'bde_mortgage',
    organisation: 'Banco de España: deudores hipotecarios en dificultades',
    url: 'https://clientebancario.bde.es/pcb/es/menu-horizontal/productosservici/financiacion/deudores-hipotecarios-sin-recursos/',
    topic: 'mortgage',
    summary:
      'Describe el Código de Buenas Prácticas del Real Decreto-ley 6/2012, al que las entidades se adhieren voluntariamente.',
    eligibility:
      'El organismo indica requisitos de capacidad económica y de precio de la vivienda habitual.',
    ...read,
  },
  {
    id: 'legal_aid',
    organisation: 'Ministerio de Justicia: asistencia jurídica gratuita',
    url: 'https://www.mjusticia.gob.es/ciudadania/tramites/asistencia-juridica-gratuita-online',
    topic: 'legal_aid',
    summary:
      'Información sobre la defensa gratuita en procedimientos judiciales.',
    eligibility:
      'El organismo indica límites de ingresos de la unidad familiar referidos al IPREM.',
    ...read,
  },
  {
    id: 'social_security_deferral',
    organisation: 'Seguridad Social: aplazamientos',
    url: 'https://www.seg-social.es/wps/portal/wss/internet/Trabajadores/CotizacionRecaudacionTrabajadores/1327',
    topic: 'social_security',
    summary: 'Aplazamiento de deudas con la Seguridad Social.',
    eligibility: 'No se han leído los requisitos.',
    verification: 'partial',
    ...unread,
  },
  {
    id: 'tax_deferral',
    organisation: 'Agencia Tributaria: aplazamientos',
    url: 'https://sede.agenciatributaria.gob.es/Sede/deudas-apremios-embargos-subastas.html',
    topic: 'tax',
    summary: 'Aplazamiento de deudas tributarias.',
    eligibility: 'La página no se ha podido leer.',
    verification: 'unverified',
    ...unread,
  },
  {
    id: 'insolvency_law',
    organisation: 'BOE: Ley Concursal',
    url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2020-4859',
    topic: 'insolvency',
    summary: 'Texto legal sobre insolvencia.',
    eligibility: 'No se han leído los requisitos de la exoneración.',
    verification: 'partial',
    ...unread,
  },
];

/** Only verified pages that have not expired by the month of the assessment. */
export const current = (resources: SupportResource[], asOf: string) =>
  resources.filter(
    (r) =>
      r.verification === 'verified' &&
      r.verifiedAt !== null &&
      (r.validUntil === null || r.validUntil.slice(0, 7) >= asOf),
  );
