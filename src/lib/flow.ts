import { z } from 'zod';
import { firstNameSchema } from './name';

/**
 * Step rules for the mobile flow prototype. No DOM or React here, so a native
 * client could reuse it. These are sample steps: not the financial
 * questionnaire, and nothing is scored or stored.
 */
export type StepId = 'nombre' | 'ambito' | 'cifra';

export const stepIds: readonly StepId[] = ['nombre', 'ambito', 'cifra'];

const schemas: Record<StepId, z.ZodType<string>> = {
  nombre: firstNameSchema,
  ambito: z.enum(['personal', 'hogar'], 'Elige una opción para continuar.'),
  cifra: z
    .string()
    .trim()
    .min(1, 'Escribe un número para continuar.')
    .regex(
      /^\d{1,9}([.,]\d{1,2})?$/,
      'Usa solo cifras, por ejemplo 25 o 25,50.',
    ),
};

export type StepResult =
  { ok: true; value: string } | { ok: false; error: string };

export function validateStep(step: StepId, value: string): StepResult {
  const result = schemas[step].safeParse(value);
  return result.success
    ? { ok: true, value: result.data }
    : {
        ok: false,
        error: result.error.issues[0]?.message ?? 'Revisa el dato.',
      };
}
