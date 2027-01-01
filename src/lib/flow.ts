import { t } from './i18n';
import { z } from 'zod';
import { firstNameSchema } from './name';

/**
 * Step rules for the mobile flow prototype. No DOM or React here, so a native
 * client could reuse it. These are sample steps: not the financial
 * questionnaire, and nothing is scored or stored.
 */
export type StepId = 'nombre' | 'ambito' | 'cifra';

export const stepIds: readonly StepId[] = ['nombre', 'ambito', 'cifra'];

/** Messages are read when validating, so they follow the language. */
const say = (id: Parameters<typeof t>[0]) => ({ error: () => t(id) });

const schemas: Record<StepId, z.ZodType<string>> = {
  nombre: firstNameSchema,
  ambito: z.enum(
    ['personal', 'hogar'],
    say('flow.elige_una_opcion_para_continuar'),
  ),
  cifra: z
    .string()
    .trim()
    .min(1, say('flow.escribe_un_numero_para_continuar'))
    .regex(/^\d{1,9}([.,]\d{1,2})?$/, say('flow.usa_solo_cifras_por_ejemplo')),
};

export type StepResult =
  { ok: true; value: string } | { ok: false; error: string };

export function validateStep(step: StepId, value: string): StepResult {
  const result = schemas[step].safeParse(value);
  return result.success
    ? { ok: true, value: result.data }
    : {
        ok: false,
        error: result.error.issues[0]?.message ?? t('flow.revisa_el_dato'),
      };
}
