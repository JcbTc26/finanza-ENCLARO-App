import { localised, msg } from '../i18n';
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

export const SUPPORT_RESOURCES: SupportResource[] = localised([
  {
    id: 'social_services',
    organisation: msg(
      'diagnosis.resources.ministerio_de_derechos_sociales_consumo',
    ),
    url: 'https://www.dsca.gob.es/es/derechos-sociales/servicios-sociales',
    topic: 'social',
    summary: msg('diagnosis.resources.los_servicios_sociales_son_competencia'),
    eligibility: msg('diagnosis.resources.la_pagina_no_indica_requisitos'),
    ...read,
  },
  {
    id: 'bde_claim',
    organisation: msg('diagnosis.resources.banco_de_espana_como_reclamar'),
    url: 'https://clientebancario.bde.es/pcb/es/menu-horizontal/podemosayudarte/consultasreclama/comorealizarrecl/',
    topic: 'bank_claim',
    summary: msg('diagnosis.resources.explica_como_reclamar_cuando_hay'),
    eligibility: msg('diagnosis.resources.el_organismo_indica_que_antes'),
    ...read,
  },
  {
    id: 'bde_mortgage',
    organisation: msg(
      'diagnosis.resources.banco_de_espana_deudores_hipotecarios',
    ),
    url: 'https://clientebancario.bde.es/pcb/es/menu-horizontal/productosservici/financiacion/deudores-hipotecarios-sin-recursos/',
    topic: 'mortgage',
    summary: msg('diagnosis.resources.describe_el_codigo_de_buenas'),
    eligibility: msg('diagnosis.resources.el_organismo_indica_requisitos_de'),
    ...read,
  },
  {
    id: 'legal_aid',
    organisation: msg(
      'diagnosis.resources.ministerio_de_justicia_asistencia_juridica',
    ),
    url: 'https://www.mjusticia.gob.es/ciudadania/tramites/asistencia-juridica-gratuita-online',
    topic: 'legal_aid',
    summary: msg('diagnosis.resources.informacion_sobre_la_defensa_gratuita'),
    eligibility: msg('diagnosis.resources.el_organismo_indica_limites_de'),
    ...read,
  },
  {
    id: 'social_security_deferral',
    organisation: msg('diagnosis.resources.seguridad_social_aplazamientos'),
    url: 'https://www.seg-social.es/wps/portal/wss/internet/Trabajadores/CotizacionRecaudacionTrabajadores/1327',
    topic: 'social_security',
    summary: msg('diagnosis.resources.aplazamiento_de_deudas_con_la'),
    eligibility: msg('diagnosis.resources.no_se_han_leido_los'),
    verification: 'partial',
    ...unread,
  },
  {
    id: 'tax_deferral',
    organisation: msg('diagnosis.resources.agencia_tributaria_aplazamientos'),
    url: 'https://sede.agenciatributaria.gob.es/Sede/deudas-apremios-embargos-subastas.html',
    topic: 'tax',
    summary: msg('diagnosis.resources.aplazamiento_de_deudas_tributarias'),
    eligibility: msg('diagnosis.resources.la_pagina_no_se_ha'),
    verification: 'unverified',
    ...unread,
  },
  {
    id: 'insolvency_law',
    organisation: msg('diagnosis.resources.boe_ley_concursal'),
    url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2020-4859',
    topic: 'insolvency',
    summary: msg('diagnosis.resources.texto_legal_sobre_insolvencia'),
    eligibility: msg('diagnosis.resources.no_se_han_leido_los_2'),
    verification: 'partial',
    ...unread,
  },
]);

/** Only verified pages that have not expired by the month of the assessment. */
export const current = (resources: SupportResource[], asOf: string) =>
  resources.filter(
    (r) =>
      r.verification === 'verified' &&
      r.verifiedAt !== null &&
      (r.validUntil === null || r.validUntil.slice(0, 7) >= asOf),
  );
