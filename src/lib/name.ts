import { t } from './i18n';
import { z } from 'zod';

/** The optional name is presentation only and never enters assessment data. */
export const firstNameSchema = z
  .string()
  .trim()
  .max(40, { error: () => t('name.usa_40_caracteres_o_menos') });

export function getGreeting(name: string): string {
  const parsed = firstNameSchema.safeParse(name);
  if (!parsed.success || !parsed.data)
    return t('name.ya_puedes_empezar_cuando_quieras');
  return t('name.gracias_ya_puedes_empezar_cuando', parsed.data);
}
