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

export const AIDS: SupportResource[] = [
  {
    id: 'minimum_income',
    organisation: 'Ministerio de Inclusión: Ingreso Mínimo Vital',
    url: 'https://inclusion.gob.es/web/inclusion/ingreso-minimo-vital/que-es',
    summary: 'el Ingreso Mínimo Vital.',
    eligibility:
      'El organismo indica requisitos de residencia, edad, ingresos y patrimonio.',
    ...read,
  },
  {
    id: 'electricity_discount',
    organisation: 'MITECO: bono social eléctrico',
    url: 'https://www.miteco.gob.es/es/energia/pobreza-energetica/pe-001/requisitos.html',
    summary: 'el bono social de electricidad.',
    eligibility:
      'El organismo indica que exige la tarifa regulada (PVPC) en la vivienda habitual y condiciones personales o de ingresos.',
    ...read,
  },
];
