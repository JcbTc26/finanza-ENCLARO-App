import { z } from 'zod';

/** The optional name is presentation only and never enters assessment data. */
export const firstNameSchema = z
  .string()
  .trim()
  .max(40, 'Usa 40 caracteres o menos.');

export function getGreeting(name: string): string {
  const parsed = firstNameSchema.safeParse(name);
  if (!parsed.success || !parsed.data)
    return 'Ya puedes empezar cuando quieras.';
  return `Gracias, ${parsed.data}. Ya puedes empezar cuando quieras.`;
}
