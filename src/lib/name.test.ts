import { describe, expect, it } from 'vitest';
import { firstNameSchema, getGreeting } from './name';

describe('nombre opcional', () => {
  it('admite continuar sin nombre', () => {
    expect(firstNameSchema.parse('')).toBe('');
    expect(getGreeting('')).toBe('Ya puedes empezar cuando quieras.');
  });

  it('recorta espacios y limita la longitud', () => {
    expect(firstNameSchema.parse('  Ana  ')).toBe('Ana');
    expect(firstNameSchema.safeParse('a'.repeat(41)).success).toBe(false);
  });

  it('personaliza solo el mensaje de presentación', () => {
    expect(getGreeting('  Ana  ')).toContain('Ana');
  });
});
