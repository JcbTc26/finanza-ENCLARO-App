import { localised, msg } from '../i18n';
import type { SupportResource } from '../diagnosis/resources';

/*
 * Public support pages read for P05.1 on 29 December 2026. No amounts or
 * percentages: they change. Hidden once `validUntil` passes.
 */
const read = {
  topic: 'social',
  verifiedAt: '2026-12-29',
  verification: 'verified',
  validUntil: '2027-06-29',
} as const;

export const AIDS: SupportResource[] = localised([
  {
    id: 'minimum_income',
    organisation: msg('plan.aids.ministerio_de_inclusion_ingreso_minimo'),
    url: 'https://inclusion.gob.es/web/inclusion/ingreso-minimo-vital/que-es',
    summary: msg('plan.aids.el_ingreso_minimo_vital'),
    eligibility: msg('plan.aids.el_organismo_indica_requisitos_de'),
    ...read,
  },
  {
    id: 'electricity_discount',
    organisation: msg('plan.aids.miteco_bono_social_electrico'),
    url: 'https://www.miteco.gob.es/es/energia/pobreza-energetica/pe-001/requisitos.html',
    summary: msg('plan.aids.el_bono_social_de_electricidad'),
    eligibility: msg('plan.aids.el_organismo_indica_que_exige'),
    ...read,
  },
]);
